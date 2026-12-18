import pathlib
import sys
import tempfile
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from PIL import Image  # noqa: E402

import sprite_verify as sv  # noqa: E402

RED, DARK, BLUE = (200, 40, 40, 255), (30, 20, 40, 255), (40, 40, 200, 255)


def blob(x0=4, y0=4, size=8, w=16, h=16, col=RED):
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    for y in range(y0, y0 + size):
        for x in range(x0, x0 + size):
            im.putpixel((x, y), col)
    return im


class Diff(unittest.TestCase):
    def test_identical_is_loud(self):
        r = sv.diff(blob(), blob(), "identical")
        self.assertEqual(r["changed_pixels"], 0)
        self.assertIn("NOTHING CHANGED", r["warning"])
        self.assertTrue(r["verdict"]["passed"])

    def test_buckets(self):
        a, b = blob(), blob()
        b.putpixel((0, 0), RED)                 # added
        b.putpixel((4, 4), (0, 0, 0, 0))        # removed
        b.putpixel((6, 6), BLUE)                # interior
        b.putpixel((7, 7), (200, 40, 40, 128))  # coverage only
        r = sv.diff(a, b, "interior")
        self.assertEqual((r["silhouette_added"], r["silhouette_removed"],
                          r["interior_changed"], r["coverage_changed"]), (1, 1, 1, 1))
        self.assertEqual(r["verdict"]["actual"], "mixed")
        self.assertFalse(r["verdict"]["passed"])

    def test_size_mismatch_refused(self):
        with self.assertRaises(ValueError):
            sv.diff(blob(), blob(w=17))


class Assess(unittest.TestCase):
    def test_conformance_and_findings(self):
        im = blob()
        im.putpixel((5, 5), DARK)
        im.putpixel((6, 5), (10, 200, 10, 255))
        r = sv.assess(im, ["#c82828", "#1e1428"])
        self.assertEqual(r["drawn_pixels"], 64)
        self.assertAlmostEqual(r["palette_conformance"], 63 / 64, places=3)
        self.assertEqual(r["off_ramp_colours"], ["#0ac80a"])
        self.assertEqual(r["isolated_pixels"], 2)

    def test_edge_contact_and_centre(self):
        im = blob(0, 0)
        im.putpixel((1, 1), DARK)
        im.putpixel((2, 2), BLUE)
        r = sv.assess(im)
        self.assertGreater(r["edge_contact"], 0)
        self.assertLess(r["centre_offset"][0], 0)
        self.assertGreater(r["top_tone"]["share"], 0.5)

    def test_tile_seam(self):
        im = Image.new("RGBA", (8, 8), RED)
        for y in range(8):
            im.putpixel((7, y), BLUE)
        r = sv.assess(im, tile=True)
        self.assertGreater(r["tile_seam_ratio"]["x"], 2)
        self.assertEqual(r["tile_seam_ratio"]["y"], 0.0)

    def test_empty(self):
        r = sv.assess(Image.new("RGBA", (4, 4)))
        self.assertIn("canvas is empty", r["findings"])


class Loop(unittest.TestCase):
    def test_wrap_duplicate_is_error_for_loop_only(self):
        fr = [blob(4), blob(5), blob(6), blob(4)]
        self.assertFalse(sv.loop(fr)["validation"]["passed"])
        self.assertTrue(sv.loop(fr, loops=False)["validation"]["passed"])

    def test_adjacent_duplicate_and_uniform_timing_warn(self):
        fr = [blob(4), blob(4), blob(5), blob(6)]
        r = sv.loop(fr, [100, 100, 100, 100])
        self.assertTrue(r["validation"]["passed"])
        w = " ".join(r["validation"]["warnings"])
        self.assertIn("identical", w)
        self.assertIn("uniform durations", w)

    def test_empty_frame_and_contact_drift(self):
        fr = [blob(4, 4), blob(4, 3), Image.new("RGBA", (16, 16))]
        r = sv.loop(fr)
        self.assertFalse(r["validation"]["passed"])
        self.assertIn("contact row", " ".join(r["validation"]["warnings"]))

    def test_fast_step_warns(self):
        fr = [blob(0, 0, 8), blob(8, 8, 8)]
        self.assertIn("change more than", " ".join(sv.loop(fr)["validation"]["warnings"]))

    def test_sheet_split_and_cli(self):
        sheet = Image.new("RGBA", (48, 16))
        for i, x in enumerate((4, 5, 6)):
            sheet.paste(blob(x), (i * 16, 0))
        with tempfile.TemporaryDirectory() as d:
            p = pathlib.Path(d) / "s.png"
            sheet.save(p)
            self.assertEqual(sv.main(["loop", "--sheet", str(p), "--frame", "16x16"]), 0)
            self.assertEqual(sv.main(["loop", "--sheet", str(p)]), 2)
            q = pathlib.Path(d) / "b.png"
            blob().save(q)
            self.assertEqual(sv.main(["diff", str(q), str(q), "--expect", "interior"]), 1)
            self.assertEqual(sv.main(["assess", str(q), "--ramp", "#c82828"]), 0)
        self.assertEqual(len(sv.split_sheet(sheet, 16, 16, 2)), 2)


def figure(legs_apart=True, lean=0):
    """16x16 figure: head, torso, two legs (or a welded slab)."""
    im = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    for y in range(2, 14):
        for x in range(5, 11):
            im.putpixel((x + (lean if y < 9 else 0), y), RED if y > 4 else DARK)
    for y in range(9, 14):
        if legs_apart:
            im.putpixel((7, y), (0, 0, 0, 0)); im.putpixel((8, y), (0, 0, 0, 0))
    im.putpixel((6, 6), BLUE)
    return im


class Malloy(unittest.TestCase):
    def test_row_structure_fused_vs_legs(self):
        slab = Image.new("RGBA", (16, 16))
        for y in range(2, 14):
            for x in range(3, 13):
                slab.putpixel((x, y), RED if y > 6 else DARK)
        for y in range(6, 8):  # a waist so the shape counts as articulated
            for x in (3, 4, 11, 12):
                slab.putpixel((x, y), (0, 0, 0, 0))
        slab.putpixel((6, 9), BLUE)
        r = sv.assess(slab)
        self.assertGreaterEqual(r["row_structure"]["waists"], 1)
        self.assertIn("fused", " ".join(r["findings"]))
        legs = sv.assess(figure())["row_structure"]
        self.assertEqual(legs["rows_with_air"], 5)
        self.assertEqual(legs["gutters"], 0)

    def test_gutters_count_sheet_panels(self):
        sheet = Image.new("RGBA", (40, 16))
        for i in range(3):
            sheet.paste(blob(2, 2, 8, 12, 12), (i * 13, 0))
        sheet.putpixel((4, 4), DARK)
        sheet.putpixel((5, 5), BLUE)
        self.assertEqual(sv.assess(sheet)["row_structure"]["gutters"], 2)

    def test_ramp_chroma(self):
        grey = sv.ramp_chroma(["#202040", "#606060", "#808080", "#c0c040"])
        self.assertEqual(grey["grey_steps"], 2)
        good = sv.ramp_chroma(["#301830", "#802838", "#c84838", "#f0c080"])
        self.assertEqual(good["grey_steps"], 0)
        self.assertGreater(good["sat_floor"], 0.15)
        r = sv.assess(blob(), ["#c82828", "#808080", "#7f7f7f", "#ffffff"])
        self.assertIn("grey step", " ".join(r["findings"]))

    def test_standing_balance(self):
        ok = sv.assess(figure(), standing=True)["support"]
        self.assertGreater(ok["margin"], 0)
        im = Image.new("RGBA", (24, 16))
        for y in range(0, 12):
            for x in range(10, 22):
                im.putpixel((x, y), RED)
        for y in range(12, 16):
            for x in (2, 3):
                im.putpixel((x, y), DARK)
        im.putpixel((15, 5), BLUE)
        r = sv.assess(im, standing=True)
        self.assertLess(r["support"]["margin"], 0)
        self.assertIn("falling over", " ".join(r["findings"]))

    def test_dangling_limb_does_not_widen_base(self):
        m = [[False] * 20 for _ in range(10)]
        for x in range(8, 14):
            m[9][x] = True
            m[5][x] = True
        m[9][2] = True
        sup = sv.base_of_support(m)
        self.assertEqual(sup["base"], [8, 13])
        self.assertEqual(sup["naive_base"], [2, 13])

    def test_cvd_collapse(self):
        im = Image.new("RGBA", (16, 8))
        for y in range(8):
            for x in range(16):
                im.putpixel((x, y), (192, 0, 0, 255) if x < 8 else (0, 128, 0, 255))
        r = sv.cvd_recheck(im)
        self.assertEqual(r["deuteranopia"]["collapsed_pairs"], 1)
        self.assertLess(r["deuteranopia"]["worst"][0]["de_after"], 1.3)
        safe = sv.cvd_recheck(blob(col=RED).copy())
        self.assertEqual(safe["deuteranopia"]["collapsed_pairs"], 0)
        self.assertAlmostEqual(sv.ciede2000((50, 2.6772, -79.7751), (50, 0, -82.7485)), 2.0425, 3)
        self.assertEqual(sv.simulate_cvd((255, 255, 255), "protanopia"), (255, 255, 255))

    def test_spec_png_and_json(self):
        spec = {"canvas": {"width": 16, "height": 16}, "layers": ["body"],
                "animations": [{"name": "idle", "frame_count": 3}], "palette": ["#000000"]}
        sheet = Image.new("RGBA", (48, 16))
        for i in range(2):
            sheet.paste(blob(), (i * 16, 0))
        obs = sv.observe_png(sheet, (16, 16))
        r = sv.compare_to_spec(spec, obs)
        self.assertFalse(r["ok"])
        self.assertEqual(r["mismatches"][0]["field"], "animations")
        self.assertEqual(set(r["unverifiable"]), {"layers", "tags", "palette"})
        data = {"frames": [{"sourceSize": {"w": 16, "h": 16}}] * 3,
                "meta": {"layers": [{"name": "body"}], "frameTags": [{"name": "walk"}], "slices": []}}
        obs = sv.observe_data(data)
        r = sv.compare_to_spec(spec, obs)
        self.assertEqual([m["field"] for m in r["mismatches"]], ["tags"])
        self.assertFalse(sv.compare_to_spec({}, obs)["verifiable"])
        with tempfile.TemporaryDirectory() as d:
            sp, pp, dp = (pathlib.Path(d) / n for n in ("s.json", "a.png", "a.json"))
            import json
            sp.write_text(json.dumps(spec), encoding="utf-8")
            data["meta"]["frameTags"] = [{"name": "idle"}]
            dp.write_text(json.dumps(data), encoding="utf-8")
            sheet.save(pp)
            self.assertEqual(sv.main(["spec", str(sp), str(pp), "--frame", "16x16"]), 1)
            pal = sheet.convert("P")
            pal.save(pp)
            self.assertEqual(sv.main(["spec", str(sp), str(pp), "--frame", "16x16",
                                      "--data", str(dp)]), 0)

    def test_aseprite_fallback_message(self):
        old = sv.find_aseprite
        sv.find_aseprite = lambda: None
        try:
            with self.assertRaises(ValueError) as cm:
                sv.observe_aseprite("x.aseprite")
            self.assertIn("--data", str(cm.exception))
        finally:
            sv.find_aseprite = old


if __name__ == "__main__":
    unittest.main()
