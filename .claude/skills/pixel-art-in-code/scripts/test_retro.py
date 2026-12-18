"""Tests for the retro converter (pixel_art.py, palettes.py, pixel_art_video.py).

Run: cd scripts && python -m unittest test_retro -v
"""
import os
import shutil
import subprocess
import tempfile
import unittest

from PIL import Image

from palettes import PALETTES, build_palette_image
from pixel_art import PRESETS, pixel_art
from pixel_art_video import SCENES, _LAYERS, pixel_art_video


def gradient(path, w=256, h=192):
    img = Image.new("RGB", (w, h))
    img.putdata([(x % 256, y % 256, (x + y) % 256) for y in range(h) for x in range(w)])
    img.save(path)
    return path


class PaletteTests(unittest.TestCase):
    def test_counts(self):
        self.assertEqual(len(PALETTES), 28)
        self.assertEqual(len(PALETTES["GAMEBOY_ORIGINAL"]), 4)
        self.assertEqual(len(PALETTES["PICO_8"]), 16)

    def test_palette_image_is_full_and_has_no_foreign_colours(self):
        pal = build_palette_image("GAMEBOY_ORIGINAL").getpalette()
        self.assertEqual(len(pal), 768)
        triples = {tuple(pal[i:i + 3]) for i in range(0, 768, 3)}
        self.assertEqual(triples, set(PALETTES["GAMEBOY_ORIGINAL"]))

    def test_unknown_palette(self):
        with self.assertRaises(ValueError):
            build_palette_image("pico_8")


class ConvertTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp()
        self.src = gradient(os.path.join(self.tmp, "in.png"))

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def test_named_palette_only_uses_palette_colours(self):
        for preset in ("gameboy", "pico8", "pastel", "mono_amber"):
            out = os.path.join(self.tmp, preset + ".png")
            pixel_art(self.src, out, preset=preset)
            img = Image.open(out).convert("RGB")
            self.assertEqual(img.size, (256, 192))
            used = {c for _, c in img.getcolors(1 << 16)}
            self.assertTrue(used <= set(PALETTES[PRESETS[preset]["palette"]]), preset)

    def test_adaptive_and_blocks(self):
        out = os.path.join(self.tmp, "a.png")
        pixel_art(self.src, out, preset="arcade", block=8)
        img = Image.open(out).convert("RGB")
        self.assertLessEqual(len(img.getcolors(1 << 16)), 16)
        # each 8x8 block is one flat colour
        block = img.crop((8, 8, 16, 16))
        self.assertEqual(len(block.getcolors()), 1)

    def test_bad_overrides(self):
        out = os.path.join(self.tmp, "x.png")
        for bad in ({"block": 0}, {"block": 2.5}, {"palette": 1}, {"palette": "nes"}):
            with self.assertRaises(ValueError, msg=bad):
                pixel_art(self.src, out, preset="arcade", **bad)
        with self.assertRaises(ValueError):
            pixel_art(self.src, out, preset="nope")

    def test_tiny_source_warns(self):
        small = gradient(os.path.join(self.tmp, "s.png"), 64, 64)
        with self.assertWarns(UserWarning):
            pixel_art(small, os.path.join(self.tmp, "s_out.png"), preset="arcade")


class VideoTests(unittest.TestCase):
    def test_scene_layers_resolve(self):
        self.assertEqual(len(_LAYERS), 12)
        for layers in SCENES.values():
            for name in layers:
                self.assertIn(name, _LAYERS)

    def test_effects_draw_deterministically(self):
        import random
        from PIL import ImageDraw
        for name, (init_fn, draw_fn) in _LAYERS.items():
            frames = []
            for _ in range(2):
                img = Image.new("RGB", (160, 120))
                state = init_fn(random.Random(7), 160, 120)
                for f in range(20):
                    draw_fn(ImageDraw.Draw(img), state, f / 15, 160, 120)
                frames.append(img.tobytes())
            self.assertEqual(frames[0], frames[1], name)

    @unittest.skipIf(shutil.which("ffmpeg") is None, "ffmpeg not on PATH")
    def test_mp4_and_gif(self):
        tmp = tempfile.mkdtemp()
        try:
            src = gradient(os.path.join(tmp, "b.png"), 160, 120)
            mp4, gif = pixel_art_video(src, os.path.join(tmp, "o.mp4"), scene="storm",
                                       duration=1, fps=5, seed=1, export_gif=True)
            self.assertGreater(os.path.getsize(mp4), 0)
            self.assertGreater(os.path.getsize(gif), 0)
        finally:
            shutil.rmtree(tmp, ignore_errors=True)

    def test_bad_args(self):
        with self.assertRaises(ValueError):
            pixel_art_video("x.png", "o.mp4", scene="space")
        with self.assertRaises(ValueError):
            pixel_art_video("x.png", "o.mp4", fps=0)


if __name__ == "__main__":
    unittest.main()
