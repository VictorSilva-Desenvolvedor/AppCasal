import struct
import sys
import tempfile
import unittest
import zlib
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import pixel_audit  # noqa: E402


def write_png(path, width, height, rows, filt=0):
    """rows: list of lists of RGBA tuples."""
    def chunk(kind, body):
        return struct.pack(">I", len(body)) + kind + body + struct.pack(">I", zlib.crc32(kind + body) & 0xFFFFFFFF)
    raw = b""
    for row in rows:
        line = bytes(c for px in row for c in px)
        if filt == 1:  # Sub filter
            enc = bytearray(line)
            for x in range(len(line) - 1, 3, -1):
                enc[x] = (line[x] - line[x - 4]) & 255
            line = bytes(enc)
        raw += bytes([filt]) + line
    data = (pixel_audit.PNG_SIG + chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b""))
    Path(path).write_bytes(data)


R, G, T = (255, 0, 0, 255), (0, 255, 0, 255), (0, 0, 0, 0)


class AuditTests(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.TemporaryDirectory()
        self.d = Path(self.dir.name)

    def tearDown(self):
        self.dir.cleanup()

    def test_clean_sprite_passes(self):
        p = self.d / "a.png"
        write_png(p, 2, 2, [[R, G], [T, R]])
        res = pixel_audit.audit(p, max_colors=2)
        self.assertEqual(res["colors"], 2)
        self.assertEqual(res["failures"], [])

    def test_sub_filter_decodes(self):
        p = self.d / "f.png"
        write_png(p, 2, 1, [[R, G]], filt=1)
        _, _, px = pixel_audit.read_png(p)
        self.assertEqual(px, [R, G])

    def test_semi_transparent_fails(self):
        p = self.d / "b.png"
        write_png(p, 2, 1, [[R, (255, 0, 0, 128)]])
        res = pixel_audit.audit(p)
        self.assertEqual(res["semi_transparent_pixels"], 1)
        self.assertTrue(res["failures"])

    def test_color_limit(self):
        p = self.d / "c.png"
        write_png(p, 2, 1, [[R, G]])
        self.assertTrue(pixel_audit.audit(p, max_colors=1)["failures"])

    def test_off_palette_hex_and_gpl(self):
        p = self.d / "d.png"
        write_png(p, 2, 1, [[R, G]])
        hexf = self.d / "p.hex"
        hexf.write_text("ff0000\n", encoding="utf-8")
        res = pixel_audit.audit(p, palette=hexf)
        self.assertEqual(res["off_palette_colors"], ["#00ff00"])
        gpl = self.d / "p.gpl"
        gpl.write_text("GIMP Palette\nName: t\n#\n255   0   0\tred\n  0 255   0\tgreen\n", encoding="utf-8")
        self.assertEqual(pixel_audit.audit(p, palette=gpl)["failures"], [])

    def test_upscale_factor(self):
        p = self.d / "e.png"
        write_png(p, 4, 4, [[R, R, G, G], [R, R, G, G], [G, G, R, R], [G, G, R, R]])
        self.assertEqual(pixel_audit.audit(p)["upscale_factor"], 2)

    def test_cli_exit_codes(self):
        p = self.d / "g.png"
        write_png(p, 1, 1, [[R]])
        self.assertEqual(pixel_audit.main([str(p)]), 0)
        bad = self.d / "bad.png"
        bad.write_bytes(b"nope")
        self.assertEqual(pixel_audit.main([str(bad)]), 2)


if __name__ == "__main__":
    unittest.main()
