#!/usr/bin/env python
"""Export and upscale pixel-art sprites without an editor (Pillow only).

Subcommands
  scale    integer upscale: nearest (any N), scale2x, scale3x, scale4x (2x twice)
  sheet    pack frames into a spritesheet (horizontal|vertical|grid|packed) + JSON
  gif      animated GIF with exact global palette, per-frame timing, loop count
  compare  side-by-side HTML of nearest vs Scale2x/3x/4x for one image

Frames come from PNG files, a directory of PNGs (natural sort), or an animated GIF.

Examples
  python sprite_export.py scale hero.png hero@4x.png --method nearest --factor 4
  python sprite_export.py scale icons/ icons_2x/ --method scale2x
  python sprite_export.py sheet frames/ hero_sheet.png --layout grid --padding 1 \
      --json aseprite-array --tag idle:0-3 --tag run:4-11
  python sprite_export.py gif frames/ hero.gif --fps 10 --factor 3
  python sprite_export.py compare hero.png compare.html

Adapted from curiositech/some_claude_skills pixel-art-scaler (MIT) scripts
scale_epx.py, batch_scale.py, compare_algorithms.py; spritesheet/GIF/JSON options
follow willibrandon/pixel-plugin pixel-art-exporter (MIT).
"""
from __future__ import annotations

import argparse
import base64
import html
import io
import json
import math
import re
import sys
from pathlib import Path

try:
    from PIL import Image
except ImportError:  # pragma: no cover
    sys.exit("Pillow is required: python -m pip install Pillow")

CLEAR = (0, 0, 0, 0)


def pixels(img):
    """Flat pixel sequence (Pillow >= 11.3 renamed getdata)."""
    f = getattr(img, "get_flattened_data", None)
    return f() if f else img.getdata()


# ---------------------------------------------------------------- loading

def _natural_key(p: Path):
    return [int(t) if t.isdigit() else t.lower() for t in re.split(r"(\d+)", p.name)]


def to_rgba(img: Image.Image) -> Image.Image:
    return img if img.mode == "RGBA" else img.convert("RGBA")


def load_frames(inputs: list[str]) -> tuple[list[Image.Image], list[int | None], list[str]]:
    """Return (frames, durations_ms_or_None, names)."""
    frames, durs, names = [], [], []
    for raw in inputs:
        p = Path(raw)
        if p.is_dir():
            files = sorted([f for f in p.iterdir() if f.suffix.lower() == ".png"], key=_natural_key)
            if not files:
                raise SystemExit(f"no PNG files in {p}")
        elif p.exists():
            files = [p]
        else:
            raise SystemExit(f"input not found: {p}")
        for f in files:
            with Image.open(f) as im:
                n = getattr(im, "n_frames", 1)
                for i in range(n):
                    im.seek(i)
                    frames.append(to_rgba(im.copy()))
                    durs.append(im.info.get("duration") if n > 1 else None)
                    names.append(f"{f.stem}_{i}" if n > 1 else f.stem)
    return frames, durs, names


# ---------------------------------------------------------------- scaling

def _grid(img: Image.Image):
    w, h = img.size
    px = [CLEAR if p[3] == 0 else p for p in pixels(img)]  # all fully clear pixels compare equal
    return w, h, [px[y * w:(y + 1) * w] for y in range(h)]


def scale_nearest(img: Image.Image, n: int) -> Image.Image:
    if n < 1:
        raise ValueError("factor must be a positive integer")
    return img.resize((img.width * n, img.height * n), Image.NEAREST)


def scale2x(img: Image.Image) -> Image.Image:
    """Scale2x / EPX (A. Mazzoleni's formulation). Uses only source colours."""
    img = to_rgba(img)
    w, h, g = _grid(img)
    out = Image.new("RGBA", (w * 2, h * 2))
    o = out.load()
    for y in range(h):
        for x in range(w):
            E = g[y][x]
            B = g[y - 1][x] if y > 0 else E
            H = g[y + 1][x] if y < h - 1 else E
            D = g[y][x - 1] if x > 0 else E
            F = g[y][x + 1] if x < w - 1 else E
            if B != H and D != F:
                e0 = D if D == B else E
                e1 = F if B == F else E
                e2 = D if D == H else E
                e3 = F if H == F else E
            else:
                e0 = e1 = e2 = e3 = E
            X, Y = 2 * x, 2 * y
            o[X, Y], o[X + 1, Y], o[X, Y + 1], o[X + 1, Y + 1] = e0, e1, e2, e3
    return out


def scale3x(img: Image.Image) -> Image.Image:
    """Scale3x / AdvMAME3x, full rule set (uses the 8 neighbours)."""
    img = to_rgba(img)
    w, h, g = _grid(img)

    def at(x, y):
        return g[min(max(y, 0), h - 1)][min(max(x, 0), w - 1)]

    out = Image.new("RGBA", (w * 3, h * 3))
    o = out.load()
    for y in range(h):
        for x in range(w):
            A, B, C = at(x - 1, y - 1), at(x, y - 1), at(x + 1, y - 1)
            D, E, F = at(x - 1, y), at(x, y), at(x + 1, y)
            G, H, I = at(x - 1, y + 1), at(x, y + 1), at(x + 1, y + 1)
            if B != H and D != F:
                r = [
                    D if D == B else E,
                    B if (D == B and E != C) or (B == F and E != A) else E,
                    F if B == F else E,
                    D if (D == B and E != G) or (D == H and E != A) else E,
                    E,
                    F if (B == F and E != I) or (H == F and E != C) else E,
                    D if D == H else E,
                    H if (D == H and E != I) or (H == F and E != G) else E,
                    F if H == F else E,
                ]
            else:
                r = [E] * 9
            for i, c in enumerate(r):
                o[3 * x + i % 3, 3 * y + i // 3] = c
    return out


METHODS = {
    "nearest": None,
    "scale2x": (scale2x, 2),
    "scale3x": (scale3x, 3),
    "scale4x": (lambda im: scale2x(scale2x(im)), 4),
}


def upscale(img: Image.Image, method: str, factor: int = 1) -> Image.Image:
    """Apply `method`; then nearest by `factor` (for nearest, factor is the scale)."""
    img = to_rgba(img)
    if method == "nearest":
        return scale_nearest(img, factor)
    fn, _ = METHODS[method]
    out = fn(img)
    return scale_nearest(out, factor) if factor > 1 else out


def cmd_scale(a) -> int:
    src, dst = Path(a.input), Path(a.output)
    pairs = []
    if src.is_dir():
        files = sorted([f for f in src.iterdir() if f.suffix.lower() == ".png"], key=_natural_key)
        if not files:
            print(f"no PNG files in {src}", file=sys.stderr)
            return 1
        dst.mkdir(parents=True, exist_ok=True)
        pairs = [(f, dst / f.name) for f in files]
    else:
        dst.parent.mkdir(parents=True, exist_ok=True)
        pairs = [(src, dst)]
    factor = a.factor if a.factor else (2 if a.method == "nearest" else 1)
    failed = 0
    for i, (s, d) in enumerate(pairs, 1):
        try:
            with Image.open(s) as im:
                out = upscale(im, a.method, factor)
            out.save(d, "PNG", optimize=True)
            print(f"[{i}/{len(pairs)}] {s.name}: {im.width}x{im.height} -> {out.width}x{out.height} ({a.method}) {d}")
        except Exception as e:  # keep going in batch mode
            failed += 1
            print(f"[{i}/{len(pairs)}] {s.name}: FAILED {e}", file=sys.stderr)
    return 1 if failed else 0


# ---------------------------------------------------------------- sheet

def trim_box(img: Image.Image):
    return img.getchannel("A").getbbox()  # None when fully transparent


def layout_positions(sizes, layout, padding, columns=None, max_width=None):
    """Return ([(x, y)], (sheet_w, sheet_h)) for frame sizes [(w, h)]."""
    n = len(sizes)
    if n == 0:
        raise ValueError("no frames")
    pos = []
    if layout == "horizontal":
        x = 0
        for w, h in sizes:
            pos.append((x, 0)); x += w + padding
        return pos, (x - padding, max(h for _, h in sizes))
    if layout == "vertical":
        y = 0
        for w, h in sizes:
            pos.append((0, y)); y += h + padding
        return pos, (max(w for w, _ in sizes), y - padding)
    if layout == "grid":
        cols = columns or math.ceil(math.sqrt(n))
        cw, ch = max(w for w, _ in sizes), max(h for _, h in sizes)
        rows = math.ceil(n / cols)
        for i in range(n):
            pos.append(((i % cols) * (cw + padding), (i // cols) * (ch + padding)))
        return pos, (min(cols, n) * (cw + padding) - padding, rows * (ch + padding) - padding)
    if layout == "packed":
        # shelf packing, tallest first; width budget ~ sqrt(total area)
        area = sum((w + padding) * (h + padding) for w, h in sizes)
        budget = max_width or max(max(w for w, _ in sizes), int(math.ceil(math.sqrt(area) * 1.1)))
        order = sorted(range(n), key=lambda i: (-sizes[i][1], -sizes[i][0]))
        pos = [None] * n
        x = y = shelf = 0
        width = 0
        for i in order:
            w, h = sizes[i]
            if x and x + w > budget:
                x, y, shelf = 0, y + shelf + padding, 0
            pos[i] = (x, y)
            width = max(width, x + w)
            x += w + padding
            shelf = max(shelf, h)
        return pos, (width, y + shelf)
    raise ValueError(f"unknown layout {layout!r}; use horizontal, vertical, grid or packed")


def build_sheet(frames, names, durations, layout="horizontal", padding=0, columns=None,
                trim=False, factor=1, method="nearest", tags=(), image_name="sheet.png",
                json_format="aseprite-array"):
    """Return (sheet_image, metadata_dict or None)."""
    scaled = [upscale(f, method, factor) for f in frames]
    cells, src_boxes = [], []
    for f in scaled:
        if trim:
            box = trim_box(f) or (0, 0, 1, 1)
            cells.append(f.crop(box)); src_boxes.append(box)
        else:
            cells.append(f); src_boxes.append((0, 0) + f.size)
    pos, (W, H) = layout_positions([c.size for c in cells], layout, padding, columns)
    sheet = Image.new("RGBA", (max(W, 1), max(H, 1)), CLEAR)
    for c, p in zip(cells, pos):
        sheet.paste(c, p)
    recs = []
    for i, (c, p, box) in enumerate(zip(cells, pos, src_boxes)):
        recs.append({
            "name": names[i],
            "x": p[0], "y": p[1], "w": c.width, "h": c.height,
            "trimmed": bool(trim) and (c.width, c.height) != scaled[i].size,
            "sx": box[0], "sy": box[1], "srcw": scaled[i].width, "srch": scaled[i].height,
            "duration": durations[i] if durations[i] is not None else 100,
        })
    meta = metadata(recs, sheet.size, json_format, image_name, factor, tags)
    return sheet, meta


def parse_tags(specs):
    tags = []
    for s in specs or []:
        m = re.fullmatch(r"([^:]+):(\d+)-(\d+)(?::(forward|reverse|pingpong))?", s)
        if not m:
            raise SystemExit(f"bad --tag {s!r}; use name:from-to[:forward|reverse|pingpong]")
        tags.append({"name": m[1], "from": int(m[2]), "to": int(m[3]), "direction": m[4] or "forward"})
    return tags


def metadata(recs, size, fmt, image_name, factor, tags):
    W, H = size
    if fmt in (None, "none"):
        return None

    def ase(r):
        return {
            "filename": r["name"],
            "frame": {"x": r["x"], "y": r["y"], "w": r["w"], "h": r["h"]},
            "rotated": False, "trimmed": r["trimmed"],
            "spriteSourceSize": {"x": r["sx"], "y": r["sy"], "w": r["w"], "h": r["h"]},
            "sourceSize": {"w": r["srcw"], "h": r["srch"]},
            "duration": r["duration"],
        }
    meta = {"app": "sprite_export.py", "version": "1", "image": image_name, "format": "RGBA8888",
            "size": {"w": W, "h": H}, "scale": str(factor), "frameTags": tags}
    if fmt == "aseprite-array":
        return {"frames": [ase(r) for r in recs], "meta": meta}
    if fmt in ("aseprite-hash", "texturepacker"):
        frames = {}
        for r in recs:
            d = ase(r); key = d.pop("filename") + ".png"
            frames[key] = d
        return {"frames": frames, "meta": meta}
    if fmt == "unity":
        return {"texture": image_name, "size": {"width": W, "height": H}, "sprites": [
            {"name": r["name"],
             "rect": {"x": r["x"], "y": r["y"], "width": r["w"], "height": r["h"]},
             "rectBottomLeft": {"x": r["x"], "y": H - r["y"] - r["h"], "width": r["w"], "height": r["h"]},
             "pivot": {"x": 0.5, "y": 0.5}} for r in recs]}
    if fmt == "godot":
        return {"texture": image_name, "frames": [
            {"name": r["name"], "region": {"x": r["x"], "y": r["y"], "w": r["w"], "h": r["h"]},
             "duration_s": r["duration"] / 1000} for r in recs], "animations": tags}
    if fmt == "generic":
        return {"frames": [{"x": r["x"], "y": r["y"], "w": r["w"], "h": r["h"], "duration": r["duration"]} for r in recs],
                "meta": {"image": image_name, "frameWidth": recs[0]["srcw"], "frameHeight": recs[0]["srch"],
                         "frameCount": len(recs), "tags": tags}}
    raise SystemExit(f"unknown --json {fmt!r}")


def cmd_sheet(a) -> int:
    frames, durs, names = load_frames(a.inputs)
    if a.duration:
        durs = [a.duration] * len(frames)
    if len({f.size for f in frames}) > 1 and a.layout in ("horizontal", "vertical", "grid") and not a.trim:
        print("warning: frames differ in size; cells use the largest frame", file=sys.stderr)
    out = Path(a.output)
    out.parent.mkdir(parents=True, exist_ok=True)
    sheet, meta = build_sheet(frames, names, durs, a.layout, a.padding, a.columns, a.trim,
                              a.factor, a.method, parse_tags(a.tag), out.name, a.json)
    sheet.save(out, "PNG", optimize=True)
    msg = f"{out}: {sheet.width}x{sheet.height}, {len(frames)} frames, layout {a.layout}"
    if meta is not None:
        jp = out.with_suffix(".json")
        jp.write_text(json.dumps(meta, indent=2), encoding="utf-8")
        msg += f", JSON {a.json} -> {jp}"
    print(msg)
    return 0


# ---------------------------------------------------------------- gif

def gif_palette_frames(frames, alpha_threshold=128):
    """Map RGBA frames to P frames sharing one exact palette; index 0 is transparent.

    Raises ValueError if more than 255 opaque colours are used (GIF limit)."""
    colours, partial = {}, False
    for f in frames:
        for r, g, b, al in pixels(f):
            if 0 < al < 255:
                partial = True
            if al >= alpha_threshold and (r, g, b) not in colours:
                colours[(r, g, b)] = len(colours) + 1
    if len(colours) > 255:
        raise ValueError(f"{len(colours)} colours; GIF allows 255 + transparency. Reduce the palette first")
    pal = [255, 0, 255]  # index 0 = transparent key (magenta, never shown)
    for c in colours:
        pal += list(c)
    pal += [0] * (768 - len(pal))
    out = []
    for f in frames:
        idx = [colours[(r, g, b)] if al >= alpha_threshold else 0 for r, g, b, al in pixels(f)]
        p = Image.new("P", f.size)
        p.putpalette(pal)
        p.putdata(idx)
        out.append(p)
    return out, len(colours), partial


def write_gif(frames, path, durations_ms, loop=0, background=None):
    if background:
        bg = tuple(int(background.lstrip("#")[i:i + 2], 16) for i in (0, 2, 4)) + (255,)
        frames = [Image.alpha_composite(Image.new("RGBA", f.size, bg), f) for f in frames]
    pframes, ncol, partial = gif_palette_frames(frames)
    cs = [max(2, round(d / 10)) for d in durations_ms]  # GIF stores centiseconds; <2cs gets clamped by browsers
    kw = dict(save_all=True, append_images=pframes[1:], duration=[c * 10 for c in cs],
              disposal=2, optimize=False)
    if not background:
        kw["transparency"] = 0
    if loop is not None and loop >= 0:
        kw["loop"] = loop  # 0 = forever; omit for play-once in most viewers
    pframes[0].save(path, "GIF", **kw)
    return ncol, partial, cs


def cmd_gif(a) -> int:
    frames, durs, _ = load_frames(a.inputs)
    if a.method != "nearest" or a.factor > 1:
        frames = [upscale(f, a.method, a.factor) for f in frames]
    if a.fps:
        durs = [1000 / a.fps] * len(frames)
    elif a.duration:
        durs = [a.duration] * len(frames)
    else:
        durs = [d if d is not None else 100 for d in durs]
    out = Path(a.output)
    out.parent.mkdir(parents=True, exist_ok=True)
    loop = None if a.loop < 0 else a.loop
    ncol, partial, cs = write_gif(frames, out, durs, loop, a.background)
    if partial and not a.background:
        print("warning: semi-transparent pixels became fully opaque or clear (GIF alpha is 1-bit); "
              "use --background or export PNG/WebP for soft edges", file=sys.stderr)
    if any(round(d / 10) < 2 for d in durs):
        print("warning: frames under 20 ms were raised to 20 ms (browsers slow faster frames)", file=sys.stderr)
    kb = out.stat().st_size / 1024
    print(f"{out}: {frames[0].width}x{frames[0].height}, {len(frames)} frames, {ncol} colours, "
          f"{kb:.1f} KB, loop={'once' if loop is None else ('forever' if loop == 0 else loop)}")
    if kb > 2048:
        print("note: over 2 MB; consider fewer frames, smaller factor, or a spritesheet/video", file=sys.stderr)
    return 0


# ---------------------------------------------------------------- compare

def _data_url(img):
    buf = io.BytesIO(); img.save(buf, "PNG")
    return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()


def cmd_compare(a) -> int:
    with Image.open(a.input) as im:
        src = to_rgba(im.copy())
    display = a.display or 4
    rows = [("Original 1x", src, "source")]
    rows.append((f"Nearest {display}x", scale_nearest(src, display), "every pixel becomes an NxN block"))
    rows.append(("Scale2x", scale2x(src), "edge-aware 2x, source colours only"))
    rows.append(("Scale3x", scale3x(src), "edge-aware 3x, 8-neighbour rules"))
    rows.append(("Scale4x (2x twice)", scale2x(scale2x(src)), "Scale2x applied twice"))
    cards = []
    for title, img, note in rows:
        k = max(1, (src.width * display) // img.width)
        cards.append(
            f'<figure><img src="{_data_url(img)}" width="{img.width * k}" height="{img.height * k}" '
            f'alt="{html.escape(title)}"><figcaption><b>{html.escape(title)}</b> {img.width}x{img.height}'
            f'<br>{html.escape(note)}</figcaption></figure>')
    page = f"""<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>Upscale comparison</title>
<style>
:root{{--bg:#f4f4f4;--fg:#222;--card:#fff;--line:#ccc}}
@media (prefers-color-scheme:dark){{:root{{--bg:#1e1e1e;--fg:#ddd;--card:#2a2a2a;--line:#444}}}}
body{{background:var(--bg);color:var(--fg);font:14px system-ui,sans-serif;margin:16px}}
main{{display:flex;flex-wrap:wrap;gap:16px}}
figure{{background:var(--card);border:1px solid var(--line);margin:0;padding:12px;max-width:100%}}
img{{image-rendering:pixelated;image-rendering:crisp-edges;max-width:100%;height:auto;
background:repeating-conic-gradient(#8884 0 25%,transparent 0 50%) 0 0/16px 16px}}
</style></head><body><h1>{html.escape(Path(a.input).name)} - upscale comparison</h1>
<p>All shown at the same display size ({display}x) with pixelated rendering.</p>
<main>{''.join(cards)}</main></body></html>"""
    out = Path(a.output); out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(page, encoding="utf-8")
    print(f"{out}: open it in a browser ({out.resolve().as_uri()})")
    return 0


# ---------------------------------------------------------------- cli

def main(argv=None) -> int:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(dest="cmd", required=True)
    meth = dict(choices=list(METHODS), default="nearest")

    s = sub.add_parser("scale", help="upscale one PNG or a directory of PNGs")
    s.add_argument("input"); s.add_argument("output")
    s.add_argument("--method", **meth)
    s.add_argument("--factor", type=int, default=0,
                   help="nearest: the scale (default 2); other methods: extra nearest factor after (default 1)")
    s.set_defaults(fn=cmd_scale)

    s = sub.add_parser("sheet", help="pack frames into a spritesheet + JSON")
    s.add_argument("inputs", nargs="+", help="PNG files, directories or an animated GIF; last arg is output")
    s.add_argument("--layout", choices=["horizontal", "vertical", "grid", "packed"], default="horizontal")
    s.add_argument("--columns", type=int)
    s.add_argument("--padding", type=int, default=0)
    s.add_argument("--trim", action="store_true", help="crop transparent borders (records spriteSourceSize)")
    s.add_argument("--factor", type=int, default=1)
    s.add_argument("--method", **meth)
    s.add_argument("--duration", type=int, help="ms per frame (overrides GIF timing; default 100)")
    s.add_argument("--json", default="aseprite-array",
                   choices=["aseprite-array", "aseprite-hash", "texturepacker", "unity", "godot", "generic", "none"])
    s.add_argument("--tag", action="append", help="name:from-to[:direction], repeatable")
    s.set_defaults(fn=cmd_sheet)

    s = sub.add_parser("gif", help="animated GIF from frames")
    s.add_argument("inputs", nargs="+", help="PNG files, directories or a GIF; last arg is output")
    s.add_argument("--fps", type=float)
    s.add_argument("--duration", type=int, help="ms per frame")
    s.add_argument("--loop", type=int, default=0, help="0 forever (default), N times, -1 play once")
    s.add_argument("--factor", type=int, default=1)
    s.add_argument("--method", **meth)
    s.add_argument("--background", help="#RRGGBB to flatten onto instead of transparency")
    s.set_defaults(fn=cmd_gif)

    s = sub.add_parser("compare", help="HTML comparison of upscalers")
    s.add_argument("input"); s.add_argument("output")
    s.add_argument("--display", type=int, help="display scale (default 4)")
    s.set_defaults(fn=cmd_compare)

    a = p.parse_args(argv)
    if a.cmd in ("sheet", "gif"):
        if len(a.inputs) < 2:
            p.error("give at least one input and an output")
        a.inputs, a.output = a.inputs[:-1], a.inputs[-1]
    if getattr(a, "factor", 1) < 0:
        p.error("--factor must be a positive integer (pixel art scales by whole numbers only)")
    return a.fn(a)


if __name__ == "__main__":
    sys.exit(main())
