"""Tests for aseprite/aseprite-inspect.mjs (via node) and ase_to_engine.py.

Builds a small .aseprite file byte by byte (2 layers incl. a hidden one, 3 frames:
an empty guide frame, a linked cel, 0 ms duration, tags, a slice with pivot and one
without) so nothing binary is committed.

Run: python -m unittest discover -s scripts   (node tests skip without node >= 18)
"""
import json
import os
import shutil
import struct
import subprocess
import tempfile
import unittest
import zlib

import ase_to_engine

HERE = os.path.dirname(os.path.abspath(__file__))
INSPECT = os.path.join(HERE, "aseprite", "aseprite-inspect.mjs")


def s(text):
    b = text.encode("utf-8")
    return struct.pack("<H", len(b)) + b


def chunk(ctype, data):
    return struct.pack("<IH", len(data) + 6, ctype) + data


def layer(name, visible=True, child=0, ltype=0):
    return chunk(0x2004, struct.pack("<HHHHHHB3x", 1 if visible else 0, ltype, child, 0, 0, 0, 255) + s(name))


def cel_image(li, x, y, w, h, pixels):
    return chunk(0x2005, struct.pack("<HhhBHh5x", li, x, y, 255, 2, 0)
                 + struct.pack("<HH", w, h) + zlib.compress(bytes(pixels)))


def cel_link(li, frame):
    return chunk(0x2005, struct.pack("<HhhBHh5x", li, 0, 0, 255, 1, 0) + struct.pack("<H", frame))


def tags(items):
    body = struct.pack("<H8x", len(items))
    for name, a, b, d in items:
        body += struct.pack("<HHBH6x3x1x", a, b, d, 0) + s(name)
    return chunk(0x2018, body)


def slice_(name, x, y, w, h, pivot=None):
    flags = 2 if pivot else 0
    body = struct.pack("<III", 1, flags, 0) + s(name) + struct.pack("<IiiII", 0, x, y, w, h)
    if pivot:
        body += struct.pack("<ii", *pivot)
    return chunk(0x2022, body)


def frame(duration, chunks):
    body = b"".join(chunks)
    return struct.pack("<IHHH2xI", 16 + len(body), 0xF1FA, len(chunks), duration, len(chunks)) + body


def build(path, speed=80):
    W = H = 8
    empty = [0] * (W * H * 4)
    px = [0] * (W * H * 4)
    for (x, y) in ((2, 3), (5, 6)):           # visible pixels -> bounds x2..5, y3..6
        px[(y * W + x) * 4:(y * W + x) * 4 + 4] = [255, 0, 0, 255]
    frames = [
        frame(100, [layer("Body"), layer("bg", visible=False),
                    tags([("idle", 1, 2, 0), ("intro", 0, 1, 2)]),
                    slice_("hit", 1, 1, 4, 4, pivot=(2, 4)), slice_("foot", 0, 6, 8, 2),
                    cel_image(0, 0, 0, W, H, empty)]),
        frame(0, [cel_image(0, 1, 0, W, H, px), cel_image(1, 0, 0, W, H, [255] * (W * H * 4))]),
        frame(120, [cel_link(0, 1)]),
    ]
    body = b"".join(frames)
    header = struct.pack("<IHHHHHIH", 128 + len(body), 0xA5E0, len(frames), W, H, 32, 1, speed)
    header += b"\0" * (128 - len(header))
    with open(path, "wb") as f:
        f.write(header + body)


def node_ok():
    exe = shutil.which("node")
    if not exe:
        return False
    out = subprocess.run([exe, "--version"], capture_output=True, text=True).stdout
    try:
        return int(out.strip().lstrip("v").split(".")[0]) >= 18
    except ValueError:
        return False


@unittest.skipUnless(node_ok(), "node >= 18 not available")
class InspectTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.mkdtemp()
        cls.ase = os.path.join(cls.tmp, "hero.aseprite")
        build(cls.ase)

    @classmethod
    def tearDownClass(cls):
        shutil.rmtree(cls.tmp, ignore_errors=True)

    def inspect(self, *flags):
        r = subprocess.run(["node", INSPECT, self.ase, "--json", *flags],
                           capture_output=True, text=True, encoding="utf-8")
        self.assertEqual(r.returncode, 0, r.stderr)
        return json.loads(r.stdout)

    def test_structure(self):
        rep = self.inspect()
        self.assertEqual(rep["header"]["frames"], 3)
        self.assertEqual(rep["timeline"]["frameMs"], [100, 80, 120])   # 0 ms -> speed
        self.assertEqual([t["name"] for t in rep["tags"]], ["idle", "intro"])
        self.assertEqual([l["name"] for l in rep["layers"]], ["Body", "bg"])

    def test_engine_metadata(self):
        out = ase_to_engine.convert(self.inspect("--decode-cels"))
        self.assertEqual(out["emptyFrames"], [0])
        self.assertEqual(out["frames"][1]["bounds"], {"x": 3, "y": 3, "w": 4, "h": 4})
        # linked cel inherits bounds of frame 1; hidden bg layer is ignored
        self.assertEqual(out["frames"][2]["bounds"], out["frames"][1]["bounds"])
        idle = out["clips"][0]
        self.assertEqual((idle["frameMs"], idle["direction"]), ([80, 120], "forward"))
        self.assertEqual(out["clips"][1]["emptyFrames"], [0])
        self.assertEqual(out["slices"]["hit"][2]["pivot"], {"x": 3, "y": 5})
        self.assertEqual(out["slices"]["foot"][0]["pivotSource"], "fallback:bottom-center")
        joined = " ".join(out["assumptions"])
        self.assertIn("guide spacer", joined)
        self.assertIn("0 ms", joined)

    def test_bad_magic_fails_cleanly(self):
        bad = os.path.join(self.tmp, "bad.ase")
        with open(bad, "wb") as f:
            f.write(b"\0" * 200)
        r = subprocess.run(["node", INSPECT, bad, "--json"], capture_output=True, text=True)
        self.assertNotEqual(r.returncode, 0)

    def test_decompress_cap(self):
        r = subprocess.run(["node", INSPECT, self.ase, "--json", "--decode-cels",
                            "--max-decompress-mib", "0"], capture_output=True, text=True)
        self.assertNotEqual(r.returncode, 0)


class ConvertOnlyTests(unittest.TestCase):
    def test_no_decode_and_no_tags(self):
        rep = {"path": "x", "header": {"width": 4, "height": 4, "colorDepthBpp": 8,
                                       "speedDeprecatedMs": 100},
               "frames": [{"durationMs": 50, "chunks": []}, {"durationMs": 50, "chunks": []}],
               "layers": [{"name": "G", "childLevel": 0, "type": 1, "flags": 1},
                          {"name": "arm", "childLevel": 1, "type": 0, "flags": 1}],
               "tags": [], "slices": [], "notes": {"decodeCels": False}}
        out = ase_to_engine.convert(rep)
        self.assertIsNone(out["emptyFrames"])
        self.assertEqual(out["clips"][0]["name"], "all")
        self.assertEqual([l["path"] for l in out["layers"]], ["G", "G/arm"])
        self.assertEqual(out["colorMode"], "indexed")
        self.assertEqual(out["timeline"]["totalMs"], 100)

    def test_bad_fallback(self):
        with self.assertRaises(ValueError):
            ase_to_engine.convert({}, "middle")


if __name__ == "__main__":
    unittest.main()
