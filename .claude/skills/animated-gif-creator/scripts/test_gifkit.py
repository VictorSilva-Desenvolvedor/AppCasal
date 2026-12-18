"""Tests for gifkit. Run: python -m unittest discover -s scripts"""
import tempfile
import unittest
from pathlib import Path

from PIL import Image, ImageDraw

from gifkit.easing import interpolate
from gifkit.gif_builder import GIFBuilder
from gifkit.validators import validate_for, validate_gif


def frames(n, size=128, moving=True):
    out = []
    for i in range(n):
        im = Image.new("RGB", (size, size), (240, 248, 255))
        d = ImageDraw.Draw(im)
        x = 10 + (i * 5 if moving else 0)
        d.ellipse([x, 40, x + 40, 80], fill=(220, 40, 60), outline=(20, 20, 20), width=3)
        out.append(im)
    return out


class TestGifkit(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())

    def test_emoji_gif_is_square_128_and_loops(self):
        b = GIFBuilder(128, 128, fps=10)
        b.add_frames(frames(12))
        info = b.save(self.tmp / "e.gif", num_colors=48, optimize_for_emoji=True)
        self.assertEqual(info["dimensions"], "128x128")
        with Image.open(self.tmp / "e.gif") as im:
            self.assertEqual(im.n_frames, 12)
            self.assertEqual(im.info.get("loop"), 0)
            self.assertEqual(im.info.get("duration"), 100)
        self.assertTrue(validate_for(self.tmp / "e.gif", "slack-emoji", verbose=False)[0])

    def test_emoji_mode_downsizes_and_caps_frames(self):
        b = GIFBuilder(480, 480, fps=20)
        b.add_frames(frames(40, size=480))
        info = b.save(self.tmp / "big.gif", optimize_for_emoji=True)
        self.assertEqual(info["dimensions"], "128x128")
        self.assertLessEqual(info["frame_count"], 14)
        self.assertLessEqual(info["colors"], 48)
        self.assertAlmostEqual(info["duration_seconds"], 2.0, delta=0.15)  # 40 frames @ 20 fps

    def test_dedup_removes_identical_frames_only(self):
        b = GIFBuilder(128, 128)
        b.add_frames(frames(5, moving=False) + frames(3))
        removed = b.deduplicate_frames()
        self.assertEqual(removed, 5)  # 4 static repeats + first moving frame equals static one

    def test_wrong_size_fails_message_preset(self):
        b = GIFBuilder(128, 128)
        b.add_frames(frames(3))
        b.save(self.tmp / "m.gif")
        ok, info = validate_for(self.tmp / "m.gif", "slack-message", verbose=False)
        self.assertFalse(ok)
        self.assertTrue(info["problems"])

    def test_missing_file(self):
        ok, info = validate_gif(self.tmp / "nada.gif", verbose=False)
        self.assertFalse(ok)
        self.assertIn("error", info)

    def test_easing_endpoints(self):
        for name in ("linear", "ease_in", "ease_out", "ease_in_out", "bounce_out", "elastic_out", "back_out"):
            self.assertAlmostEqual(interpolate(0, 100, 0.0, name), 0, places=5, msg=name)
            self.assertAlmostEqual(interpolate(0, 100, 1.0, name), 100, places=5, msg=name)


if __name__ == "__main__":
    unittest.main()
