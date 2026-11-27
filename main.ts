// news-image-20261126: The World in One Image, Thursday 26 November 2026.
// A deterministic editorial poster drawn entirely in code: every letter
// comes from a small bitmap font below, every picture from plain geometry,
// and the PNG bytes are encoded by hand. No assets, no network, no clock,
// no randomness -- two runs write exactly the same file.
//
// Run:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// The program writes entry.png (1024 x 1024) into that directory.

import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

const W = 1024;
const H = 1024;

// ---------------------------------------------------------------- palette
const PAPER: [number, number, number] = [246, 241, 231];
const INK: [number, number, number] = [20, 20, 20];
const RED: [number, number, number] = [178, 34, 34];
const BLUE: [number, number, number] = [29, 78, 137];
const SKY: [number, number, number] = [120, 165, 205];
const ORANGE: [number, number, number] = [214, 110, 30];
const YELLOW: [number, number, number] = [232, 190, 60];
const PANEL: [number, number, number] = [233, 226, 210];
const GREY: [number, number, number] = [90, 86, 76];
const WHITE: [number, number, number] = [255, 255, 255];
const BLACK: [number, number, number] = [12, 12, 12];

type RGB = [number, number, number];

// ------------------------------------------------------------------ pixels
const px = new Uint8Array(W * H * 3);
function paint(c: RGB): void {
  for (let i = 0; i < W * H; i++) {
    px[i * 3] = c[0];
    px[i * 3 + 1] = c[1];
    px[i * 3 + 2] = c[2];
  }
}
function dot(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
}
function rect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let j = y; j < y + h; j++) {
    for (let i = x; i < x + w; i++) dot(i, j, c);
  }
}
function hline(x: number, y: number, w: number, c: RGB): void {
  rect(x, y, w, 1, c);
}
function circle(cx: number, cy: number, r: number, c: RGB): void {
  for (let dy = -r; dy <= r; dy++) {
    const dx = Math.floor(Math.sqrt(r * r - dy * dy));
    for (let x = cx - dx; x <= cx + dx; x++) dot(x, cy + dy, c);
  }
}
function ring(cx: number, cy: number, r: number, c: RGB): void {
  for (let a = 0; a < 360; a++) {
    const t = (a * Math.PI) / 180;
    dot(Math.round(cx + r * Math.cos(t)), Math.round(cy + r * Math.sin(t)), c);
    dot(Math.round(cx + (r - 1) * Math.cos(t)), Math.round(cy + (r - 1) * Math.sin(t)), c);
  }
}
function tri(x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, c: RGB): void {
  const minX = Math.min(x1, x2, x3);
  const maxX = Math.max(x1, x2, x3);
  const minY = Math.min(y1, y2, y3);
  const maxY = Math.max(y1, y2, y3);
  const d = (x2 - x1) * (y3 - y1) - (y2 - y1) * (x3 - x1);
  if (d === 0) return;
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const a = ((x2 - x) * (y3 - y) - (y2 - y) * (x3 - x)) / d;
      const b = ((x3 - x) * (y1 - y) - (y3 - y) * (x1 - x)) / d;
      const cc = 1 - a - b;
      if (a >= 0 && b >= 0 && cc >= 0) dot(x, y, c);
    }
  }
}

// ------------------------------------------------------------- bitmap font
// 5x7 glyphs, one number per row, bit 4 = leftmost column.
const FONT: Record<string, number[]> = {
  A: [0x0e, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  B: [0x1e, 0x11, 0x11, 0x1e, 0x11, 0x11, 0x1e],
  C: [0x0e, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0e],
  D: [0x1e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x1e],
  E: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x1f],
  F: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x10],
  G: [0x0e, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0f],
  H: [0x11, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  I: [0x0e, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  J: [0x07, 0x02, 0x02, 0x02, 0x02, 0x12, 0x0c],
  K: [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
  L: [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1f],
  M: [0x11, 0x1b, 0x15, 0x15, 0x11, 0x11, 0x11],
  N: [0x11, 0x19, 0x15, 0x13, 0x11, 0x11, 0x11],
  O: [0x0e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  P: [0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10, 0x10],
  Q: [0x0e, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0d],
  R: [0x1e, 0x11, 0x11, 0x1e, 0x14, 0x12, 0x11],
  S: [0x0f, 0x10, 0x10, 0x0e, 0x01, 0x01, 0x1e],
  T: [0x1f, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  U: [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  V: [0x11, 0x11, 0x11, 0x11, 0x11, 0x0a, 0x04],
  W: [0x11, 0x11, 0x11, 0x15, 0x15, 0x1b, 0x11],
  X: [0x11, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0x11],
  Y: [0x11, 0x11, 0x0a, 0x04, 0x04, 0x04, 0x04],
  Z: [0x1f, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1f],
  "0": [0x0e, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0e],
  "1": [0x04, 0x0c, 0x04, 0x04, 0x04, 0x04, 0x0e],
  "2": [0x0e, 0x11, 0x01, 0x06, 0x08, 0x10, 0x1f],
  "3": [0x1f, 0x02, 0x04, 0x02, 0x01, 0x11, 0x0e],
  "4": [0x02, 0x06, 0x0a, 0x12, 0x1f, 0x02, 0x02],
  "5": [0x1f, 0x10, 0x1e, 0x01, 0x01, 0x11, 0x0e],
  "6": [0x06, 0x08, 0x10, 0x1e, 0x11, 0x11, 0x0e],
  "7": [0x1f, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
  "8": [0x0e, 0x11, 0x11, 0x0e, 0x11, 0x11, 0x0e],
  "9": [0x0e, 0x11, 0x11, 0x0f, 0x01, 0x02, 0x0c],
  " ": [0, 0, 0, 0, 0, 0, 0],
  ".": [0, 0, 0, 0, 0, 0x0c, 0x0c],
  ",": [0, 0, 0, 0, 0x0c, 0x04, 0x08],
  "'": [0x04, 0x04, 0x08, 0, 0, 0, 0],
  "-": [0, 0, 0, 0x1f, 0, 0, 0],
  "!": [0x04, 0x04, 0x04, 0x04, 0x04, 0, 0x04],
  "?": [0x0e, 0x11, 0x01, 0x02, 0x04, 0, 0x04],
  "%": [0x19, 0x19, 0x02, 0x04, 0x08, 0x13, 0x13],
  "(": [0x02, 0x04, 0x08, 0x08, 0x08, 0x04, 0x02],
  ")": [0x08, 0x04, 0x02, 0x02, 0x02, 0x04, 0x08],
  "/": [0x01, 0x01, 0x02, 0x04, 0x08, 0x10, 0x10],
  "&": [0x0c, 0x12, 0x14, 0x08, 0x15, 0x12, 0x0d],
  $: [0x04, 0x0f, 0x14, 0x0e, 0x05, 0x1e, 0x04],
  "+": [0, 0x04, 0x04, 0x1f, 0x04, 0x04, 0],
  ":": [0, 0x0c, 0x0c, 0, 0x0c, 0x0c, 0],
  ";": [0, 0x0c, 0x0c, 0, 0x0c, 0x04, 0x08],
  "*": [0, 0x04, 0x15, 0x0e, 0x15, 0x04, 0],
  "=": [0, 0, 0x1f, 0, 0x1f, 0, 0],
};

function glyph(ch: string): number[] {
  return FONT[ch] ?? FONT["?"];
}
function textWidth(s: string, scale: number): number {
  return s.length * (5 * scale + scale) - scale;
}
function drawText(s: string, x: number, y: number, scale: number, c: RGB): void {
  const up = s.toUpperCase();
  for (let ci = 0; ci < up.length; ci++) {
    const g = glyph(up[ci]);
    const ox = x + ci * 6 * scale;
    for (let r = 0; r < 7; r++) {
      for (let col = 0; col < 5; col++) {
        if (g[r] & (1 << (4 - col))) rect(ox + col * scale, y + r * scale, scale, scale, c);
      }
    }
  }
}
function centerText(s: string, cx: number, y: number, scale: number, c: RGB): void {
  drawText(s, cx - Math.floor(textWidth(s, scale) / 2), y, scale, c);
}
// Split a sentence into lines that fit maxChars characters each.
function wrap(s: string, maxChars: number): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if (cur === "") {
      cur = w;
    } else if (cur.length + 1 + w.length <= maxChars) {
      cur += " " + w;
    } else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur !== "") lines.push(cur);
  return lines;
}
// Draw wrapped text; returns the y just below the last line.
function paragraph(s: string, x: number, y: number, scale: number, maxChars: number, c: RGB): number {
  const lines = wrap(s, maxChars);
  const lh = 7 * scale + 3 * scale;
  for (let i = 0; i < lines.length; i++) drawText(lines[i], x, y + i * lh, scale, c);
  return y + lines.length * lh;
}

// ---------------------------------------------------------------- PNG out
const CRC_TABLE: number[] = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}
function encodePNG(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ------------------------------------------------------------- story data
// All twelve stories are real 26 November 2026 world news.
const HERO_HEAD = ["TARIFFS ON", "14 NATIONS"];
const HERO_SUB =
  "Washington proposes new duties on China, the EU, Japan and eleven more economies over excess factory capacity, with a public hearing set for 25 January.";

const PANELS: { tag: string; color: RGB; title: string; body: string; icon: string }[] = [
  {
    tag: "TECH",
    color: BLUE,
    title: "MICROSOFT OUTAGE, DAY TWO",
    body: "A second day of the global outage strains hospitals, schools and courts in more than 70 countries.",
    icon: "bolt",
  },
  {
    tag: "WEATHER",
    color: GREY,
    title: "STORM STOPS THE PARADE",
    body: "Macy's Thanksgiving parade is postponed for the first time in 100 years; the storm leaves 900,000 without power.",
    icon: "cloud",
  },
  {
    tag: "EGYPT",
    color: RED,
    title: "CAIRO TANKER FIRE KILLS 31",
    body: "A fuel tanker overturns and explodes on the Ring Road, charring 27 vehicles; the driver is held for speeding.",
    icon: "flame",
  },
];

const BRIEFS: [string, string][] = [
  ["KYIV HIT", "Russian missiles and 113 drones strike Ukrainian cities; at least 3 killed."],
  ["GAZA STRIKES", "Israeli strikes kill 9 in Deir al-Balah despite the year-old ceasefire."],
  ["NZ DEADLOCK", "Election ends tied; a new centrist party holds the balance of power."],
  ["EU SPLIT", "Leaders divide over the budget and a $49bn loan to Ukraine."],
  ["SOLOMON PACT", "Islands sign an Australia security treaty; no foreign bases allowed."],
  ["UK MIGRATION", "Net migration falls to 77,000, the lowest since 1997."],
  ["N. KOREA", "Kim vows more nuclear weapons after ignoring Trump's overture."],
  ["GUINEA-BISSAU", "Junta delays elections to 2028, two more years in power."],
];

const TICKER =
  "ALSO TODAY: BANGKOK REFINERY BLAST INJURES 9 * EBOLA IN CONGO REACHES 12,000 CASES * SPAIN PICKS NEXT ECB CHIEF * TIDAL BANS AI MUSIC";

// ------------------------------------------------------------------ icons
function drawIcon(kind: string, x: number, y: number, s: number): void {
  if (kind === "bolt") {
    tri(x + 14 * s, y, x + 4 * s, y + 18 * s, x + 12 * s, y + 18 * s, ORANGE);
    tri(x + 12 * s, y + 14 * s, x + 20 * s, y + 14 * s, x + 8 * s, y + 34 * s, ORANGE);
  } else if (kind === "cloud") {
    circle(x + 10 * s, y + 14 * s, 8 * s, SKY);
    circle(x + 22 * s, y + 10 * s, 10 * s, SKY);
    circle(x + 32 * s, y + 16 * s, 7 * s, SKY);
    rect(x + 4 * s, y + 16 * s, 32 * s, 10 * s, SKY);
    rect(x + 10 * s, y + 28 * s, 3 * s, 6 * s, BLUE);
    rect(x + 19 * s, y + 28 * s, 3 * s, 6 * s, BLUE);
    rect(x + 28 * s, y + 28 * s, 3 * s, 6 * s, BLUE);
  } else if (kind === "flame") {
    tri(x + 18 * s, y, x + 2 * s, y + 30 * s, x + 34 * s, y + 30 * s, ORANGE);
    tri(x + 18 * s, y + 9 * s, x + 9 * s, y + 30 * s, x + 27 * s, y + 30 * s, RED);
    tri(x + 18 * s, y + 18 * s, x + 13 * s, y + 30 * s, x + 23 * s, y + 30 * s, YELLOW);
  }
}
function drawGlobe(cx: number, cy: number, r: number): void {
  circle(cx, cy, r, BLUE);
  // paper meridians and parallels suggest the continents' grid
  for (let i = -2; i <= 2; i++) {
    const yy = cy + (i * r) / 3;
    const half = Math.floor(Math.sqrt(Math.max(0, r * r - (yy - cy) * (yy - cy))));
    rect(cx - half, Math.round(yy) - 1, half * 2, 2, PAPER);
  }
  rect(cx - 1, cy - r, 2, r * 2, PAPER);
  const er = Math.floor(r * 0.55);
  for (let dy = -er; dy <= er; dy++) {
    const dx = Math.floor(Math.sqrt(er * er - dy * dy));
    dot(cx - dx, cy + dy, PAPER);
    dot(cx + dx, cy + dy, PAPER);
  }
  ring(cx, cy, r, INK);
}

// ------------------------------------------------------------------ layout
function main(): void {
  paint(PAPER);

  // Masthead: black band, title + dateline.
  rect(0, 0, W, 108, BLACK);
  centerText("THE WORLD IN ONE IMAGE", W / 2, 22, 5, WHITE);
  hline(28, 84, W - 56, RED);
  centerText("THURSDAY 26 NOVEMBER 2026", W / 2, 90, 2, WHITE);

  // Hero: red kicker, giant two-line headline, globe at right, subline.
  rect(28, 126, 150, 26, RED);
  centerText("TRADE WAR", 28 + 75, 132, 2, WHITE);
  drawText(HERO_HEAD[0], 28, 168, 11, INK);
  drawText(HERO_HEAD[1], 28, 168 + 7 * 11 + 22, 11, RED);
  rect(28, 346, 649, 4, RED);
  drawGlobe(896, 252, 78);
  const subY = paragraph(HERO_SUB, 28, 356, 2, 78, INK);
  hline(28, 448, W - 56, INK);
  void subY;

  // Three panels.
  const pw = 304;
  const gap = 16;
  for (let i = 0; i < PANELS.length; i++) {
    const p = PANELS[i];
    const x = 28 + i * (pw + gap);
    const y = 466;
    rect(x, y, pw, 250, PANEL);
    rect(x, y, pw, 26, p.color);
    rect(x, y + 26, 6, 224, p.color);
    drawText(p.tag, x + 12, y + 7, 2, WHITE);
    drawIcon(p.icon, x + pw - 52, y + 34, 1);
    paragraph(p.title, x + 12, y + 40, 2, 18, INK);
    paragraph(p.body, x + 12, y + 128, 2, 24, INK);
  }

  // Briefs: two columns, four rows.
  const by = 736;
  drawText("ALSO TODAY", 28, by, 2, RED);
  hline(28, by + 20, W - 56, RED);
  const colW = 470;
  for (let i = 0; i < BRIEFS.length; i++) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 28 + col * (colW + 16);
    const y = by + 34 + row * 52;
    drawText(BRIEFS[i][0], x, y, 2, BLUE);
    paragraph(BRIEFS[i][1], x, y + 20, 1, 72, INK);
  }

  // Footer ticker + rule.
  hline(28, 962, W - 56, INK);
  centerText(TICKER, W / 2, 976, 1, GREY);

  const outDir = process.env.MAKEFUN_OUTPUT_DIR || "out";
  mkdirSync(outDir, { recursive: true });
  const buf = encodePNG();
  writeFileSync(outDir + "/entry.png", buf);
  console.log("wrote " + outDir + "/entry.png " + buf.length + " bytes");
}

main();
