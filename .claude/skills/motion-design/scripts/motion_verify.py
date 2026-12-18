#!/usr/bin/env python
"""Deliver-and-verify toolkit for motion work (Windows, macOS, Linux; stdlib only).

Subcommands:
  seek-shot <file.html> [t ...] [--out-dir D] [--width W --height H] [--wait MS]
      Open file.html?t=<t> for each time (default 0 1.5 3) with Playwright's CLI and
      screenshot the frozen frame -> frame-<t>.png. The page must implement the ?t= seek
      harness (see reference/verify-loop.md).
  contact-sheet <out.png> <frame.png> [frame.png ...]
      Tile frames side by side (same height) with ffmpeg hstack.
  probe <file.mp4> [WxH] [fps]
      Print resolution, codec, fps and duration with ffprobe; assert WxH and fps (+-0.5)
      when given. Exit 1 on mismatch; warn when the codec is not h264.
  gif <file.html> <out.gif> [--fps 12] [--duration 8] [--width 720] [--vw 1280 --vh 720]
      Seek-shot every frame at --fps for --duration seconds, then build a palette GIF.

Needs: npx + Playwright Chromium (`npx playwright install chromium`) for seek-shot/gif,
ffmpeg/ffprobe on PATH for contact-sheet/probe/gif. Exit codes: 0 ok, 1 check failed,
2 usage error or missing tool.
"""
from __future__ import annotations

import argparse
import shutil
import subprocess
import sys
import tempfile
from fractions import Fraction
from pathlib import Path


class ToolMissing(Exception):
    pass


def need(tool: str) -> str:
    path = shutil.which(tool)
    if not path:
        hints = {
            "npx": "install Node.js (https://nodejs.org), then `npx playwright install chromium`",
            "ffmpeg": "winget install Gyan.FFmpeg | brew install ffmpeg | sudo apt install ffmpeg",
            "ffprobe": "ships with ffmpeg: winget install Gyan.FFmpeg | brew install ffmpeg | sudo apt install ffmpeg",
        }
        raise ToolMissing(f"{tool} not found on PATH. Fix: {hints.get(tool, 'install it')}")
    return path


def fmt_time(t: float) -> str:
    """0 -> '0', 1.5 -> '1.5', 2.0 -> '2' (stable file names)."""
    return f"{t:g}"


def seek_url(html: Path, t: float) -> str:
    return f"{html.resolve().as_uri()}?t={fmt_time(t)}"


def screenshot_cmd(npx: str, url: str, out: Path, width: int, height: int, wait_ms: int) -> list[str]:
    return [npx, "-y", "playwright", "screenshot", f"--viewport-size={width},{height}",
            f"--wait-for-timeout={wait_ms}", url, str(out)]


def hstack_cmd(ffmpeg: str, out: Path, frames: list[Path]) -> list[str]:
    cmd = [ffmpeg, "-y", "-loglevel", "error"]
    for f in frames:
        cmd += ["-i", str(f)]
    return cmd + ["-filter_complex", f"hstack=inputs={len(frames)}", str(out)]


def gif_cmd(ffmpeg: str, pattern: Path, fps: float, width: int, out: Path) -> list[str]:
    vf = (f"scale={width}:-1:flags=lanczos,split[s0][s1];"
          "[s0]palettegen=stats_mode=full[p];[s1][p]paletteuse=dither=sierra2_4a")
    return [ffmpeg, "-y", "-loglevel", "error", "-framerate", fmt_time(fps), "-i", str(pattern),
            "-vf", vf, "-loop", "0", str(out)]


def parse_rate(rate: str) -> float:
    """'30000/1001' -> 29.97; '30' -> 30.0; '0/0' -> 0.0."""
    rate = rate.strip()
    if "/" in rate:
        num, den = rate.split("/", 1)
        return float(Fraction(int(num), int(den))) if int(den) else 0.0
    return float(rate)


def parse_res(spec: str) -> tuple[int, int]:
    w, sep, h = spec.lower().partition("x")
    if not sep or not w.isdigit() or not h.isdigit():
        raise ValueError(f"resolution must look like 1080x1920, got {spec!r}")
    return int(w), int(h)


def check_spec(info: dict, exp_res: str | None, exp_fps: float | None) -> list[str]:
    problems = []
    if exp_res is not None:
        w, h = parse_res(exp_res)
        if (info["width"], info["height"]) != (w, h):
            problems.append(f"resolution {info['width']}x{info['height']} != {w}x{h}")
    if exp_fps is not None and abs(info["fps"] - exp_fps) >= 0.5:
        problems.append(f"fps {info['fps']:.4g} != {exp_fps:g}")
    return problems


def parse_probe(text: str) -> dict:
    """Parse `ffprobe -of default=noprint_wrappers=1` key=value output (order-independent)."""
    kv = {}
    for line in text.splitlines():
        k, sep, v = line.strip().partition("=")
        if sep and k not in kv:
            kv[k] = v
    if "width" not in kv or "height" not in kv:
        raise ValueError("no video stream")
    dur = kv.get("duration", "")
    return {"codec": kv.get("codec_name", "?"), "width": int(kv["width"]), "height": int(kv["height"]),
            "fps": parse_rate(kv.get("r_frame_rate", "0/0")),
            "duration": float(dur) if dur and dur != "N/A" else 0.0}


def probe(ffprobe: str, mp4: Path) -> dict:
    r = subprocess.run([ffprobe, "-v", "error", "-select_streams", "v:0",
                        "-show_entries", "stream=width,height,codec_name,r_frame_rate:format=duration",
                        "-of", "default=noprint_wrappers=1", str(mp4)],
                       capture_output=True, text=True, check=True)
    try:
        return parse_probe(r.stdout)
    except ValueError as e:
        raise ValueError(f"{mp4}: {e}") from e


def run(cmd: list[str]) -> None:
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL)


def cmd_seek_shot(a) -> int:
    html = Path(a.html)
    if not html.is_file():
        print(f"motion_verify: no such file: {html}", file=sys.stderr)
        return 2
    npx = need("npx")
    out_dir = Path(a.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    for t in a.times or [0.0, 1.5, 3.0]:
        out = out_dir / f"frame-{fmt_time(t)}.png"
        run(screenshot_cmd(npx, seek_url(html, t), out, a.width, a.height, a.wait))
        print(f"  ok t={fmt_time(t)}s -> {out}")
    print("  -> tile them: motion_verify.py contact-sheet sheet.png frame-*.png")
    return 0


def cmd_contact_sheet(a) -> int:
    frames = [Path(f) for f in a.frames]
    missing = [str(f) for f in frames if not f.is_file()]
    if missing:
        print(f"motion_verify: missing frame(s): {', '.join(missing)}", file=sys.stderr)
        return 2
    out = Path(a.out)
    if len(frames) == 1:
        shutil.copyfile(frames[0], out)
    else:
        run(hstack_cmd(need("ffmpeg"), out, frames))
    print(f"  ok contact sheet ({len(frames)} frame(s)) -> {out}")
    return 0


def cmd_probe(a) -> int:
    mp4 = Path(a.mp4)
    if not mp4.is_file():
        print(f"motion_verify: no such file: {mp4}", file=sys.stderr)
        return 2
    try:
        if a.res:
            parse_res(a.res)
    except ValueError as e:
        print(f"motion_verify: {e}", file=sys.stderr)
        return 2
    info = probe(need("ffprobe"), mp4)
    print(f"  {mp4.name}: {info['width']}x{info['height']}  {info['codec']}  {info['fps']:.4g} fps  {info['duration']:.2f}s")
    problems = check_spec(info, a.res, a.fps)
    if info["codec"] != "h264":
        print(f"  warn: codec {info['codec']} (not h264; confirm player/platform compatibility)")
    for p in problems:
        print(f"  FAIL {p}")
    if problems:
        return 1
    print("  ok spec")
    return 0


def cmd_gif(a) -> int:
    html = Path(a.html)
    if not html.is_file():
        print(f"motion_verify: no such file: {html}", file=sys.stderr)
        return 2
    if a.fps <= 0 or a.duration <= 0:
        print("motion_verify: --fps and --duration must be positive", file=sys.stderr)
        return 2
    npx, ffmpeg = need("npx"), need("ffmpeg")
    frames = max(1, round(a.duration * a.fps))
    with tempfile.TemporaryDirectory(prefix="motion-gif-") as tmp:
        for i in range(frames):
            out = Path(tmp) / f"f{i:04d}.png"
            run(screenshot_cmd(npx, seek_url(html, i / a.fps), out, a.vw, a.vh, a.wait))
        run(gif_cmd(ffmpeg, Path(tmp) / "f%04d.png", a.fps, a.width, Path(a.out)))
    print(f"  ok {frames} frames @ {fmt_time(a.fps)} fps -> {a.out}")
    return 0


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(prog="motion_verify.py", description=__doc__,
                                formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("seek-shot")
    s.add_argument("html")
    s.add_argument("times", nargs="*", type=float)
    s.add_argument("--out-dir", default=".")
    s.add_argument("--width", type=int, default=1280)
    s.add_argument("--height", type=int, default=720)
    s.add_argument("--wait", type=int, default=600, help="ms to wait after load (default 600)")
    s.set_defaults(fn=cmd_seek_shot)
    c = sub.add_parser("contact-sheet")
    c.add_argument("out")
    c.add_argument("frames", nargs="+")
    c.set_defaults(fn=cmd_contact_sheet)
    q = sub.add_parser("probe")
    q.add_argument("mp4")
    q.add_argument("res", nargs="?")
    q.add_argument("fps", nargs="?", type=float)
    q.set_defaults(fn=cmd_probe)
    g = sub.add_parser("gif")
    g.add_argument("html")
    g.add_argument("out")
    g.add_argument("--fps", type=float, default=12)
    g.add_argument("--duration", type=float, default=8, help="seconds to capture (default 8)")
    g.add_argument("--width", type=int, default=720, help="GIF width (default 720)")
    g.add_argument("--vw", type=int, default=1280)
    g.add_argument("--vh", type=int, default=720)
    g.add_argument("--wait", type=int, default=300)
    g.set_defaults(fn=cmd_gif)
    return p


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    try:
        return args.fn(args)
    except ToolMissing as e:
        print(f"motion_verify: {e}", file=sys.stderr)
        return 2
    except subprocess.CalledProcessError as e:
        print(f"motion_verify: command failed ({e.returncode}): {' '.join(map(str, e.cmd))}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())
