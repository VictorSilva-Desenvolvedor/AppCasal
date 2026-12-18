"""Turn `aseprite-inspect.mjs --json` output into engine-ready runtime metadata.

Implements the inference recipes of reference/aseprite-inference.md: effective
timeline (speed fallback only for 0 ms frames), layer paths from childLevel, tags
as clips with their frameMs subset, slices carried forward per frame (pivot or a
recorded fallback), per-frame bounds and empty-frame detection (needs
--decode-cels), deterministic cel order (layerIndex + zIndex, then zIndex).
Every inferred value that the file did not state is listed under "assumptions".

Usage:
    node aseprite-inspect.mjs hero.aseprite --json --decode-cels > hero.inspect.json
    python ase_to_engine.py hero.inspect.json -o hero.runtime.json [--pivot-fallback bottom-center]

Standard library only.
"""
import argparse
import json
import sys

DIRECTIONS = {0: "forward", 1: "reverse", 2: "pingpong", 3: "pingpong_reverse"}
LAYER_GROUP = 1
FALLBACKS = ("center", "bottom-center", "top-left")


def effective_timeline(report):
    speed = report["header"].get("speedDeprecatedMs", 100)
    raw = [f.get("durationMs", 0) for f in report["frames"]]
    eff = [d if d > 0 else speed for d in raw]
    return raw, eff


def layer_paths(layers):
    stack, out = [], []
    for layer in layers:
        level = layer.get("childLevel", 0)
        stack = stack[:level]
        stack.append(layer["name"])
        out.append("/".join(stack))
    return out


def cels_of(frame):
    return [c["data"] for c in frame.get("chunks", []) if c.get("type") == "cel"]


def frame_bounds(report, layers):
    """Union of decoded cel bounds in sprite space; None when nothing visible.

    Returns (bounds_list, decoded) where decoded tells whether pixels were read.
    Hidden layers (flag 1 = visible) are ignored.
    """
    decoded = report.get("notes", {}).get("decodeCels", False)
    out = []
    by_key = {(fi, c["layerIndex"]): c for fi, fr in enumerate(report["frames"]) for c in cels_of(fr)}
    for frame in report["frames"]:
        box = None
        for cel in cels_of(frame):
            if cel.get("celType") == 1:   # linked: position comes from the target cel
                target = by_key.get((cel.get("linkFrame"), cel["layerIndex"]))
                if target:
                    cel = {**cel, "x": target["x"], "y": target["y"]}
            li = cel["layerIndex"]
            if li < len(layers) and not layers[li].get("flags", 1) & 1:
                continue
            b = cel.get("decodedBounds")
            if not b:
                continue
            x0, y0 = cel["x"] + b["x"], cel["y"] + b["y"]
            x1, y1 = x0 + b["w"], y0 + b["h"]
            if box is None:
                box = [x0, y0, x1, y1]
            else:
                box = [min(box[0], x0), min(box[1], y0), max(box[2], x1), max(box[3], y1)]
        out.append(None if box is None else
                   {"x": box[0], "y": box[1], "w": box[2] - box[0], "h": box[3] - box[1]})
    return out, decoded


def render_order(frame, layer_count):
    cels = cels_of(frame)
    return [c["layerIndex"] for c in sorted(
        cels, key=lambda c: (c["layerIndex"] + c.get("zIndex", 0), c.get("zIndex", 0)))
        if c["layerIndex"] < layer_count]


def fallback_pivot(bounds, kind):
    x, y, w, h = bounds["x"], bounds["y"], bounds["w"], bounds["h"]
    if kind == "center":
        return {"x": x + w // 2, "y": y + h // 2}
    if kind == "bottom-center":
        return {"x": x + w // 2, "y": y + h}
    return {"x": x, "y": y}


def slices_per_frame(slices, n_frames, pivot_fallback, assumptions):
    out = {}
    for s in slices:
        keys = sorted(s.get("keys", []), key=lambda k: k["frame"])
        per, cur, ki = [], None, 0
        for f in range(n_frames):
            while ki < len(keys) and keys[ki]["frame"] <= f:
                cur = keys[ki]; ki += 1
            if cur is None:
                per.append(None); continue
            entry = {"bounds": cur["bounds"]}
            if "center" in cur:
                entry["nineSlice"] = cur["center"]
            if "pivot" in cur:
                p = cur["pivot"]
                entry["pivot"] = {"x": cur["bounds"]["x"] + p["x"], "y": cur["bounds"]["y"] + p["y"]}
                entry["pivotSource"] = "file"
            else:
                entry["pivot"] = fallback_pivot(cur["bounds"], pivot_fallback)
                entry["pivotSource"] = "fallback:" + pivot_fallback
            per.append(entry)
        if any(e and e["pivotSource"] != "file" for e in per):
            assumptions.append(f"slice {s['name']!r}: no pivot in file, used {pivot_fallback}")
        out[s["name"]] = per
    return out


def convert(report, pivot_fallback="bottom-center"):
    if pivot_fallback not in FALLBACKS:
        raise ValueError(f"pivot_fallback must be one of {FALLBACKS}")
    assumptions = []
    raw, eff = effective_timeline(report)
    if raw != eff:
        zero = [i for i, d in enumerate(raw) if d <= 0]
        assumptions.append(f"frames {zero} have 0 ms; used deprecated header speed "
                           f"{report['header'].get('speedDeprecatedMs')} ms")
    layers = report.get("layers", [])
    paths = layer_paths(layers)
    bounds, decoded = frame_bounds(report, layers)
    empty = [i for i, b in enumerate(bounds) if b is None] if decoded else None
    if not decoded:
        assumptions.append("bounds/empty frames unknown: inspect was run without --decode-cels")
    if empty and 0 in empty:
        assumptions.append("frame 0 is empty: probably a guide spacer; start clips at 1 or drop it")
    clips = []
    for t in report.get("tags", []):
        clip = {"name": t["name"], "from": t["from"], "to": t["to"],
                "direction": DIRECTIONS.get(t.get("direction"), f"unknown:{t.get('direction')}"),
                "repeat": t.get("repeat", 0),
                "frameMs": eff[t["from"]:t["to"] + 1]}
        if empty:
            holes = [i for i in empty if t["from"] <= i <= t["to"]]
            if holes:
                clip["emptyFrames"] = holes
        clips.append(clip)
    if not clips:
        assumptions.append("no tags in file: one clip 'all' spans every frame")
        clips.append({"name": "all", "from": 0, "to": len(eff) - 1, "direction": "forward",
                      "repeat": 0, "frameMs": eff})
    h = report["header"]
    return {
        "source": report.get("path"),
        "size": {"w": h["width"], "h": h["height"]},
        "colorMode": {32: "rgba", 16: "grayscale", 8: "indexed"}.get(h["colorDepthBpp"], "unknown"),
        "frames": [{"index": i, "durationMs": eff[i], "rawDurationMs": raw[i],
                    "bounds": bounds[i] if decoded else None,
                    "renderOrder": [paths[li] for li in render_order(f, len(paths))]}
                   for i, f in enumerate(report["frames"])],
        "layers": [{"path": p, "visible": bool(l.get("flags", 1) & 1),
                    "group": l.get("type") == LAYER_GROUP, "opacity": l.get("opacity", 255),
                    "blendMode": l.get("blendMode", 0)} for p, l in zip(paths, layers)],
        "clips": clips,
        "slices": slices_per_frame(report.get("slices", []), len(eff), pivot_fallback, assumptions),
        "timeline": {"frameMs": eff, "totalMs": sum(eff)},
        "emptyFrames": empty,
        "boundsSource": "pixels" if decoded else "none",
        "assumptions": assumptions,
    }


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("inspect_json", help="output of aseprite-inspect.mjs --json ('-' = stdin)")
    ap.add_argument("-o", "--output", help="write here instead of stdout")
    ap.add_argument("--pivot-fallback", default="bottom-center", choices=FALLBACKS)
    a = ap.parse_args(argv)
    src = sys.stdin if a.inspect_json == "-" else open(a.inspect_json, encoding="utf-8")
    with src:
        report = json.load(src)
    out = json.dumps(convert(report, a.pivot_fallback), indent=2)
    if a.output:
        with open(a.output, "w", encoding="utf-8", newline="\n") as f:
            f.write(out + "\n")
        print(f"wrote {a.output}")
    else:
        print(out)


if __name__ == "__main__":
    main()
