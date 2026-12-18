// Smoke tests for our copy of codixel's core (run: node --test scripts/codixel/)
"use strict";
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const P = require("./pixel.js");

function subjectOnPlainBg() {
  const b = new P.Buf(40, 40);
  b.rect(0, 0, 40, 40, [200, 200, 200]);      // plain background
  b.rect(10, 8, 30, 34, [180, 40, 40]);       // red body
  b.rect(14, 12, 18, 16, [20, 20, 20]);       // dark eye
  return b;
}

test("PNG save/load round-trips pixels", () => {
  const b = subjectOnPlainBg();
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "codixel-")), "a.png");
  P.save(b, f);
  const back = P.load(f);
  assert.strictEqual(back.w, 40);
  assert.deepStrictEqual(Array.from(back.px), Array.from(b.px));
});

test("removeBg + trim keep only the subject", () => {
  const cut = P.trim(P.removeBg(subjectOnPlainBg()), 0);
  assert.strictEqual(cut.w, 20);
  assert.strictEqual(cut.h, 26);
  assert.ok(P.colorCount(cut).every((c) => !(c.col[0] === 200 && c.col[1] === 200)));
});

test("pixelate pipeline gives a small, few-colour, clean silhouette", () => {
  let s = P.trim(P.removeBg(subjectOnPlainBg()), 0);
  s = P.resize(s, 10);
  s = P.quantize(s, 4, { dither: true }).buf;
  s = P.smoothEdge(P.cleanup(s, { tol: 20 }));
  assert.strictEqual(s.w, 10);
  assert.ok(P.colorCount(s).length <= 4);
  const e = P.edgeCheck(s);
  assert.strictEqual(e.nubs.length + e.strips.length + e.holes.length, 0);
});

test("outline grows the buffer by 2 and shifts content by 1", () => {
  const b = new P.Buf(4, 4);
  b.rect(1, 1, 3, 3, [255, 255, 255]);
  const o = P.outline(b, [0, 0, 0]);
  assert.strictEqual(o.w, 6);
  assert.strictEqual(o.h, 6);
  assert.strictEqual(o.get(2, 2), b.get(1, 1));
});

test("gif and pack produce output with frame metadata", () => {
  const frames = [0, 1, 2].map((i) => { const f = new P.Buf(8, 8); f.pset(i, i, [255, 0, 0]); return f; });
  const gif = P.gif(frames, { delay: 100 });
  assert.strictEqual(Buffer.from(gif).subarray(0, 3).toString(), "GIF");
  const sheet = P.pack(frames, { cols: 3 });
  assert.strictEqual(sheet.frame.count, 3);
  assert.strictEqual(sheet.frame.cols, 3);
});
