"""Run: python -m unittest discover -s scripts -p "test_*.py"   (no ffmpeg or browser needed)"""
import io
import sys
import tempfile
import unittest
from contextlib import redirect_stderr, redirect_stdout
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import motion_verify as mv  # noqa: E402


class Pure(unittest.TestCase):
    def test_fmt_time(self):
        self.assertEqual(mv.fmt_time(0), "0")
        self.assertEqual(mv.fmt_time(1.5), "1.5")
        self.assertEqual(mv.fmt_time(2.0), "2")

    def test_parse_rate(self):
        self.assertAlmostEqual(mv.parse_rate("30000/1001"), 29.97, places=2)
        self.assertEqual(mv.parse_rate("30/1"), 30.0)
        self.assertEqual(mv.parse_rate("25"), 25.0)
        self.assertEqual(mv.parse_rate("0/0"), 0.0)

    def test_parse_res(self):
        self.assertEqual(mv.parse_res("1080x1920"), (1080, 1920))
        self.assertEqual(mv.parse_res("1920X1080"), (1920, 1080))
        for bad in ("1080", "axb", "1080x"):
            with self.assertRaises(ValueError):
                mv.parse_res(bad)

    def test_parse_probe_any_order(self):
        text = "r_frame_rate=30/1\ncodec_name=h264\nheight=1920\nwidth=1080\nduration=12.5\n"
        info = mv.parse_probe(text)
        self.assertEqual((info["width"], info["height"], info["codec"]), (1080, 1920, "h264"))
        self.assertEqual(info["fps"], 30.0)
        self.assertEqual(info["duration"], 12.5)
        self.assertEqual(mv.parse_probe("width=1\nheight=1\nduration=N/A")["duration"], 0.0)
        with self.assertRaises(ValueError):
            mv.parse_probe("duration=3")

    def test_check_spec(self):
        info = {"width": 1080, "height": 1920, "fps": 29.97}
        self.assertEqual(mv.check_spec(info, "1080x1920", 30), [])
        self.assertEqual(len(mv.check_spec(info, "1920x1080", 24)), 2)
        self.assertEqual(mv.check_spec(info, None, None), [])

    def test_seek_url_is_file_uri_with_t(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "a b.html"
            p.write_text("x")
            url = mv.seek_url(p, 1.5)
            self.assertTrue(url.startswith("file:"))
            self.assertTrue(url.endswith("?t=1.5"))
            self.assertIn("a%20b.html", url)

    def test_commands(self):
        cmd = mv.screenshot_cmd("npx", "file:///x?t=0", Path("f.png"), 800, 600, 500)
        self.assertEqual(cmd[:4], ["npx", "-y", "playwright", "screenshot"])
        self.assertIn("--viewport-size=800,600", cmd)
        h = mv.hstack_cmd("ffmpeg", Path("o.png"), [Path("a.png"), Path("b.png"), Path("c.png")])
        self.assertIn("hstack=inputs=3", h)
        self.assertEqual(h.count("-i"), 3)
        g = mv.gif_cmd("ffmpeg", Path("f%04d.png"), 12, 720, Path("o.gif"))
        self.assertIn("-loop", g)
        self.assertTrue(any("palettegen" in x for x in g))


class Cli(unittest.TestCase):
    def run_main(self, argv):
        out, err = io.StringIO(), io.StringIO()
        with redirect_stdout(out), redirect_stderr(err):
            code = mv.main(argv)
        return code, out.getvalue(), err.getvalue()

    def test_missing_inputs_exit_2(self):
        self.assertEqual(self.run_main(["seek-shot", "nope.html"])[0], 2)
        self.assertEqual(self.run_main(["probe", "nope.mp4"])[0], 2)
        self.assertEqual(self.run_main(["gif", "nope.html", "o.gif"])[0], 2)
        self.assertEqual(self.run_main(["contact-sheet", "o.png", "nope.png"])[0], 2)

    def test_contact_sheet_single_frame_copies(self):
        with tempfile.TemporaryDirectory() as d:
            f = Path(d) / "f.png"
            f.write_bytes(b"png")
            out = Path(d) / "sheet.png"
            code, stdout, _ = self.run_main(["contact-sheet", str(out), str(f)])
            self.assertEqual(code, 0)
            self.assertEqual(out.read_bytes(), b"png")

    def test_bad_resolution_and_gif_args(self):
        with tempfile.TemporaryDirectory() as d:
            mp4 = Path(d) / "a.mp4"
            mp4.write_bytes(b"")
            self.assertEqual(self.run_main(["probe", str(mp4), "big"])[0], 2)
            html = Path(d) / "a.html"
            html.write_text("x")
            self.assertEqual(self.run_main(["gif", str(html), "o.gif", "--fps", "0"])[0], 2)


if __name__ == "__main__":
    unittest.main()
