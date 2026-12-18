#!/usr/bin/env python3
"""Pixel grids as text: the grid loop without an MCP server.

A grid is a picture written one character per pixel, with a legend:

    ```grid knight-16
    O = outline   #2b1d2e
    L = skin      #f2b48a
    ---
    .OO.
    OLLO
    ```

`.` is transparent unless the legend redefines it. Legend lines are
`<glyph> = <role> #rrggbb` (role optional, `#rrggbbaa` allowed).

Commands (stdlib only; Windows, macOS, Linux):
  check   FILE                 validate every grid block (ragged rows, unknown or unused glyphs)
  render  FILE [--out DIR] [--scale N] [--name NAME]
                               preview PNGs, transparent cells as a checkerboard
  write   FILE OUT.png [--name NAME]
                               1x RGBA PNG, ready to import into any editor or engine
  read    IMAGE.png [--region x,y,w,h] [--name NAME]
                               read a PNG back as a grid block (edit the rows, then `write`)
  palette QUERY [--format hex|gpl|list]
                               look up a preset in ../assets/palettes.json
Exit code 0 = ok, 1 = problems found, 2 = usage or input error.
"""
from __future__ import annotations

import argparse
import json
import pathlib
import re
import struct
import sys
import zlib

OPEN = re.compile(r"^```grid(?:\s+(\S+))?\s*$")
LEGEND = re.compile(r"^(\S)\s*=\s*(?:(.+?)\s+)?(#[0-9a-fA-F]{6}(?:[0-9a-fA-F]{2})?)\s*$")
GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789#@%&*+=?!$~^<>/|"
PALETTES = pathlib.Path(__file__).resolve().parent.parent / "assets" / "palettes.json"


class GridError(ValueError):
    pass


def parse(text: str, source: str = "<text>") -> list[dict]:
    """Return every grid block. A file without fences is read as one bare grid."""
    lines = text.splitlines()
    blocks: list[dict] = []
    i = 0
    if not any(line.startswith("```") for line in lines):
        if "---" not in lines:
            return []
        return [_parse_body(lines, source, 1, "grid", closed=True)]
    while i < len(lines):
        m = OPEN.match(lines[i])
        if not m:
            i += 1
            continue
        start = i + 1
        j = start
        while j < len(lines) and not lines[j].startswith("```"):
            j += 1
        if j >= len(lines):
            raise GridError(f"{source}:{i + 1}: grid block is not closed")
        blocks.append(_parse_body(lines[start:j], source, start + 1, m.group(1) or f"grid-{len(blocks) + 1}"))
        i = j + 1
    return blocks


def _parse_body(body: list[str], source: str, first_line: int, name: str, closed: bool = True) -> dict:
    if "---" not in body:
        raise GridError(f"{source}:{first_line}: grid '{name}' has no '---' between legend and rows")
    sep = body.index("---")
    legend: dict[str, dict] = {}
    for k, line in enumerate(body[:sep]):
        if not line.strip():
            continue
        m = LEGEND.match(line.strip())
        if not m:
            raise GridError(f"{source}:{first_line + k}: legend line must be '<glyph> = <role> #rrggbb', got '{line}'")
        legend[m.group(1)] = {"role": (m.group(2) or "").strip(), "hex": m.group(3).lower()}
    rows = [r for r in body[sep + 1:]]
    while rows and not rows[-1].strip():
        rows.pop()
    return {"name": name, "line": first_line, "legend": legend, "rows": rows, "source": source}


def problems(block: dict) -> list[str]:
    where = f"{block['source']}:{block['line']} '{block['name']}'"
    rows, legend = block["rows"], block["legend"]
    if not rows:
        return [f"{where}: no rows"]
    out = []
    width = len(rows[0])
    for r, row in enumerate(rows):
        if len(row) != width:
            out.append(f"{where}: row {r} has {len(row)} cells, row 0 has {width}")
        for c, g in enumerate(row):
            if g != "." and g not in legend:
                out.append(f"{where}: row {r} col {c} uses '{g}', not in the legend")
    for g in legend:
        if not any(g in row for row in rows):
            out.append(f"{where}: legend glyph '{g}' is never used")
    if width > 256 or len(rows) > 256:
        out.append(f"{where}: {width}x{len(rows)} exceeds 256x256; split it into regions")
    return out


def _rgba(hexcode: str) -> tuple[int, int, int, int]:
    h = hexcode.lstrip("#")
    a = int(h[6:8], 16) if len(h) == 8 else 255
    return int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a


def _cell(block: dict, g: str):
    if g in block["legend"]:
        return _rgba(block["legend"][g]["hex"])
    if g == ".":
        return None
    raise GridError(f"glyph '{g}' not in legend of '{block['name']}'")


def png_bytes(pixels: list[list[tuple[int, int, int, int]]]) -> bytes:
    h = len(pixels)
    w = len(pixels[0]) if h else 0
    raw = bytearray()
    for row in pixels:
        raw.append(0)
        for px in row:
            raw.extend(px)

    def chunk(kind: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(bytes(raw), 9)) + chunk(b"IEND", b"")


def to_pixels(block: dict, scale: int = 1, checker: bool = False):
    out = []
    for y, row in enumerate(block["rows"]):
        line = []
        for x, g in enumerate(row):
            line.append(_cell(block, g))
        for sy in range(scale):
            scaled = []
            for x, px in enumerate(line):
                for sx in range(scale):
                    if px is None:
                        if checker:
                            px_x, px_y = x * scale + sx, y * scale + sy
                            v = 0xE6 if ((px_x // 6 + px_y // 6) & 1) == 0 else 0xCC
                            scaled.append((v, v, v, 255))
                        else:
                            scaled.append((0, 0, 0, 0))
                    else:
                        scaled.append(px)
            out.append(scaled)
    return out


def read_png(data: bytes) -> list[list[tuple[int, int, int, int]]]:
    """Decode a non-interlaced 8-bit PNG (grey, grey+alpha, RGB, RGBA, palette)."""
    if data[:8] != b"\x89PNG\r\n\x1a\n":
        raise GridError("not a PNG file")
    pos, idat, plte, trns = 8, b"", None, None
    w = h = depth = ctype = interlace = None
    while pos < len(data):
        (length,) = struct.unpack(">I", data[pos:pos + 4])
        kind = data[pos + 4:pos + 8]
        body = data[pos + 8:pos + 8 + length]
        pos += 12 + length
        if kind == b"IHDR":
            w, h, depth, ctype, _, _, interlace = struct.unpack(">IIBBBBB", body)
        elif kind == b"PLTE":
            plte = [tuple(body[i:i + 3]) for i in range(0, len(body), 3)]
        elif kind == b"tRNS":
            trns = body
        elif kind == b"IDAT":
            idat += body
        elif kind == b"IEND":
            break
    if depth != 8 or interlace:
        raise GridError(f"only 8-bit non-interlaced PNGs are supported (got depth {depth}, interlace {interlace}); re-save the file")
    channels = {0: 1, 2: 3, 3: 1, 4: 2, 6: 4}[ctype]
    stride = w * channels
    raw = zlib.decompress(idat)
    rows, prev, p = [], bytearray(stride), 0
    for _ in range(h):
        f = raw[p]
        line = bytearray(raw[p + 1:p + 1 + stride])
        p += 1 + stride
        for i in range(stride):
            a = line[i - channels] if i >= channels else 0
            b = prev[i]
            c = prev[i - channels] if i >= channels else 0
            if f == 1:
                line[i] = (line[i] + a) & 255
            elif f == 2:
                line[i] = (line[i] + b) & 255
            elif f == 3:
                line[i] = (line[i] + (a + b) // 2) & 255
            elif f == 4:
                pa, pb, pc = abs(b - c), abs(a - c), abs(a + b - 2 * c)
                pred = a if pa <= pb and pa <= pc else (b if pb <= pc else c)
                line[i] = (line[i] + pred) & 255
        rows.append(line)
        prev = line
    out = []
    for line in rows:
        px = []
        for x in range(w):
            v = line[x * channels:(x + 1) * channels]
            if ctype == 0:
                px.append((v[0], v[0], v[0], 255))
            elif ctype == 4:
                px.append((v[0], v[0], v[0], v[1]))
            elif ctype == 2:
                px.append((v[0], v[1], v[2], 255))
            elif ctype == 6:
                px.append(tuple(v))
            else:
                r, g, b = plte[v[0]]
                a = trns[v[0]] if trns is not None and v[0] < len(trns) else 255
                px.append((r, g, b, a))
        out.append(px)
    return out


def to_grid(pixels, name: str = "read", region=None) -> str:
    if region:
        x0, y0, rw, rh = region
        pixels = [row[x0:x0 + rw] for row in pixels[y0:y0 + rh]]
    legend: dict[tuple, str] = {}
    rows = []
    for row in pixels:
        s = []
        for px in row:
            if px[3] == 0:
                s.append(".")
                continue
            if px not in legend:
                if len(legend) >= len(GLYPHS):
                    raise GridError(f"more than {len(GLYPHS)} distinct colours: quantize first or read a smaller region")
                legend[px] = GLYPHS[len(legend)]
            s.append(legend[px])
        rows.append("".join(s))
    lines = [f"```grid {name}"]
    for px, g in legend.items():
        hx = "#%02x%02x%02x" % px[:3] + ("" if px[3] == 255 else "%02x" % px[3])
        lines.append(f"{g} = colour-{g} {hx}")
    lines.append("---")
    lines.extend(rows)
    lines.append("```")
    return "\n".join(lines) + "\n"


def find_palette(query: str, path: pathlib.Path = PALETTES) -> dict:
    presets = json.loads(path.read_text(encoding="utf-8"))["presets"]
    q = query.lower().strip()
    if q in presets:
        return presets[q]
    hits = [p for k, p in presets.items() if q == p["name"].lower() or q in [t.strip().lower() for t in p.get("tags", [])]]
    hits = hits or [p for k, p in presets.items() if q in k or q in p["name"].lower()]
    if not hits:
        raise GridError(f"no palette matches '{query}'")
    return hits[0]


def _select(blocks, name):
    if name:
        blocks = [b for b in blocks if b["name"] == name]
        if not blocks:
            raise GridError(f"no grid named '{name}'")
    return blocks


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    sub = ap.add_subparsers(dest="cmd", required=True)
    c = sub.add_parser("check"); c.add_argument("file")
    r = sub.add_parser("render"); r.add_argument("file"); r.add_argument("--out", default="."); r.add_argument("--scale", type=int, default=12); r.add_argument("--name")
    w = sub.add_parser("write"); w.add_argument("file"); w.add_argument("out"); w.add_argument("--name")
    rd = sub.add_parser("read"); rd.add_argument("image"); rd.add_argument("--region"); rd.add_argument("--name", default="read")
    p = sub.add_parser("palette"); p.add_argument("query"); p.add_argument("--format", choices=["hex", "gpl", "list"], default="hex")
    a = ap.parse_args(argv)
    try:
        if a.cmd in ("check", "render", "write"):
            text = pathlib.Path(a.file).read_text(encoding="utf-8")
            blocks = parse(text, a.file)
            if a.cmd == "check":
                found = [m for b in blocks for m in problems(b)]
                for m in found:
                    print(m)
                print(f"{len(blocks)} grid(s), {len(found)} problem(s)")
                return 1 if found else 0
            blocks = _select(blocks, a.name)
            for b in blocks:
                bad = problems(b)
                if any("never used" not in m for m in bad):
                    raise GridError("; ".join(bad))
            if a.cmd == "write":
                if len(blocks) != 1:
                    raise GridError(f"{len(blocks)} grids found; pick one with --name")
                pathlib.Path(a.out).write_bytes(png_bytes(to_pixels(blocks[0])))
                print(a.out)
                return 0
            out = pathlib.Path(a.out); out.mkdir(parents=True, exist_ok=True)
            for b in blocks:
                f = out / f"{b['name']}.png"
                f.write_bytes(png_bytes(to_pixels(b, max(1, a.scale), checker=True)))
                print(f)
            return 0
        if a.cmd == "read":
            region = tuple(int(v) for v in a.region.split(",")) if a.region else None
            if region and len(region) != 4:
                raise GridError("--region is x,y,w,h")
            sys.stdout.write(to_grid(read_png(pathlib.Path(a.image).read_bytes()), a.name, region))
            return 0
        pal = find_palette(a.query)
        if a.format == "hex":
            print("\n".join(c.lstrip("#") for c in pal["colors"]))
        elif a.format == "gpl":
            print(f"GIMP Palette\nName: {pal['name']}\nColumns: 8\n#")
            for c in pal["colors"]:
                r_, g_, b_, _ = _rgba(c)
                print(f"{r_:3d} {g_:3d} {b_:3d}\t{c}")
        else:
            print(f"{pal['name']} by {pal.get('author', '?')} ({pal['size']} colours) {pal.get('source', '')}".rstrip())
            print(" ".join(pal["colors"]))
        return 0
    except (GridError, OSError, KeyError, json.JSONDecodeError) as e:
        print(f"error: {e}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())
