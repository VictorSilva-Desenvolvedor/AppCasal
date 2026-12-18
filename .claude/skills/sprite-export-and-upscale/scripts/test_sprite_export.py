"""Tests for sprite_export.py. Run: python -m unittest discover -s scripts"""
import json
import os
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image  # noqa: E402

import sprite_export as se  # noqa: E402

R, G, K, T = (255, 0, 0, 255), (0, 255, 0, 255), (0, 0, 0, 255), (0, 0, 0, 0)


def img(rows):
    h, w = len(rows), len(rows[0])
    im = Image.new("RGBA", (w, h))
    im.putdata([p for row in rows for p in row])
    return im


class Scale(unittest.TestCase):
    def test_nearest_exact_blocks(self):
        out = se.scale_nearest(img([[R, G]]), 3)
        self.assertEqual(out.size, (6, 3))
        self.assertEqual(out.getpixel((2, 2)), R)
        self.assertEqual(out.getpixel((3, 0)), G)

    def test_scale2x_flat_is_nearest(self):
        a = img([[R, R], [R, R]])
        self.assertEqual(list(se.pixels(se.scale2x(a))), [R] * 16)

    def test_scale2x_diagonal_gets_subpixel(self):
        # K on the top-left/bottom-right diagonal of a 3x3 R field around centre
        a = img([[R, K, R], [K, R, R], [R, R, R]])
        out = se.scale2x(a)
        self.assertEqual(out.size, (6, 6))
        # centre pixel (1,1): B=K (above), D=K (left) equal, B!=H, D!=F -> top-left sub-pixel takes K
        self.assertEqual(out.getpixel((2, 2)), K)
        self.assertEqual(out.getpixel((3, 3)), R)

    def test_no_new_colours(self):
        a = img([[R, K, G], [K, G, R], [G, R, K]])
        for fn in (se.scale2x, se.scale3x):
            self.assertLessEqual({p for p in se.pixels(fn(a))}, {R, G, K})

    def test_scale3x_size_and_centre(self):
        a = img([[R, K, R], [K, G, R], [R, R, R]])
        out = se.scale3x(a)
        self.assertEqual(out.size, (9, 9))
        self.assertEqual(out.getpixel((4, 4)), G)  # centre always E
        self.assertEqual(out.getpixel((3, 3)), K)  # E0 = D when D == B

    def test_transparent_variants_compare_equal(self):
        a = img([[(1, 2, 3, 0), (9, 9, 9, 0)], [(0, 0, 0, 0), (5, 5, 5, 0)]])
        self.assertEqual(set(se.pixels(se.scale2x(a))), {T})

    def test_scale4x_and_extra_factor(self):
        a = img([[R, G]])
        self.assertEqual(se.upscale(a, "scale4x").size, (8, 4))
        self.assertEqual(se.upscale(a, "scale2x", 2).size, (8, 4))

    def test_palette_mode_input(self):
        p = img([[R, G]]).convert("P")
        self.assertEqual(se.upscale(p, "scale2x").mode, "RGBA")


class Sheet(unittest.TestCase):
    def test_layouts(self):
        sizes = [(8, 8)] * 5
        self.assertEqual(se.layout_positions(sizes, "horizontal", 1)[1], (44, 8))
        self.assertEqual(se.layout_positions(sizes, "vertical", 0)[1], (8, 40))
        pos, size = se.layout_positions(sizes, "grid", 2)
        self.assertEqual(size, (8 * 3 + 4, 8 * 2 + 2))
        self.assertEqual(pos[3], (0, 10))

    def test_packed_no_overlap(self):
        sizes = [(5, 9), (8, 3), (4, 4), (7, 7), (2, 6)]
        pos, (W, H) = se.layout_positions(sizes, "packed", 1)
        rects = [(x, y, x + w, y + h) for (x, y), (w, h) in zip(pos, sizes)]
        for i, a in enumerate(rects):
            self.assertLessEqual(a[2], W); self.assertLessEqual(a[3], H)
            for b in rects[i + 1:]:
                self.assertFalse(a[0] < b[2] and b[0] < a[2] and a[1] < b[3] and b[1] < a[3])

    def test_trim_and_json(self):
        f = Image.new("RGBA", (8, 8), T)
        f.putpixel((3, 4), R); f.putpixel((5, 6), R)
        sheet, meta = se.build_sheet([f, f], ["a", "b"], [None, 50], "horizontal", 0, trim=True,
                                     tags=se.parse_tags(["idle:0-1:pingpong"]), image_name="s.png")
        fr = meta["frames"][1]
        self.assertEqual(fr["frame"], {"x": 3, "y": 0, "w": 3, "h": 3})
        self.assertEqual(fr["spriteSourceSize"]["x"], 3)
        self.assertEqual(fr["sourceSize"], {"w": 8, "h": 8})
        self.assertTrue(fr["trimmed"]); self.assertEqual(fr["duration"], 50)
        self.assertEqual(meta["meta"]["frameTags"][0]["direction"], "pingpong")

    def test_unity_bottom_left_rect(self):
        f = Image.new("RGBA", (4, 4), R)
        _, meta = se.build_sheet([f, f], ["a", "b"], [None, None], "vertical", json_format="unity")
        self.assertEqual(meta["sprites"][0]["rectBottomLeft"]["y"], 4)
        self.assertEqual(meta["sprites"][1]["rectBottomLeft"]["y"], 0)

    def test_formats_serialise(self):
        f = Image.new("RGBA", (4, 4), R)
        for fmt in ["aseprite-array", "aseprite-hash", "texturepacker", "unity", "godot", "generic"]:
            _, meta = se.build_sheet([f], ["a"], [None], json_format=fmt, factor=2)
            json.dumps(meta)
        self.assertIsNone(se.build_sheet([f], ["a"], [None], json_format="none")[1])

    def test_bad_tag(self):
        with self.assertRaises(SystemExit):
            se.parse_tags(["run"])


class Gif(unittest.TestCase):
    def test_roundtrip_exact_colours_and_timing(self):
        a = img([[R, T], [G, K]]); b = img([[K, G], [T, R]])
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "x.gif"
            ncol, partial, cs = se.write_gif([a, b], p, [100, 15], loop=0)
            self.assertEqual((ncol, partial, cs), (3, False, [10, 2]))
            with Image.open(p) as g:
                self.assertEqual(g.n_frames, 2)
                g.seek(0)
                f0 = g.convert("RGBA")
                self.assertEqual(f0.getpixel((0, 0)), R)
                self.assertEqual(f0.getpixel((1, 0))[3], 0)

    def test_too_many_colours(self):
        big = Image.new("RGBA", (16, 17))
        big.putdata([(i, i // 2, 7, 255) for i in range(272)])
        with self.assertRaises(ValueError):
            se.gif_palette_frames([big])

    def test_partial_alpha_flagged(self):
        _, _, partial = se.gif_palette_frames([img([[(9, 9, 9, 128)]])])
        self.assertTrue(partial)


class Cli(unittest.TestCase):
    def test_end_to_end(self):
        with tempfile.TemporaryDirectory() as d:
            d = Path(d)
            (d / "fr").mkdir()
            for i in (10, 2, 1):
                img([[R, G], [G, R]]).save(d / "fr" / f"f{i}.png")
            self.assertEqual(se.main(["scale", str(d / "fr"), str(d / "up"), "--method", "scale3x"]), 0)
            with Image.open(d / "up" / "f1.png") as up:
                self.assertEqual(up.size, (6, 6))
            self.assertEqual(se.main(["sheet", str(d / "fr"), str(d / "s.png"), "--json", "generic"]), 0)
            meta = json.loads((d / "s.json").read_text(encoding="utf-8"))
            self.assertEqual(meta["meta"]["frameCount"], 3)
            self.assertEqual(se.main(["gif", str(d / "fr"), str(d / "a.gif"), "--fps", "8"]), 0)
            self.assertEqual(se.main(["compare", str(d / "fr" / "f1.png"), str(d / "c.html")]), 0)
            self.assertIn("Scale3x", (d / "c.html").read_text(encoding="utf-8"))

    def test_natural_sort(self):
        names = [p.name for p in sorted([Path("f10.png"), Path("f2.png"), Path("f1.png")], key=se._natural_key)]
        self.assertEqual(names, ["f1.png", "f2.png", "f10.png"])


if __name__ == "__main__":
    unittest.main()
