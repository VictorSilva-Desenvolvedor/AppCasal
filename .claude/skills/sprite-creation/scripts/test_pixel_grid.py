import pathlib
import sys
import tempfile
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import pixel_grid as pg  # noqa: E402

GRID = """intro
```grid pebble
O = outline #2b1d2e
L = light   #f2b48a80
---
.OO.
OLLO
.OO.
```
"""


class GridTests(unittest.TestCase):
    def test_parse_and_clean(self):
        (b,) = pg.parse(GRID, "t")
        self.assertEqual(b["name"], "pebble")
        self.assertEqual(b["legend"]["L"]["hex"], "#f2b48a80")
        self.assertEqual(pg.problems(b), [])

    def test_problems_ragged_unknown_unused(self):
        (b,) = pg.parse("```grid x\nA = a #000000\nB = b #ffffff\n---\nAA\nAZA\n```\n", "t")
        msgs = " ".join(pg.problems(b))
        self.assertIn("row 1 has 3 cells", msgs)
        self.assertIn("'Z', not in the legend", msgs)
        self.assertIn("'B' is never used", msgs)

    def test_unclosed_and_bad_legend(self):
        with self.assertRaises(pg.GridError):
            pg.parse("```grid x\nA = a #000\n---\nA\n", "t")
        with self.assertRaises(pg.GridError):
            pg.parse("```grid x\nA = a #000000\n---\nA\n", "t")

    def test_bare_grid(self):
        (b,) = pg.parse("A = #ff0000\n---\nA.\n", "t")
        self.assertEqual(b["rows"], ["A."])

    def test_png_roundtrip(self):
        (b,) = pg.parse(GRID, "t")
        data = pg.png_bytes(pg.to_pixels(b))
        px = pg.read_png(data)
        self.assertEqual(len(px), 3)
        self.assertEqual(px[0][0], (0, 0, 0, 0))
        self.assertEqual(px[1][1], (0xF2, 0xB4, 0x8A, 0x80))
        back = pg.parse(pg.to_grid(px, "back"), "t")[0]
        self.assertEqual(back["rows"], [".AA.", "ABBA", ".AA."])
        self.assertEqual(back["legend"]["B"]["hex"], "#f2b48a80")

    def test_region_and_scale(self):
        (b,) = pg.parse(GRID, "t")
        big = pg.to_pixels(b, scale=3, checker=True)
        self.assertEqual((len(big[0]), len(big)), (12, 9))
        self.assertEqual(big[0][0][3], 255)  # checkerboard is opaque
        g = pg.to_grid(pg.read_png(pg.png_bytes(pg.to_pixels(b))), "r", (1, 1, 2, 1))
        self.assertIn("\nAA\n", g)

    def test_palette_lookup(self):
        self.assertEqual(pg.find_palette("gameboy")["size"], 4)
        self.assertEqual(pg.find_palette("Endesga 32")["size"], 32)
        with self.assertRaises(pg.GridError):
            pg.find_palette("no-such-palette-xyz")

    def test_cli_write_and_check(self):
        with tempfile.TemporaryDirectory() as d:
            src = pathlib.Path(d, "g.md"); src.write_text(GRID, encoding="utf-8")
            out = pathlib.Path(d, "g.png")
            self.assertEqual(pg.main(["check", str(src)]), 0)
            self.assertEqual(pg.main(["write", str(src), str(out)]), 0)
            self.assertEqual(pg.main(["render", str(src), "--out", d, "--scale", "4"]), 0)
            self.assertTrue(pathlib.Path(d, "pebble.png").exists())
            self.assertEqual(len(pg.read_png(out.read_bytes())[0]), 4)

    def test_bundled_rule_templates_are_valid(self):
        rules = pathlib.Path(__file__).resolve().parent.parent / "reference" / "rules"
        count = 0
        for f in sorted(rules.glob("*.md")):
            text = f.read_text(encoding="utf-8")
            if "```grid" not in text:
                continue
            for b in pg.parse(text, f.name):
                count += 1
                self.assertEqual(pg.problems(b), [], f"{f.name} {b['name']}")
        self.assertGreater(count, 100)


if __name__ == "__main__":
    unittest.main()
