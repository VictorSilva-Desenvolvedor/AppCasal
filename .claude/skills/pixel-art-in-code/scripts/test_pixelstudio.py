"""Tests for the vendored pixelstudio, lpc and the pixelpipe/study helpers.

Run from this folder:  python -m unittest test_pixelstudio -v   (needs Pillow)
"""
import json
import os
import tempfile
import unittest

from PIL import Image

import lpc
import pixelstudio as ps
from pixelstudio import Sprite, hex2rgba, mix, ramp


class ColorTests(unittest.TestCase):
    def test_hex_forms(self):
        self.assertEqual(hex2rgba("#fff"), (255, 255, 255, 255))
        self.assertEqual(hex2rgba("#11223344"), (0x11, 0x22, 0x33, 0x44))
        self.assertEqual(hex2rgba((1, 2, 3)), (1, 2, 3, 255))
        self.assertEqual(hex2rgba(None), (0, 0, 0, 0))

    def test_mix_endpoints(self):
        self.assertEqual(mix("#000000", "#ffffff", 0), "#000000")
        self.assertEqual(mix("#000000", "#ffffff", 1), "#ffffff")

    def test_ramp_dark_to_light_and_odd_middle_is_base(self):
        r = ramp("#38b764", 5)
        self.assertEqual(len(r), 5)
        lum = [sum(hex2rgba(c)[:3]) for c in r]
        self.assertEqual(lum, sorted(lum), "ramp must go dark -> light")
        self.assertEqual(r[2].lower(), "#38b764")


class DrawTests(unittest.TestCase):
    def test_px_get_and_palette_snap(self):
        s = Sprite(8, 8, palette=["#000000", "#ffffff"])
        s.px(1, 1, "#f0f0f0")  # snapped to nearest palette color
        self.assertEqual(s.get(1, 1)[:3], (255, 255, 255))

    def test_outline_outside_and_inside(self):
        s = Sprite(5, 5)
        s.px(2, 2, "#ff0000")
        s.outline("#000000", where="outside")
        self.assertEqual(s.get(2, 1)[:3], (0, 0, 0))
        self.assertIsNone(s.get(1, 1), "no diagonals by default")
        t = Sprite(5, 5)
        t.rect(1, 1, 3, 3, "#ff0000")
        t.outline("#000000", where="inside")
        self.assertEqual(t.get(2, 2)[:3], (255, 0, 0))
        self.assertEqual(t.get(1, 1)[:3], (0, 0, 0))

    def test_mirror_x_copies_left_half(self):
        s = Sprite(6, 2)
        s.px(0, 0, "#ff0000")
        s.mirror_x()
        self.assertEqual(s.get(5, 0)[:3], (255, 0, 0))

    def test_only_mask(self):
        s = Sprite(4, 1)
        s.px(0, 0, "#ff0000")
        s.line(0, 0, 3, 0, "#00ff00", only="opaque")
        self.assertEqual(s.get(0, 0)[:3], (0, 255, 0))
        self.assertIsNone(s.get(1, 0))

    def test_noise_is_deterministic(self):
        a, b = Sprite(16, 16), Sprite(16, 16)
        a.noise(0, 0, 15, 15, "#ffffff", density=0.3, seed=7)
        b.noise(0, 0, 15, 15, "#ffffff", density=0.3, seed=7)
        self.assertEqual(a.composite().tobytes(), b.composite().tobytes())


class ExportTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.d = self.tmp.name

    def tearDown(self):
        self.tmp.cleanup()

    def _anim(self):
        s = Sprite(4, 4)
        s.px(0, 0, "#ff0000")
        s.add_frame(copy=True)
        s.px(1, 1, "#00ff00")
        s.set_duration(120, frames="all")
        s.tag("idle", 1, 2)
        return s

    def test_spritesheet_json_is_aseprite_like(self):
        p = os.path.join(self.d, "sheet.png")
        self._anim().save_spritesheet(p, layout="horizontal", scale=2)
        meta = json.load(open(os.path.join(self.d, "sheet.json"), encoding="utf-8"))
        self.assertEqual(len(meta["frames"]), 2)
        self.assertEqual(meta["frames"][0]["duration"], 120)
        self.assertEqual(meta["meta"]["frameTags"][0], {"name": "idle", "from": 0, "to": 1, "direction": "forward"})
        self.assertEqual(Image.open(p).size, (16, 8))

    def test_project_roundtrip(self):
        p = os.path.join(self.d, "a.pxproj.json")
        s = self._anim()
        s.save_project(p)
        t = Sprite.load_project(p)
        self.assertEqual(t.n_frames, 2)
        self.assertEqual(t.composite(2).tobytes(), s.composite(2).tobytes())

    def test_gif_written(self):
        p = os.path.join(self.d, "a.gif")
        self._anim().save_gif(p, scale=2)
        self.assertTrue(os.path.getsize(p) > 0)


class ImportTests(unittest.TestCase):
    def _art(self):
        im = Image.new("RGBA", (8, 8), (0, 0, 0, 0))
        for x in range(8):
            for y in range(8):
                if (x + y) % 3 == 0:
                    im.putpixel((x, y), (200, 40, 40, 255))
        return im

    def test_detect_integer_scale(self):
        big = self._art().resize((48, 48), Image.NEAREST)
        self.assertEqual(ps.detect_scale(big), 6)

    def test_from_png_recovers_true_size(self):
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, "big.png")
            self._art().resize((40, 40), Image.NEAREST).save(p)
            s = Sprite.from_png(p)
            self.assertEqual((s.w, s.h), (8, 8))

    def test_strip_checker_removes_light_gray_only(self):
        im = Image.new("RGBA", (2, 1))
        im.putpixel((0, 0), (204, 204, 204, 255))
        im.putpixel((1, 0), (200, 40, 40, 255))
        out = ps.strip_checker(im)
        self.assertEqual(out.getpixel((0, 0))[3], 0)
        self.assertEqual(out.getpixel((1, 0))[3], 255)

    def test_despeckle_removes_orphans(self):
        s = Sprite(8, 8)
        s.rect(0, 0, 3, 3, "#ff0000")
        s.px(6, 6, "#00ff00")
        s.despeckle(min_cluster=2)
        self.assertIsNone(s.get(6, 6))
        self.assertEqual(s.get(1, 1)[:3], (255, 0, 0))


class LPCTests(unittest.TestCase):
    def test_layout_constants(self):
        self.assertEqual((lpc.COLS, lpc.ROWS), (13, 21))
        self.assertEqual(lpc.row_of("walk", "down"), 4 + 4 + 2)
        self.assertEqual(lpc.row_of("hurt"), 20)
        with self.assertRaises(KeyError):
            lpc.row_of("dance")

    def test_place_puts_feet_on_baseline(self):
        sheet = lpc.LPCSheet()
        art = Image.new("RGBA", (10, 20), (255, 0, 0, 255))
        sheet.place("walk", "down", 0, art)
        cell = sheet.cell("walk", "down", 0)
        x0, y0, x1, y1 = cell.getbbox()
        self.assertEqual(y1, lpc.FEET)
        self.assertEqual(x0, (lpc.CELL - 10) // 2)
        with self.assertRaises(ValueError):
            sheet.place("slash", "down", 6, art)


if __name__ == "__main__":
    unittest.main()
