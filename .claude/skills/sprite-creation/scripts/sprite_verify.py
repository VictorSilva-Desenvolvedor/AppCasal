#!/usr/bin/env python3
"""Measure a sprite instead of eyeballing it: edit diff, drawing assessment, loop check.

Port of the verification method documented by MalloyTheDev/aseprite-mcp
(`diff_sprites`, `assess_sprite`, `validate_loop`) to plain PNGs with Pillow, so
it works with any editor or MCP (export the frame(s) first).

  diff   BEFORE.png AFTER.png [--expect identical|silhouette|interior|coverage|mixed]
         buckets: silhouette_added/removed, interior_changed, coverage_changed.
         "Nothing changed" is reported loudly: an edit that went nowhere looks
         exactly like one that was not needed.
  assess IMAGE.png [--ramp "#aabbcc,#..."] [--tile] [--standing] [--cvd]
         colours, isolated pixels (noise), bbox, canvas fill, centring, mirror
         symmetry, edge contact, top tone share, darkest-colour share, row
         structure (air between limbs, welded rows, waists, gutters), palette
         conformance and ramp chroma (hue span, HLS saturation floor, grey steps)
         against a declared ramp, tile seam ratio; --standing: mass centroid over
         the support base; --cvd: touching colour pairs that collapse under
         deuteranopia/protanopia (CIEDE2000, Vienot matrices).
  spec   SPEC.json|SPEC.yaml ASSET.(png|aseprite) [--data SHEET.json] [--frame WxH]
         structure vs declaration (canvas, layers, frames, tags, slices, palette
         capacity) with `checked`, `unverifiable` and `verifiable`; .aseprite is
         read through the Aseprite CLI when it is on PATH (or $ASEPRITE).
  loop   FRAME.png ... | --sheet SHEET.png --frame WxH [--count N]
         [--durations 100,100,...] [--one-shot] [--jitter 1] [--calm 0.2]
         hashes, bbox, centroid, contact (bottom) row, spacing, durations,
         changed-pixel share per step; faults: wrap frame repeating the first
         (error for a loop), empty frames (error), duplicated adjacent poses,
         uniform placeholder timing, wobbling spacing, drifting contact row,
         a step changing more than --calm of the pixels (warnings).
Output is JSON. Exit 0 = passed, 1 = check failed, 2 = usage/input error.
"""
from __future__ import annotations

import argparse
import hashlib
import colorsys
import itertools
import json
import math
import os
import shutil
import subprocess
import sys
import tempfile

try:
    from PIL import Image
except ImportError:  # pragma: no cover
    print("error: Pillow is required (python -m pip install pillow)", file=sys.stderr)
    sys.exit(2)


def load(path: str) -> Image.Image:
    return Image.open(path).convert("RGBA")


def _px(img: Image.Image) -> list:
    get = getattr(img, "get_flattened_data", None)  # Pillow >= 12.1; getdata goes in 14
    return list(get() if get else img.getdata())


def diff(a: Image.Image, b: Image.Image, expect: str | None = None) -> dict:
    if a.size != b.size:
        raise ValueError(f"size mismatch {a.size} vs {b.size}: an offset question, not a diff")
    w, _ = a.size
    added = removed = interior = coverage = 0
    xs, ys, colours = [], [], set()
    for i, (p, q) in enumerate(zip(_px(a), _px(b))):
        if p == q or (p[3] == 0 and q[3] == 0):
            continue
        if p[3] == 0:
            added += 1
        elif q[3] == 0:
            removed += 1
        elif p[:3] == q[:3]:
            coverage += 1
        else:
            interior += 1
        xs.append(i % w)
        ys.append(i // w)
        colours.add("#%02x%02x%02x" % q[:3] if q[3] else "transparent")
    changed = added + removed + interior + coverage
    r = {"changed_pixels": changed, "silhouette_added": added, "silhouette_removed": removed,
         "interior_changed": interior, "coverage_changed": coverage,
         "box": [min(xs), min(ys), max(xs), max(ys)] if xs else None,
         "new_colours": sorted(colours)[:16]}
    if changed == 0:
        r["warning"] = ("NOTHING CHANGED. Usual causes: wrong layer, stale selection, drawing "
                        "off the canvas, exported the wrong frame, or the tool silently failed.")
    if expect:
        kinds = {k for k, v in (("silhouette", added + removed), ("interior", interior),
                                ("coverage", coverage)) if v}
        actual = "identical" if not kinds else kinds.pop() if len(kinds) == 1 else "mixed"
        r["verdict"] = {"expect": expect, "actual": actual,
                        "passed": actual == expect or (expect == "mixed" and changed > 0)}
    return r


def _hex(c) -> str:
    return "#%02x%02x%02x" % c[:3]


def _lum(c) -> float:
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]


def assess(img: Image.Image, ramp: list | None = None, tile: bool = False,
           standing: bool = False, cvd: bool = False) -> dict:
    w, h = img.size
    px = _px(img)
    at = lambda x, y: px[y * w + x]  # noqa: E731
    opaque = [(i % w, i // w) for i, p in enumerate(px) if p[3]]
    r: dict = {"size": [w, h], "drawn_pixels": len(opaque), "findings": []}
    if not opaque:
        r["findings"].append("canvas is empty")
        return r
    counts: dict = {}
    for x, y in opaque:
        k = _hex(at(x, y))
        counts[k] = counts.get(k, 0) + 1
    r["colours"] = len(counts)
    isolated = 0
    for x, y in opaque:
        c = at(x, y)
        if not any(0 <= x + dx < w and 0 <= y + dy < h and at(x + dx, y + dy) == c
                   for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
            isolated += 1
    r["isolated_pixels"] = isolated
    if isolated > max(2, len(opaque) // 50):
        r["findings"].append(f"{isolated} pixels have no same-colour neighbour: noise or "
                             "pillow dithering; clean strays unless they are eyes/highlights")
    xs, ys = [p[0] for p in opaque], [p[1] for p in opaque]
    bx0, by0, bx1, by1 = min(xs), min(ys), max(xs), max(ys)
    r["bbox"] = [bx0, by0, bx1, by1]
    r["canvas_fill"] = round(((bx1 - bx0 + 1) * (by1 - by0 + 1)) / (w * h), 3)
    full = bx0 == 0 and by0 == 0 and bx1 == w - 1 and by1 == h - 1 and len(opaque) == w * h
    if not full and len(counts) >= 3:
        off = ((bx0 + bx1) / 2 - (w - 1) / 2, (by0 + by1) / 2 - (h - 1) / 2)
        r["centre_offset"] = [round(off[0], 1), round(off[1], 1)]
        mism = sum(1 for x, y in opaque
                   if at(bx1 - (x - bx0), y)[3] == 0)
        r["mirror_mismatch"] = round(mism / len(opaque), 3)
        edge = sum(1 for x, y in opaque if x in (0, w - 1) or y in (0, h - 1))
        r["edge_contact"] = edge
        if edge:
            r["findings"].append(f"{edge} drawn pixels touch the canvas border: the silhouette "
                                 "is cut and cannot take an outline")
        top, n = max(counts.items(), key=lambda kv: kv[1])
        r["top_tone"] = {"colour": top, "share": round(n / len(opaque), 3)}
        if n / len(opaque) > 0.5:
            r["findings"].append(f"{top} covers {n / len(opaque):.0%} of the drawing: a fill, "
                                 "not a form; widen the value range")
        mask = [[px[y * w + x][3] > 0 for x in range(w)] for y in range(h)]
        rows = row_structure(mask, (bx0, by0, bx1, by1))
        r["row_structure"] = rows
        articulated = rows["gutters"] == 0 and (rows["rows_with_air"] or rows["waists"])
        if articulated and rows["rows_drawn"] and (
                rows["rows_with_air"] / rows["rows_drawn"] < OPEN_ROW_SHARE
                or rows["welded_rows"] / rows["rows_drawn"] > WELDED_ROWS_SHARE):
            r["findings"].append(
                f"{rows['welded_rows']} of {rows['rows_drawn']} rows are one run across most of "
                f"the width and only {rows['rows_with_air']} have air between parts: the masses "
                "fused; separate limbs by 2-3px of background before shading")
        if standing:
            sup = base_of_support(mask)
            r["support"] = sup
            if sup and sup["margin"] is not None and sup["margin"] < 0:
                r["findings"].append(f"mass centroid x={sup['centroid_x']} lies outside the "
                                     f"support base {sup['base']}: the figure is falling over")
            elif sup and sup["base"] is None:
                r["findings"].append("no contact run >= 2px in the bottom band: no feet to stand on")
        dark = min(counts, key=lambda k: _lum(tuple(int(k[i:i + 2], 16) for i in (1, 3, 5))))
        r["darkest"] = {"colour": dark, "share": round(counts[dark] / len(opaque), 3)}
    if ramp:
        rs = {c.lower() for c in ramp}
        on = sum(v for k, v in counts.items() if k in rs)
        r["palette_conformance"] = round(on / len(opaque), 4)
        off_cols = sorted(k for k in counts if k not in rs)
        if off_cols:
            r["off_ramp_colours"] = off_cols[:16]
            r["findings"].append(f"{len(opaque) - on} pixels in {len(off_cols)} colours are off "
                                 "the declared ramp (a filter, blend or AA leaked)")
    if ramp:
        ch = ramp_chroma(ramp)
        r["ramp_chroma"] = ch
        if ch["grey_steps"]:
            r["findings"].append(
                f"declared ramp rotates {ch['hue_span']:.0f} deg of hue but falls to "
                f"{ch['sat_floor']:.0%} HLS saturation with {ch['grey_steps']} grey step(s): "
                "interpolation crossed the neutral axis; hold chroma in the middle")
    if cvd:
        c = cvd_recheck(img)
        r["cvd"] = c
        for kind in ("deuteranopia", "protanopia"):
            if c[kind]["collapsed_pairs"]:
                r["findings"].append(
                    f"{c[kind]['collapsed_pairs']} touching colour pair(s) collapse under {kind} "
                    f"(e.g. {c[kind]['worst'][0]['colors']}): separate them by value or a keyline")
    if tile and w > 2 and h > 2:
        def dist(p, q):
            return sum(abs(p[i] - q[i]) for i in range(4))

        def ratio(seam, inner):
            return round(seam / inner, 2) if inner else (0.0 if not seam else float("inf"))
        inner_x = sum(dist(at(x, y), at(x + 1, y)) for y in range(h) for x in range(w - 1)) / (h * (w - 1))
        seam_x = sum(dist(at(w - 1, y), at(0, y)) for y in range(h)) / h
        inner_y = sum(dist(at(x, y), at(x, y + 1)) for x in range(w) for y in range(h - 1)) / (w * (h - 1))
        seam_y = sum(dist(at(x, h - 1), at(x, 0)) for x in range(w)) / w
        r["tile_seam_ratio"] = {"x": ratio(seam_x, inner_x), "y": ratio(seam_y, inner_y)}
        for axis, v in r["tile_seam_ratio"].items():
            if v > 2:
                r["findings"].append(f"wrap seam on {axis} is {v}x the interior contrast: visible seam")
    return r


# ---- ports of Malloy assess_sprite form/colour measures (core/quality.py, figure.py, ramplint.py)
WELDED_ROW_SHARE = 0.70   # a run this wide (share of bbox width) is a welded row
OPEN_ROW_SHARE = 0.40     # reading: fewer rows with air than this -> fused
WELDED_ROWS_SHARE = 0.30  # reading: more welded rows than this -> fused
WAIST_MIN_DEPTH = 2
HUE_INVISIBLE_SAT = 0.10  # HLS saturation under which hue is not visible
SUPPORT_BAND_FRACTION = 0.06
SUPPORT_MIN_CONTACT = 2
DE_PERCEPTIBLE, DE_ACCEPTABILITY = 1.3, 2.3
_CVD = {
    "deuteranopia": ((0.29275, 0.70725, 0.0), (0.29275, 0.70725, 0.0), (-0.02234, 0.02234, 1.0)),
    "protanopia": ((0.11238, 0.88762, 0.0), (0.11238, 0.88762, 0.0), (0.00401, -0.00401, 1.0)),
}


def _waists(widths: list) -> int:
    waists, peak, trough = 0, 0, None
    for wd in widths:
        if trough is None:
            if wd >= peak:
                peak = wd
            elif peak - wd >= WAIST_MIN_DEPTH:
                trough = wd
        elif wd < trough:
            trough = wd
        elif wd - trough >= WAIST_MIN_DEPTH:
            waists += 1
            peak, trough = wd, None
    return waists


def _runs(row: list) -> list:
    runs, start = [], None
    for x, filled in enumerate(list(row) + [False]):
        if filled and start is None:
            start = x
        elif not filled and start is not None:
            runs.append((start, x - 1))
            start = None
    return runs


def row_structure(mask: list, box) -> dict:
    x0, y0, x1, y1 = box
    bw = x1 - x0 + 1
    drawn = air = welded = widest = 0
    widths = []
    for row in mask[y0:y1 + 1]:
        runs = [b - a + 1 for a, b in _runs(row[x0:x1 + 1])]
        if not runs:
            continue
        drawn += 1
        widest = max(widest, max(runs))
        widths.append(sum(runs))
        air += len(runs) >= 2
        welded += max(runs) >= bw * WELDED_ROW_SHARE
    empty = [not any(mask[y][x] for y in range(y0, y1 + 1)) for x in range(x0, x1 + 1)]
    gutters = sum(1 for i, e in enumerate(empty) if e and not (i and empty[i - 1]))
    return {"rows_drawn": drawn, "rows_with_air": air, "welded_rows": welded,
            "widest_run": widest, "waists": _waists(widths), "gutters": gutters}


def _rgb(c):
    c = c.lstrip("#")
    return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4))


def ramp_chroma(ramp: list) -> dict:
    if not ramp:
        return {"hue_span": 0.0, "sat_floor": 0.0, "grey_steps": 0}
    hues, sats = [], []
    for c in ramp:
        r, g, b = _rgb(c)
        h, _l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
        hues.append(h * 360)
        sats.append(s)
    span = 0.0
    for a, b in itertools.combinations(hues, 2):
        gap = abs(a - b) % 360
        span = max(span, min(gap, 360 - gap))
    body = sats[1:-1] if len(sats) >= 4 else sats  # ends may desaturate on purpose
    return {"hue_span": round(span, 1), "sat_floor": round(min(body), 3),
            "grey_steps": sum(1 for s in body if s < HUE_INVISIBLE_SAT)}


def base_of_support(mask: list) -> dict | None:
    rows = [y for y, r in enumerate(mask) if any(r)]
    if not rows:
        return None
    top, bottom = rows[0], rows[-1]
    band = max(1, math.ceil(SUPPORT_BAND_FRACTION * (bottom - top + 1)))
    first = max(top, bottom - band + 1)
    spans = [s for y in range(first, bottom + 1) for s in _runs(mask[y])]
    wide = [s for s in spans if s[1] - s[0] + 1 >= SUPPORT_MIN_CONTACT]
    xs = [x for r in mask for x, f in enumerate(r) if f]
    cx = sum(xs) / len(xs)

    def span_of(runs):
        return (min(a for a, _ in runs), max(b for _, b in runs)) if runs else None
    base, naive = span_of(wide), span_of(spans)
    return {"centroid_x": round(cx, 2), "base": list(base) if base else None,
            "margin": round(min(cx - base[0], base[1] - cx), 2) if base else None,
            "contact_runs": len(wide), "band": [first, bottom],
            "naive_base": list(naive) if naive else None}


def _lin(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def _unlin(c):
    return 12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055


def simulate_cvd(rgb, kind: str):
    lin = [_lin(v / 255) for v in rgb[:3]]
    return tuple(max(0, min(255, round(_unlin(max(0.0, min(1.0, sum(k * v for k, v in zip(row, lin))))) * 255)))
                 for row in _CVD[kind])


def to_lab(rgb):
    r, g, b = (_lin(v / 255) for v in rgb[:3])
    xyz = (0.4124564 * r + 0.3575761 * g + 0.1804375 * b,
           0.2126729 * r + 0.7151522 * g + 0.0721750 * b,
           0.0193339 * r + 0.1191920 * g + 0.9503041 * b)

    def f(t):
        return t ** (1 / 3) if t > (6 / 29) ** 3 else t * (29 / 6) ** 2 / 3 + 4 / 29
    fx, fy, fz = (f(v / w) for v, w in zip(xyz, (0.95047, 1.0, 1.08883)))
    return (116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz))


def ciede2000(lab1, lab2) -> float:
    l1, a1, b1 = lab1
    l2, a2, b2 = lab2
    cbar = (math.hypot(a1, b1) + math.hypot(a2, b2)) / 2
    g = 0.5 * (1 - math.sqrt(cbar ** 7 / (cbar ** 7 + 25 ** 7))) if cbar else 0.5
    a1p, a2p = (1 + g) * a1, (1 + g) * a2
    c1p, c2p = math.hypot(a1p, b1), math.hypot(a2p, b2)

    def hue(a, b):
        return 0.0 if a == 0 and b == 0 else math.degrees(math.atan2(b, a)) % 360
    h1p, h2p = hue(a1p, b1), hue(a2p, b2)
    dl, dc = l2 - l1, c2p - c1p
    if c1p * c2p == 0:
        dh = 0.0
    elif abs(h2p - h1p) <= 180:
        dh = h2p - h1p
    elif h2p - h1p > 180:
        dh = h2p - h1p - 360
    else:
        dh = h2p - h1p + 360
    dhh = 2 * math.sqrt(c1p * c2p) * math.sin(math.radians(dh) / 2)
    lbar, cbarp = (l1 + l2) / 2, (c1p + c2p) / 2
    if c1p * c2p == 0:
        hbar = h1p + h2p
    elif abs(h1p - h2p) <= 180:
        hbar = (h1p + h2p) / 2
    elif h1p + h2p < 360:
        hbar = (h1p + h2p + 360) / 2
    else:
        hbar = (h1p + h2p - 360) / 2
    t = (1 - 0.17 * math.cos(math.radians(hbar - 30)) + 0.24 * math.cos(math.radians(2 * hbar))
         + 0.32 * math.cos(math.radians(3 * hbar + 6)) - 0.20 * math.cos(math.radians(4 * hbar - 63)))
    dtheta = 30 * math.exp(-(((hbar - 275) / 25) ** 2))
    rc = 2 * math.sqrt(cbarp ** 7 / (cbarp ** 7 + 25 ** 7)) if cbarp else 0.0
    sl = 1 + (0.015 * (lbar - 50) ** 2) / math.sqrt(20 + (lbar - 50) ** 2)
    sc, sh = 1 + 0.045 * cbarp, 1 + 0.015 * cbarp * t
    rt = -math.sin(math.radians(2 * dtheta)) * rc
    x, y, z = dl / sl, dc / sc, dhh / sh
    return math.sqrt(x * x + y * y + z * z + rt * y * z)


def cvd_recheck(img: Image.Image) -> dict:
    w, h = img.size
    px = _px(img)
    pairs = set()
    for i, p in enumerate(px):
        if not p[3]:
            continue
        x, y = i % w, i // w
        for j in ((i + 1) if x + 1 < w else None, (i + w) if y + 1 < h else None):
            if j is not None and px[j][3] and px[j][:3] != p[:3]:
                pairs.add(tuple(sorted((p[:3], px[j][:3]))))
    out = {"touching_pairs": len(pairs)}
    for kind in ("deuteranopia", "protanopia"):
        bad = []
        for a, b in pairs:
            before = ciede2000(to_lab(a), to_lab(b))
            if before < DE_ACCEPTABILITY:
                continue
            after = ciede2000(to_lab(simulate_cvd(a, kind)), to_lab(simulate_cvd(b, kind)))
            if after < DE_PERCEPTIBLE:
                bad.append({"colors": [_hex(a), _hex(b)], "de_before": round(before, 2),
                            "de_after": round(after, 2)})
        bad.sort(key=lambda d: d["de_after"])
        out[kind] = {"collapsed_pairs": len(bad), "worst": bad[:4]}
    return out


def split_sheet(sheet: Image.Image, fw: int, fh: int, count: int | None) -> list:
    cols, rows = sheet.width // fw, sheet.height // fh
    frames = [sheet.crop((c * fw, r * fh, (c + 1) * fw, (r + 1) * fh))
              for r in range(rows) for c in range(cols)]
    return frames[:count] if count else frames


def loop(frames: list, durations: list | None = None, loops: bool = True,
         jitter: float = 1.0, calm: float = 0.2) -> dict:
    if len(frames) < 2:
        raise ValueError("need at least 2 frames")
    size = frames[0].size
    if any(f.size != size for f in frames):
        raise ValueError("frames differ in size")
    errors, warnings, per = [], [], []
    for i, f in enumerate(frames):
        px = _px(f)
        w = f.width
        pts = [(j % w, j // w) for j, p in enumerate(px) if p[3]]
        e = {"frame": i + 1, "hash": hashlib.sha1(f.tobytes()).hexdigest()[:10]}
        if pts:
            xs, ys = [p[0] for p in pts], [p[1] for p in pts]
            e.update(bbox=[min(xs), min(ys), max(xs), max(ys)],
                     centroid=[round(sum(xs) / len(xs), 2), round(sum(ys) / len(ys), 2)],
                     contact_row=max(ys))
        else:
            errors.append(f"frame {i + 1} has nothing drawn")
        per.append(e)
    hashes = [e["hash"] for e in per]
    if loops and hashes[-1] == hashes[0]:
        errors.append("last frame repeats the first: the wrap shows one image twice; drop it")
    elif not loops and hashes[-1] == hashes[0]:
        warnings.append("one-shot ends on its first pose (fine only if intended)")
    for i in range(len(hashes) - 1):
        if hashes[i] == hashes[i + 1]:
            warnings.append(f"frames {i + 1} and {i + 2} are identical: hold the pose by "
                            "lengthening one frame's duration, not by duplicating it")
    cents = [e.get("centroid") for e in per]
    spacing = []
    seq = list(range(len(frames))) + ([0] if loops else [])
    for a, b in zip(seq, seq[1:]):
        if cents[a] and cents[b]:
            spacing.append(round(((cents[b][0] - cents[a][0]) ** 2 + (cents[b][1] - cents[a][1]) ** 2) ** 0.5, 2))
    reversals = 0
    for i in range(1, len(spacing) - 1):
        d1, d2 = spacing[i] - spacing[i - 1], spacing[i + 1] - spacing[i]
        if abs(d1) > jitter and abs(d2) > jitter and (d1 > 0) != (d2 > 0):
            reversals += 1
    if reversals > max(1, len(spacing) // 3):
        warnings.append(f"spacing wobbles ({reversals} reversals beyond {jitter}px): reads as a "
                        "limp, not as easing")
    rows = [e["contact_row"] for e in per if "contact_row" in e]
    if rows and max(rows) - min(rows) > 0:
        warnings.append(f"contact row moves {max(rows) - min(rows)}px: feet slide or sink "
                        "(expected only for jumps and bounces)")
    change = []
    for a, b in zip(seq, seq[1:]):
        pa, pb = _px(frames[a]), _px(frames[b])
        change.append(round(sum(1 for p, q in zip(pa, pb) if p != q) / len(pa), 3))
    fast = [i + 1 for i, c in enumerate(change) if c > calm]
    if fast:
        warnings.append(f"steps {fast} change more than {calm:.0%} of the pixels: too fast or a "
                        "pop (calm areas should change far less)")
    if durations:
        if len(durations) != len(frames):
            raise ValueError("--durations must list one value per frame")
        if len(set(durations)) == 1:
            warnings.append("uniform durations: placeholder timing; hold the extremes")
    return {"frames": per, "spacing": spacing, "changed_share": change,
            "durations": durations, "loops": loops,
            "validation": {"passed": not errors, "errors": errors, "warnings": warnings}}


# ---- port of Malloy validate_asset_against_spec (core/asset_spec.py compare_to_built)
def load_spec(path: str) -> dict:
    with open(path, encoding="utf-8") as f:
        text = f.read()
    if path.lower().endswith((".yaml", ".yml")):
        try:
            import yaml
        except ImportError:
            raise ValueError("YAML spec needs PyYAML (python -m pip install pyyaml); or use JSON")
        spec = yaml.safe_load(text)
    else:
        spec = json.loads(text)
    if not isinstance(spec, dict):
        raise ValueError("spec must be a mapping")
    return spec


def observe_data(data: dict) -> dict:
    """Aseprite --data JSON (hash or array) -> observed structure."""
    frames = data.get("frames") or {}
    frames = list(frames.values()) if isinstance(frames, dict) else list(frames)
    meta = data.get("meta") or {}
    obs = {"frames": len(frames), "source": "aseprite-json"}
    if frames:
        ss = frames[0].get("sourceSize") or {}
        obs["width"], obs["height"] = ss.get("w"), ss.get("h")
    for key, field in (("layers", "layers"), ("frameTags", "tags"), ("slices", "slices")):
        if key in meta:
            obs[field] = [e.get("name") for e in meta[key] if isinstance(e, dict)]
    return obs


def observe_png(img: Image.Image, frame: tuple | None = None) -> dict:
    obs = {"source": "png", "width": img.width, "height": img.height, "frames": 1}
    if img.mode == "P":
        obs["palette"] = len(img.getpalette() or []) // 3
    if frame:
        cells = split_sheet(img.convert("RGBA"), frame[0], frame[1], None)
        obs.update(width=frame[0], height=frame[1],
                   frames=sum(1 for c in cells if c.getbbox()))
    return obs


def find_aseprite() -> str | None:
    return os.environ.get("ASEPRITE") or shutil.which("aseprite")


def observe_aseprite(path: str) -> dict:
    exe = find_aseprite()
    if not exe:
        raise ValueError("Aseprite CLI not found (PATH or $ASEPRITE). Fallback: export "
                         "`aseprite -b f.aseprite --list-layers --list-tags --list-slices "
                         "--data f.json --sheet f.png` elsewhere and run `spec SPEC f.png --data f.json`")
    with tempfile.TemporaryDirectory() as d:
        dj, sh = os.path.join(d, "d.json"), os.path.join(d, "s.png")
        subprocess.run([exe, "-b", path, "--list-layers", "--list-tags", "--list-slices",
                        "--data", dj, "--format", "json-array", "--sheet", sh],
                       check=True, capture_output=True, timeout=120)
        with open(dj, encoding="utf-8") as f:
            obs = observe_data(json.load(f))
    obs["source"] = "aseprite-cli"
    return obs


def compare_to_spec(spec: dict, obs: dict) -> dict:
    mismatches, checked, unverifiable = [], [], []

    def note(field, declared, actual, detail):
        mismatches.append({"field": field, "declared": declared, "observed": actual, "detail": detail})
    canvas = spec.get("canvas") or {}
    if isinstance(canvas, dict) and canvas.get("width") and canvas.get("height"):
        checked.append("canvas")
        if (obs.get("width"), obs.get("height")) != (canvas["width"], canvas["height"]):
            note("canvas", f"{canvas['width']}x{canvas['height']}",
                 f"{obs.get('width')}x{obs.get('height')}", "the sprite is not the declared size")
    for field, what in (("layers", "layer"), ("slices", "slice")):
        decl = [n if isinstance(n, str) else n.get("name") for n in (spec.get(field) or [])
                if isinstance(n, (str, dict))]
        decl = [n for n in decl if isinstance(n, str)]
        if not decl:
            continue
        if field not in obs:
            unverifiable.append(field)
            continue
        checked.append(field)
        missing = [n for n in decl if n not in set(obs[field])]
        if missing:
            note(field, decl, sorted(obs[field]), f"declared {what}(s) missing: {', '.join(missing)}")
    anims = [a for a in (spec.get("animations") or []) if isinstance(a, dict)]
    if anims:
        checked.append("animations")
        want = sum(a.get("frame_count", 0) for a in anims)
        if want and obs.get("frames", 0) < want:
            note("animations", f"{want} frame(s)", f"{obs.get('frames')} frame(s)",
                 "fewer frames than the animations declare")
        names = [a["name"] for a in anims if isinstance(a.get("name"), str)]
        if names and "tags" not in obs:
            unverifiable.append("tags")
        elif names:
            absent = [n for n in names if n not in set(obs["tags"])]
            if absent:
                note("tags", names, sorted(obs["tags"]), f"animation(s) with no tag: {', '.join(absent)}")
    pal = [c for c in (spec.get("palette") or []) if isinstance(c, str)]
    if pal:
        if obs.get("palette") is None:
            unverifiable.append("palette")
        else:
            checked.append("palette")
            if obs["palette"] < len(pal):
                note("palette", f"{len(pal)} colour(s)", f"{obs['palette']} entries",
                     "the palette holds fewer entries than the spec declares")
    return {"ok": not mismatches, "checked": checked, "unverifiable": unverifiable,
            "mismatches": mismatches, "verifiable": bool(checked), "observed": obs}


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    sub = ap.add_subparsers(dest="cmd", required=True)
    d = sub.add_parser("diff")
    d.add_argument("before")
    d.add_argument("after")
    d.add_argument("--expect", choices=["identical", "silhouette", "interior", "coverage", "mixed"])
    a = sub.add_parser("assess")
    a.add_argument("image")
    a.add_argument("--ramp")
    a.add_argument("--tile", action="store_true")
    a.add_argument("--standing", action="store_true")
    a.add_argument("--cvd", action="store_true")
    sp = sub.add_parser("spec")
    sp.add_argument("spec")
    sp.add_argument("asset")
    sp.add_argument("--data")
    sp.add_argument("--frame")
    lp = sub.add_parser("loop")
    lp.add_argument("frames", nargs="*")
    lp.add_argument("--sheet")
    lp.add_argument("--frame")
    lp.add_argument("--count", type=int)
    lp.add_argument("--durations")
    lp.add_argument("--one-shot", action="store_true")
    lp.add_argument("--jitter", type=float, default=1.0)
    lp.add_argument("--calm", type=float, default=0.2)
    ns = ap.parse_args(argv)
    try:
        if ns.cmd == "diff":
            r = diff(load(ns.before), load(ns.after), ns.expect)
            ok = r.get("verdict", {}).get("passed", True)
        elif ns.cmd == "assess":
            ramp = [c.strip() for c in ns.ramp.split(",")] if ns.ramp else None
            r = assess(load(ns.image), ramp, ns.tile, ns.standing, ns.cvd)
            ok = True
        elif ns.cmd == "spec":
            spec = load_spec(ns.spec)
            if ns.asset.lower().endswith((".aseprite", ".ase")):
                obs = observe_aseprite(ns.asset)
            else:
                fr = tuple(int(v) for v in ns.frame.lower().split("x")) if ns.frame else None
                obs = observe_png(Image.open(ns.asset), fr)
                if ns.data:
                    with open(ns.data, encoding="utf-8") as f:
                        obs.update({k: v for k, v in observe_data(json.load(f)).items()
                                    if k != "source"})
            r = compare_to_spec(spec, obs)
            ok = r["ok"] and r["verifiable"]
        else:
            if ns.sheet:
                if not ns.frame:
                    raise ValueError("--sheet needs --frame WxH")
                fw, fh = (int(v) for v in ns.frame.lower().split("x"))
                frames = split_sheet(load(ns.sheet), fw, fh, ns.count)
            else:
                frames = [load(f) for f in ns.frames]
            durs = [int(v) for v in ns.durations.split(",")] if ns.durations else None
            r = loop(frames, durs, not ns.one_shot, ns.jitter, ns.calm)
            ok = r["validation"]["passed"]
    except (OSError, ValueError, subprocess.SubprocessError) as e:
        print(f"error: {e}", file=sys.stderr)
        return 2
    print(json.dumps(r, indent=1))
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
