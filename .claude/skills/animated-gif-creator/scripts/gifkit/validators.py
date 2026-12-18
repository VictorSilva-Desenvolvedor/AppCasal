# Adapted from anthropics/skills@ca45fc4 skills/slack-gif-creator/core/validators.py (Apache-2.0).
# Changes: see ORIGEM.md (paridade, linha "validators.py").
#!/usr/bin/env python3
"""
Validators - Check if GIFs meet Slack's requirements.

These validators help ensure your GIFs meet Slack's size and dimension constraints.
"""

from pathlib import Path


def validate_gif(
    gif_path: str | Path, is_emoji: bool = True, verbose: bool = True
) -> tuple[bool, dict]:
    """
    Validate GIF for Slack (dimensions, size, frame count).

    Args:
        gif_path: Path to GIF file
        is_emoji: True for emoji (128x128 recommended), False for message GIF
        verbose: Print validation details

    Returns:
        Tuple of (passes: bool, results: dict with all details)
    """
    from PIL import Image

    gif_path = Path(gif_path)

    if not gif_path.exists():
        return False, {"error": f"File not found: {gif_path}"}

    # Get file size
    size_bytes = gif_path.stat().st_size
    size_kb = size_bytes / 1024
    size_mb = size_kb / 1024

    # Get dimensions and frame info
    try:
        with Image.open(gif_path) as img:
            width, height = img.size

            # Count frames
            frame_count = 0
            try:
                while True:
                    img.seek(frame_count)
                    frame_count += 1
            except EOFError:
                pass

            # Get duration
            try:
                duration_ms = img.info.get("duration", 100)
                total_duration = (duration_ms * frame_count) / 1000
                fps = frame_count / total_duration if total_duration > 0 else 0
            except (TypeError, ZeroDivisionError):  # malformed duration metadata
                total_duration = None
                fps = None

    except Exception as e:
        return False, {"error": f"Failed to read GIF: {e}"}

    # Validate dimensions
    if is_emoji:
        optimal = width == height == 128
        acceptable = width == height and 64 <= width <= 128
        dim_pass = acceptable
    else:
        aspect_ratio = (
            max(width, height) / min(width, height)
            if min(width, height) > 0
            else float("inf")
        )
        dim_pass = aspect_ratio <= 2.0 and 320 <= min(width, height) <= 640

    results = {
        "file": str(gif_path),
        "passes": dim_pass,
        "width": width,
        "height": height,
        "size_kb": size_kb,
        "size_mb": size_mb,
        "frame_count": frame_count,
        "duration_seconds": total_duration,
        "fps": fps,
        "is_emoji": is_emoji,
        "optimal": optimal if is_emoji else None,
    }

    # Print if verbose
    if verbose:
        print(f"\nValidating {gif_path.name}:")
        print(
            f"  Dimensions: {width}x{height}"
            + (
                f" ({'optimal' if optimal else 'acceptable'})"
                if is_emoji and acceptable
                else ""
            )
        )
        print(
            f"  Size: {size_kb:.1f} KB"
            + (f" ({size_mb:.2f} MB)" if size_mb >= 1.0 else "")
        )
        print(
            f"  Frames: {frame_count}"
            + (f" @ {fps:.1f} fps ({total_duration:.1f}s)" if fps else "")
        )

        if not dim_pass:
            print(
                f"  Note: {'Emoji should be 128x128' if is_emoji else 'Unusual dimensions for Slack'}"
            )

        if size_mb > 5.0:
            print(f"  Note: Large file size - consider fewer frames/colors")

    return dim_pass, results


def is_slack_ready(
    gif_path: str | Path, is_emoji: bool = True, verbose: bool = True
) -> bool:
    """
    Quick check if GIF is ready for Slack.

    Args:
        gif_path: Path to GIF file
        is_emoji: True for emoji GIF, False for message GIF
        verbose: Print feedback

    Returns:
        True if dimensions are acceptable
    """
    passes, _ = validate_gif(gif_path, is_emoji, verbose)
    return passes


# --------------------------------------------------------------------------- presets
# Destination presets. "slack-*" come from the original skill; the others are
# common limits at the time of writing -- confirm the destination's current docs.
PRESETS = {
    "slack-emoji": {"square": True, "min": 64, "max": 128, "max_kb": None},
    "slack-message": {"square": False, "min": 320, "max": 640, "max_kb": None},
    "discord-emoji": {"square": True, "min": 32, "max": 128, "max_kb": 256},
    "web": {"square": False, "min": 1, "max": 4096, "max_kb": 5 * 1024},
}


def validate_for(gif_path: str | Path, preset: str, verbose: bool = True) -> tuple[bool, dict]:
    """Validate a GIF against a destination preset from PRESETS."""
    if preset not in PRESETS:
        raise ValueError(f"unknown preset {preset!r}; use one of {sorted(PRESETS)}")
    rule = PRESETS[preset]
    ok, info = validate_gif(gif_path, is_emoji=rule["square"], verbose=False)
    if "error" in info:
        return False, info
    w, h = info["width"], info["height"]
    problems = []
    if rule["square"] and w != h:
        problems.append(f"must be square, got {w}x{h}")
    if min(w, h) < rule["min"] or max(w, h) > rule["max"]:
        problems.append(f"side must be within {rule['min']}-{rule['max']} px, got {w}x{h}")
    if rule["max_kb"] is not None and info["size_kb"] > rule["max_kb"]:
        problems.append(f"file is {info['size_kb']:.0f} KB, limit {rule['max_kb']} KB")
    if not rule["square"] and max(w, h) / max(1, min(w, h)) > 2.0:
        problems.append("aspect ratio above 2:1")
    info["preset"] = preset
    info["problems"] = problems
    info["passes"] = not problems
    if verbose:
        print(f"{Path(gif_path).name} [{preset}]: " + ("OK" if not problems else "; ".join(problems)))
    return not problems, info


if __name__ == "__main__":
    import argparse
    import sys

    parser = argparse.ArgumentParser(description="Validate an animated GIF for a destination.")
    parser.add_argument("gif")
    parser.add_argument("--preset", default="slack-emoji", choices=sorted(PRESETS))
    args = parser.parse_args()
    passed, _ = validate_for(args.gif, args.preset)
    sys.exit(0 if passed else 1)
