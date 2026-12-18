"""Smoke tests for our copy of the generators. Run: python -m unittest discover -s scripts"""
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from PIL import Image, ImageDraw

from lib.validators import calculate_contrast_ratio, hex_to_rgb

HERE = Path(__file__).resolve().parent


def run(*args):
    return subprocess.run([sys.executable, *args], capture_output=True, text=True, encoding="utf-8",
                          env={**__import__("os").environ, "PYTHONIOENCODING": "cp1252"})  # simulate a cp1252 console


class TestWebAssets(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        logo = Image.new("RGBA", (600, 600), (0, 0, 0, 0))
        ImageDraw.Draw(logo).ellipse([50, 50, 550, 550], fill=(30, 120, 200, 255))
        self.logo = self.tmp / "logo.png"
        logo.save(self.logo)

    def test_favicons_all_sizes(self):
        r = run(str(HERE / "generate_favicons.py"), str(self.logo), str(self.tmp / "o"), "all", "--validate")
        self.assertEqual(r.returncode, 0, r.stderr)
        for name, size in [("favicon-16x16.png", 16), ("favicon-32x32.png", 32), ("favicon-96x96.png", 96),
                           ("apple-touch-icon.png", 180), ("android-chrome-192x192.png", 192),
                           ("android-chrome-512x512.png", 512)]:
            with Image.open(self.tmp / "o" / name) as im:
                self.assertEqual(im.size, (size, size), name)
        self.assertTrue((self.tmp / "o" / "favicon.ico").exists())

    def test_og_from_text(self):
        r = run(str(HERE / "generate_og_images.py"), str(self.tmp / "o"), "--text", "Ship faster", "--validate")
        self.assertEqual(r.returncode, 0, r.stderr)
        with Image.open(self.tmp / "o" / "og-image.png") as im:
            self.assertEqual(im.size, (1200, 630))
        with Image.open(self.tmp / "o" / "twitter-image.png") as im:
            self.assertEqual(im.size, (1200, 675))

    def test_contrast(self):
        self.assertAlmostEqual(calculate_contrast_ratio((0, 0, 0), (255, 255, 255)), 21.0, places=1)
        self.assertEqual(hex_to_rgb("#4F46E5"), (79, 70, 229))


    def test_text_font_is_scalable(self):
        # the OG text must use a TrueType font at the requested size on every OS,
        # not Pillow's fixed-size bitmap fallback
        from PIL import ImageFont
        from generate_og_images import BOLD_FONTS, _load_font
        font = _load_font(BOLD_FONTS, 120)
        self.assertGreater(font.getbbox("Hg")[3] - font.getbbox("Hg")[1], 60)

if __name__ == "__main__":
    unittest.main()
