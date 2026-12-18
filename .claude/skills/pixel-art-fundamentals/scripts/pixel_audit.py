#!/usr/bin/env python3
"""Audit a pixel-art PNG against the image-side rules of pixel-art-fundamentals.

Standard library only (works on Windows, macOS and Linux; no Pillow needed).

Checks:
  * colour count (opaque colours) against --max-colors
  * semi-transparent pixels (alpha not 0 or 255) -> soft/AA edges or bad export
  * pixels outside a palette file (--palette .hex / .gpl / .txt)
  * hidden upscale: the image is an integer upscale of a smaller native image
    (reports the factor; a non-integer-looking blur shows up as many colours)

Usage:
  python pixel_audit.py sprite.png [--max-colors 16] [--palette pal.hex] [--json]
Exit code: 0 = all checks passed, 1 = at least one check failed, 2 = bad input.
"""
from __future__ import annotations

import argparse
import json
import struct
import sys
import zlib
from pathlib import Path

PNG_SIG = b"\x89PNG\r\n\x1a\n"


class PngError(ValueError):
    pass


def _paeth(a: int, b: int, c: int) -> int:
    p = a + b - c
    pa, pb, pc = abs(p - a), abs(p - b), abs(p - c)
    if pa <= pb and pa <= pc:
        return a
    return b if pb <= pc else c


def read_png(path: str | Path) -> tuple[int, int, list[tuple[int, int, int, int]]]:
    """Return (width, height, pixels as RGBA tuples, row-major). 8-bit, non-interlaced."""
    data = Path(path).read_bytes()
    if not data.startswith(PNG_SIG):
        raise PngError("not a PNG file")
    pos, idat, plte, trns = 8, b"", None, None
    width = height = depth = ctype = interlace = None
    while pos < len(data):
        (length,) = struct.unpack(">I", data[pos:pos + 4])
        kind = data[pos + 4:pos + 8]
        chunk = data[pos + 8:pos + 8 + length]
        pos += 12 + length
        if kind == b"IHDR":
            width, height, depth, ctype, _, _, interlace = struct.unpack(">IIBBBBB", chunk)
        elif kind == b"PLTE":
            plte = [tuple(chunk[i:i + 3]) for i in range(0, len(chunk), 3)]
        elif kind == b"tRNS":
            trns = chunk
        elif kind == b"IDAT":
            idat += chunk
        elif kind == b"IEND":
            break
    if width is None:
        raise PngError("missing IHDR")
    if depth != 8 or interlace:
        raise PngError(f"only 8-bit non-interlaced PNG supported (depth={depth}, interlace={interlace})")
    channels = {0: 1, 2: 3, 3: 1, 4: 2, 6: 4}.get(ctype)
    if channels is None:
        raise PngError(f"unsupported colour type {ctype}")
    raw = zlib.decompress(idat)
    stride = width * channels
    prev = bytearray(stride)
    pixels: list[tuple[int, int, int, int]] = []
    i = 0
    for _ in range(height):
        ftype = raw[i]
        line = bytearray(raw[i + 1:i + 1 + stride])
        i += 1 + stride
        for x in range(stride):
            a = line[x - channels] if x >= channels else 0
            b = prev[x]
            c = prev[x - channels] if x >= channels else 0
            if ftype == 1:
                line[x] = (line[x] + a) & 255
            elif ftype == 2:
                line[x] = (line[x] + b) & 255
            elif ftype == 3:
                line[x] = (line[x] + ((a + b) >> 1)) & 255
            elif ftype == 4:
                line[x] = (line[x] + _paeth(a, b, c)) & 255
            elif ftype != 0:
                raise PngError(f"bad filter type {ftype}")
        prev = line
        for x in range(0, stride, channels):
            px = line[x:x + channels]
            if ctype == 6:
                pixels.append(tuple(px))
            elif ctype == 2:
                rgb = tuple(px)
                alpha = 0 if trns and len(trns) == 6 and rgb == struct.unpack(">HHH", trns) else 255
                pixels.append(rgb + (alpha,))
            elif ctype == 3:
                idx = px[0]
                if plte is None or idx >= len(plte):
                    raise PngError("palette index out of range")
                alpha = trns[idx] if trns and idx < len(trns) else 255
                pixels.append(plte[idx] + (alpha,))
            elif ctype == 0:
                g = px[0]
                alpha = 0 if trns and len(trns) == 2 and g == struct.unpack(">H", trns)[0] else 255
                pixels.append((g, g, g, alpha))
            else:  # 4: grey + alpha
                pixels.append((px[0], px[0], px[0], px[1]))
    return width, height, pixels


def load_palette(path: str | Path) -> set[tuple[int, int, int]]:
    """Read .hex (one RRGGBB per line), .gpl (GIMP) or any text with hex codes / RGB triples."""
    colours: set[tuple[int, int, int]] = set()
    for raw in Path(path).read_text(encoding="utf-8", errors="replace").splitlines():
        line = raw.strip()
        if not line or line.startswith(("#", "GIMP", "Name:", "Columns:", ";")) and not _is_hex(line):
            continue
        token = line.split()[0].lstrip("#")
        if _is_hex(token):
            colours.add(tuple(int(token[i:i + 2], 16) for i in (0, 2, 4)))
            continue
        parts = line.split()
        if len(parts) >= 3 and all(p.isdigit() for p in parts[:3]):
            colours.add(tuple(int(p) for p in parts[:3]))
    return colours


def _is_hex(token: str) -> bool:
    token = token.lstrip("#")
    return len(token) in (6, 8) and all(c in "0123456789abcdefABCDEF" for c in token)


def upscale_factor(width: int, height: int, pixels: list) -> int:
    """Largest integer k such that the image is made of k x k uniform blocks."""
    from math import gcd
    best = 1
    g = gcd(width, height)
    for k in range(g, 1, -1):
        if g % k:
            continue
        ok = True
        for y in range(height):
            row = y * width
            src = (y // k) * k * width
            for x in range(width):
                if pixels[row + x] != pixels[src + (x // k) * k]:
                    ok = False
                    break
            if not ok:
                break
        if ok:
            best = k
            break
    return best


def audit(path: str | Path, max_colors: int | None = None, palette: str | Path | None = None) -> dict:
    width, height, pixels = read_png(path)
    opaque = {p[:3] for p in pixels if p[3] == 255}
    partial = sum(1 for p in pixels if 0 < p[3] < 255)
    result = {
        "file": str(path),
        "size": [width, height],
        "upscale_factor": upscale_factor(width, height, pixels),
        "colors": len(opaque),
        "semi_transparent_pixels": partial,
        "failures": [],
    }
    if partial:
        result["failures"].append(f"{partial} semi-transparent pixels (expect alpha 0 or 255 only)")
    if max_colors is not None and len(opaque) > max_colors:
        result["failures"].append(f"{len(opaque)} colours > limit {max_colors}")
    if palette:
        allowed = load_palette(palette)
        off = sorted(opaque - allowed)
        result["off_palette_colors"] = ["#%02x%02x%02x" % c for c in off]
        if off:
            result["failures"].append(f"{len(off)} colours not in palette {palette}")
    return result


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("png")
    ap.add_argument("--max-colors", type=int)
    ap.add_argument("--palette")
    ap.add_argument("--json", action="store_true")
    args = ap.parse_args(argv)
    try:
        res = audit(args.png, args.max_colors, args.palette)
    except (OSError, PngError, zlib.error) as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 2
    if args.json:
        print(json.dumps(res, indent=2))
    else:
        print(f"{res['file']}: {res['size'][0]}x{res['size'][1]}, {res['colors']} colours, "
              f"upscale x{res['upscale_factor']}, semi-transparent {res['semi_transparent_pixels']}")
        for c in res.get("off_palette_colors", []):
            print(f"  off-palette {c}")
        for f in res["failures"]:
            print(f"FAIL: {f}")
        if not res["failures"]:
            print("OK")
    return 1 if res["failures"] else 0


if __name__ == "__main__":
    sys.exit(main())
