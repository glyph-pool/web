/**
 * Rebuild the tiny object assets.
 *
 *   bun scene/objects/build.ts
 *
 * Sculta exports each model to public/assets/objects/<name>.glb and renders a
 * 1024 px isometric studio frame. The render is keyed off its light studio
 * background, cropped, toned to a neutral silver, and written as 512/256 px
 * transparent PNGs plus a white-on-transparent mask. Run from web/.
 */

import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const OUT = path.join(ROOT, "public/assets/objects");
const RENDER_SIZE = 1024;
const OCCUPANCY = 0.88;
const KEY_DISTANCE = 18;
const SHADOW_LIFT = 14;

const NAMES = ["rig", "cpu", "gpu", "asic"] as const;

type RGB = readonly [number, number, number];

function render(name: (typeof NAMES)[number], rawPath: string) {
  execFileSync(
    "bunx",
    [
      "sculta-3d",
      "eval",
      "--strict",
      "--scene",
      "--out",
      path.join(OUT, `${name}.glb`),
      "--render",
      rawPath,
      "--view",
      "iso",
      "--size",
      String(RENDER_SIZE),
      path.join(HERE, `${name}.sculta`),
    ],
    { cwd: ROOT, stdio: "inherit" },
  );
}

async function processRender(name: (typeof NAMES)[number], rawPath: string) {
  const { data, info } = await sharp(rawPath).raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h, channels: ch } = info;

  if (ch !== 3) throw new Error(`${name}: expected an RGB render, got ${ch} channels`);

  const corners = ([[2, 2], [w - 3, 2], [2, h - 3], [w - 3, h - 3]] as const).map(([x, y]) => {
    const i = (y * w + x) * ch;
    return [data[i], data[i + 1], data[i + 2]] as RGB;
  });
  const bg: RGB = [
    Math.round(corners.reduce((sum, p) => sum + p[0], 0) / 4),
    Math.round(corners.reduce((sum, p) => sum + p[1], 0) / 4),
    Math.round(corners.reduce((sum, p) => sum + p[2], 0) / 4),
  ];

  // The studio frame labels the view in the top-left corner. Clear that corner
  // before keying; the objects are framed below it.
  const labelW = Math.round(w * 0.22);
  const labelH = Math.round(h * 0.08);
  for (let y = 0; y < labelH; y += 1) {
    for (let x = 0; x < labelW; x += 1) {
      const i = (y * w + x) * ch;
      data[i] = bg[0];
      data[i + 1] = bg[1];
      data[i + 2] = bg[2];
    }
  }

  // Key every studio-background pixel, including the enclosed openings of an
  // open frame. Materials stay well below the background's value.
  const rgba = Buffer.alloc(w * h * 4);
  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  let opaque = 0;

  for (let p = 0; p < w * h; p += 1) {
    const i = p * ch;
    const o = p * 4;
    const transparent =
      Math.abs(data[i] - bg[0]) + Math.abs(data[i + 1] - bg[1]) + Math.abs(data[i + 2] - bg[2]) <=
      KEY_DISTANCE;
    const alpha = transparent ? 0 : 255;
    // Dark transparent pixels keep downsampled edges from picking up a light
    // studio fringe when the icon sits on the near-black UI.
    rgba[o] = transparent ? 18 : data[i];
    rgba[o + 1] = transparent ? 18 : data[i + 1];
    rgba[o + 2] = transparent ? 20 : data[i + 2];
    rgba[o + 3] = alpha;
    if (alpha) {
      opaque += 1;
      const x = p % w;
      const y = Math.floor(p / w);
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }

  if (opaque < w * h * 0.02) throw new Error(`${name}: background key removed the object`);

  const pad = 6;
  const left = Math.max(0, minX - pad);
  const top = Math.max(0, minY - pad);
  const width = Math.min(w - left, maxX - minX + 1 + pad * 2);
  const height = Math.min(h - top, maxY - minY + 1 + pad * 2);

  const cropped = await sharp(rgba, { raw: { width: w, height: h, channels: 4 } })
    .extract({ left, top, width, height })
    .png()
    .toBuffer();

  const box = Math.round(RENDER_SIZE * OCCUPANCY);
  const fitted = await sharp(cropped)
    .resize({ width: box, height: box, fit: "inside", kernel: "lanczos3" })
    .toBuffer({ resolveWithObject: true });

  const square = await sharp({
    create: {
      width: RENDER_SIZE,
      height: RENDER_SIZE,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([
      {
        input: fitted.data,
        left: Math.round((RENDER_SIZE - fitted.info.width) / 2),
        top: Math.round((RENDER_SIZE - fitted.info.height) / 2),
      },
    ])
    .png()
    .toBuffer();

  // Tone the colour without touching alpha, then join a separately resized
  // alpha channel. (sharp's linear() also transforms the alpha channel.)
  const rgb512 = await sharp(square)
    .removeAlpha()
    .grayscale()
    .resize(512, 512, { kernel: "lanczos3" })
    .linear(1, SHADOW_LIFT)
    .raw()
    .toBuffer({ resolveWithObject: true });
  const alpha512 = await sharp(square)
    .extractChannel(3)
    .resize(512, 512, { kernel: "lanczos3" })
    .toColourspace("b-w")
    .raw()
    .toBuffer({ resolveWithObject: true });

  if (rgb512.info.channels !== 1 || alpha512.info.channels !== 1) {
    throw new Error(`${name}: unexpected channel layout after resize`);
  }

  const rgba512 = Buffer.alloc(512 * 512 * 4);
  for (let p = 0; p < 512 * 512; p += 1) {
    const o = p * 4;
    const value = rgb512.data[p];
    rgba512[o] = value;
    rgba512[o + 1] = value;
    rgba512[o + 2] = value;
    rgba512[o + 3] = alpha512.data[p];
  }

  const png512 = await sharp(rgba512, { raw: { width: 512, height: 512, channels: 4 } })
    .png({ compressionLevel: 9, palette: true, colors: 64 })
    .toBuffer();
  writeFileSync(path.join(OUT, `${name}-512.png`), png512);

  const png256 = await sharp(rgba512, { raw: { width: 512, height: 512, channels: 4 } })
    .resize(256, 256, { kernel: "lanczos3" })
    .png({ compressionLevel: 9, palette: true, colors: 48 })
    .toBuffer();
  writeFileSync(path.join(OUT, `${name}-256.png`), png256);

  const alpha256 = await sharp(alpha512.data, { raw: { width: 512, height: 512, channels: 1 } })
    .resize(256, 256, { kernel: "lanczos3" })
    .toColourspace("b-w")
    .raw()
    .toBuffer({ resolveWithObject: true });
  if (alpha256.info.channels !== 1) throw new Error(`${name}: mask alpha is not single-channel`);

  const mask = Buffer.alloc(256 * 256 * 4);
  for (let p = 0; p < 256 * 256; p += 1) {
    const o = p * 4;
    mask[o] = 255;
    mask[o + 1] = 255;
    mask[o + 2] = 255;
    mask[o + 3] = alpha256.data[p];
  }
  writeFileSync(
    path.join(OUT, `${name}-mask.png`),
    await sharp(mask, { raw: { width: 256, height: 256, channels: 4 } })
      .png({ compressionLevel: 9 })
      .toBuffer(),
  );

  const stats = await sharp(png512).stats();
  console.log(
    `${name}: object ${maxX - minX + 1}x${maxY - minY + 1}, ` +
      `${Math.round((png512.length / 1024) * 10) / 10} KiB @512, alpha=${stats.isOpaque ? "opaque" : "yes"}`,
  );
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const work = mkdtempSync(path.join(tmpdir(), "glyph-objects-"));
  try {
    for (const name of NAMES) {
      const rawPath = path.join(work, `${name}-raw.png`);
      render(name, rawPath);
      await processRender(name, rawPath);
      // Fail early if the exported GLB is not a readable binary glTF.
      const glb = readFileSync(path.join(OUT, `${name}.glb`));
      if (glb.toString("ascii", 0, 4) !== "glTF") throw new Error(`${name}: invalid GLB header`);
      console.log(`${name}: GLB ${(glb.length / 1024).toFixed(1)} KiB`);
    }
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

await main();
