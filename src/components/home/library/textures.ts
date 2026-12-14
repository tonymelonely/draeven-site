import * as THREE from "three";
import type { LibraryBookData, ThemePalette } from "./types";

export const SERIF = "Georgia, 'Times New Roman', serif";

export function canvas2d(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, ctx: c.getContext("2d")! };
}

export function toTexture(c: HTMLCanvasElement, anisotropy = 8) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = anisotropy;
  t.needsUpdate = true;
  return t;
}

export function shade(hex: string, amt: number) {
  const n = parseInt(hex.replace("#", ""), 16);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const r = clamp(((n >> 16) & 255) + 255 * amt);
  const g = clamp(((n >> 8) & 255) + 255 * amt);
  const b = clamp((n & 255) + 255 * amt);
  return `rgb(${r},${g},${b})`;
}

export function speckle(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  count: number,
  colors: string[],
  maxR: number,
  alpha: number
) {
  for (let i = 0; i < count; i++) {
    ctx.globalAlpha = alpha * (0.35 + Math.random())
    ctx.fillStyle = colors[(Math.random() * colors.length) | 0]
    ctx.beginPath()
    ctx.arc(Math.random() * w, Math.random() * h, Math.random() * maxR, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1
}

export function wrapTracked(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  tracking = 0
) {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    const width = ctx.measureText(test).width + tracking * Math.max(0, test.length - 1);
    if (width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function drawTracked(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  y: number,
  tracking = 0
) {
  const chars = [...text];
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const total =
    widths.reduce((a, b) => a + b, 0) + tracking * Math.max(0, chars.length - 1);
  const align = ctx.textAlign;
  ctx.textAlign = "left";
  let x = cx - total / 2;
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i]!, x, y);
    x += widths[i]! + tracking;
  }
  ctx.textAlign = align;
}

/* ---------------------------------------------------------------- wood ---- */

export function makeWood(vertical = false, theme?: ThemePalette) {
  const W = 1024;
  const H = 1024;
  const { c, ctx } = canvas2d(W, H);

  const dark = theme?.dark ?? true;
  const plankTone = dark ? "#4e3424" : "#6a4a30";
  const plankDeep = dark ? "#2a1a10" : "#4a3220";
  const plankLite = dark ? "#6e4e34" : "#8a6244";

  // Distinct planks so the case reads as real timber, not noise
  const plankCount = vertical ? 7 : 9;
  const plankSize = (vertical ? W : H) / plankCount;

  for (let i = 0; i < plankCount; i++) {
    const toneShift = (Math.random() - 0.5) * 0.14;
    const baseColor = shade(plankTone, toneShift);
    if (vertical) {
      const x = i * plankSize;
      const g = ctx.createLinearGradient(x, 0, x + plankSize, 0);
      g.addColorStop(0, shade(baseColor, -0.12));
      g.addColorStop(0.35, shade(baseColor, 0.08));
      g.addColorStop(0.7, baseColor);
      g.addColorStop(1, shade(baseColor, -0.16));
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, plankSize, H);
      ctx.fillStyle = "rgba(0,0,0,0.38)";
      ctx.fillRect(x + plankSize - 2, 0, 2, H);
    } else {
      const y = i * plankSize;
      const g = ctx.createLinearGradient(0, y, 0, y + plankSize);
      g.addColorStop(0, shade(baseColor, -0.1));
      g.addColorStop(0.4, shade(baseColor, 0.1));
      g.addColorStop(1, shade(baseColor, -0.14));
      ctx.fillStyle = g;
      ctx.fillRect(0, y, W, plankSize);
      ctx.fillStyle = "rgba(0,0,0,0.4)";
      ctx.fillRect(0, y + plankSize - 2, W, 2);
    }
  }

  // warm mottling
  for (let i = 0; i < 28; i++) {
    const x = Math.random() * W;
    const y = Math.random() * H;
    const r = 70 + Math.random() * 200;
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(
      0,
      `rgba(${Math.random() > 0.5 ? "28,16,8" : "200,160,110"},${0.05 + Math.random() * 0.06})`
    );
    rg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = rg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  const main = vertical ? H : W;
  const cross = vertical ? W : H;
  const phase = [Math.random() * 8, Math.random() * 8, Math.random() * 8];

  const strokeGrain = (
    baseCross: number,
    amp: number,
    width: number,
    strokeColor: string,
    alpha: number
  ) => {
    ctx.beginPath();
    for (let s = 0; s <= 80; s++) {
      const t = s / 80;
      const along = t * main;
      const off =
        Math.sin(t * Math.PI * 2 * 1.5 + phase[0]! + baseCross * 0.004) *
          amp *
          0.55 +
        Math.sin(t * Math.PI * 2 * 4.8 + phase[1]!) * amp * 0.22 +
        Math.sin(t * Math.PI * 2 * 12.2 + phase[2]!) * amp * 0.08;
      const p = baseCross + off;
      const x = vertical ? p : along;
      const y = vertical ? along : p;
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = strokeColor;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = width;
    ctx.stroke();
    ctx.globalAlpha = 1;
  };

  for (let i = 0; i < 320; i++) {
    const pos = Math.random() * cross;
    const amp = 2 + Math.random() * 14;
    const width = 0.4 + Math.random() * 2.2;
    const isDark = Math.random() > 0.4;
    strokeGrain(
      pos,
      amp,
      width,
      isDark ? "rgba(22,12,6,1)" : "rgba(170,130,85,1)",
      isDark ? 0.18 + Math.random() * 0.14 : 0.05 + Math.random() * 0.07
    );
  }

  for (let i = 0; i < 1100; i++) {
    strokeGrain(
      Math.random() * cross,
      1 + Math.random() * 3.5,
      0.3 + Math.random() * 0.45,
      "rgba(40,22,10,1)",
      0.05 + Math.random() * 0.07
    );
  }

  // knots
  for (let k = 0; k < 4; k++) {
    const kx = Math.random() * W;
    const ky = Math.random() * H;
    const rx = 8 + Math.random() * 20;
    const ry = 4 + Math.random() * 10;
    for (let ring = 0; ring < 6; ring++) {
      ctx.beginPath();
      ctx.ellipse(
        kx,
        ky,
        rx * (1 + ring * 0.4),
        ry * (1 + ring * 0.4),
        Math.random() * Math.PI,
        0,
        Math.PI * 2
      );
      ctx.strokeStyle = `rgba(42,24,12,${0.14 - ring * 0.018})`;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  }

  // varnish sheen
  const sheen = vertical
    ? ctx.createLinearGradient(0, 0, W, 0)
    : ctx.createLinearGradient(0, 0, 0, H);
  sheen.addColorStop(0, "rgba(255,230,190,0.07)");
  sheen.addColorStop(0.45, "rgba(255,230,190,0)");
  sheen.addColorStop(1, "rgba(0,0,0,0.1)");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, W, H);

  speckle(ctx, W, H, 3800, [plankDeep, plankLite, "#b58d5f"], 1.3, 0.045);

  const t = toTexture(c, 14);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  return t;
}

/* --------------------------------------------------------------- cover ---- */

export function makeCover(book: LibraryBookData) {
  const W = 512;
  const H = 780;
  const { c, ctx } = canvas2d(W, H);
  const dyed = shade(book.coverColor ?? book.color, -0.42);

  const cloth = ctx.createLinearGradient(0, 0, W, H);
  cloth.addColorStop(0, shade(dyed, 0.08));
  cloth.addColorStop(0.5, dyed);
  cloth.addColorStop(1, shade(dyed, -0.12));
  ctx.fillStyle = cloth;
  ctx.fillRect(0, 0, W, H);

  ctx.globalAlpha = 0.07;
  for (let y = 0; y < H; y += 2) {
    ctx.fillStyle = y % 4 === 0 ? "#000000" : "#f0e2c8";
    ctx.fillRect(0, y, W, 1);
  }
  ctx.globalAlpha = 1;
  speckle(ctx, W, H, 2200, ["#000000", "#e6d3b0"], 1.1, 0.05);

  const gold = "#e4c98a";
  const goldDeep = "#a68448";
  const inset = 46;

  ctx.strokeStyle = goldDeep;
  ctx.globalAlpha = 0.85;
  ctx.lineWidth = 2;
  ctx.strokeRect(inset, inset, W - inset * 2, H - inset * 2);
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 1;
  ctx.strokeRect(inset + 8, inset + 8, W - (inset + 8) * 2, H - (inset + 8) * 2);
  ctx.globalAlpha = 1;

  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  const title = book.title;
  let size = 54;
  let lines: string[] = [];
  for (let s = 54; s >= 26; s -= 2) {
    ctx.font = `700 ${s}px ${SERIF}`;
    const attempt = wrapTracked(ctx, title, W - 150, 0.4);
    if (attempt.length <= 4) {
      size = s;
      lines = attempt;
      break;
    }
  }
  ctx.font = `700 ${size}px ${SERIF}`;
  const lh = size * 1.18;
  let ty = H * 0.42 - ((lines.length - 1) * lh) / 2;
  for (const line of lines) {
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    drawTracked(ctx, line, W / 2, ty + 3, 0.6);
    ctx.fillStyle = gold;
    drawTracked(ctx, line, W / 2, ty, 0.6);
    ty += lh;
  }

  const ruleY = Math.min(H * 0.72, ty + 28);
  ctx.strokeStyle = goldDeep;
  ctx.globalAlpha = 0.7;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(W * 0.28, ruleY);
  ctx.lineTo(W * 0.72, ruleY);
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.font = `italic 20px ${SERIF}`;
  ctx.fillStyle = "#f0e2c4";
  drawTracked(ctx, book.author, W / 2, ruleY + 40, 1.2);

  return toTexture(c);
}

/* --------------------------------------------------------------- spine ---- */

export function makeSpine(book: LibraryBookData) {
  return toTexture(makeSpineCanvas(book));
}

/** Short spine text — never the publisher word "Draeven". */
function spineLabel(book: LibraryBookData) {
  const title = book.title.trim();
  const author = book.author?.trim() ?? "";
  // Chapters remap author → short spine; fillers keep title as the name
  if (author && author.toLowerCase() !== "draeven" && author.length <= 22) {
    return author.toUpperCase();
  }
  if (title && title.toLowerCase() !== "draeven") {
    return title.slice(0, 22).toUpperCase();
  }
  return "BOOK";
}

export function makeSpineCanvas(book: LibraryBookData) {
  const W = 112;
  const H = 512;
  const { c, ctx } = canvas2d(W, H);

  const cloth = ctx.createLinearGradient(0, 0, W, 0);
  cloth.addColorStop(0, shade(book.color, -0.32));
  cloth.addColorStop(0.2, shade(book.color, -0.08));
  cloth.addColorStop(0.5, shade(book.color, 0.1));
  cloth.addColorStop(0.8, shade(book.color, -0.06));
  cloth.addColorStop(1, shade(book.color, -0.34));
  ctx.fillStyle = cloth;
  ctx.fillRect(0, 0, W, H);

  // woven cloth
  ctx.globalAlpha = 0.06;
  for (let y = 0; y < H; y += 2) {
    ctx.fillStyle = y % 4 === 0 ? "#000000" : "#ffffff";
    ctx.fillRect(0, y, W, 1);
  }
  ctx.globalAlpha = 0.035;
  for (let x = 0; x < W; x += 2) {
    ctx.fillStyle = x % 4 === 0 ? "#000000" : "#ffffff";
    ctx.fillRect(x, 0, 1, H);
  }
  ctx.globalAlpha = 1;

  speckle(ctx, W, H, 900, ["#000000", "#e8d8b0"], 0.7, 0.04);

  // edge rub
  const edge = ctx.createLinearGradient(0, 0, W, 0);
  edge.addColorStop(0, "rgba(0,0,0,0.45)");
  edge.addColorStop(0.15, "rgba(0,0,0,0)");
  edge.addColorStop(0.85, "rgba(0,0,0,0)");
  edge.addColorStop(1, "rgba(0,0,0,0.4)");
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, W, H);

  const foil = "#e8d4a8";
  const foilBright = "#f6ecd0";

  const band = (y: number) => {
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.fillRect(6, y - 6, W - 12, 12);
    ctx.strokeStyle = foil;
    ctx.globalAlpha = 0.9;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(12, y - 2);
    ctx.lineTo(W - 12, y - 2);
    ctx.stroke();
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = foilBright;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(12, y + 3);
    ctx.lineTo(W - 12, y + 3);
    ctx.stroke();
    ctx.globalAlpha = 1;
  };
  band(40);
  band(H - 40);

  // Thin gold rules framing the title — cloth stays visible
  ctx.strokeStyle = foilBright;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(18, 78);
  ctx.lineTo(W - 18, 78);
  ctx.moveTo(18, H - 78);
  ctx.lineTo(W - 18, H - 78);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Title running up the spine — hard outline so it always reads
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const label = spineLabel(book);
  let size = 28;
  for (let s = 28; s >= 11; s -= 1) {
    ctx.font = `700 ${s}px ${SERIF}`;
    if (ctx.measureText(label).width < H - 130) {
      size = s;
      break;
    }
  }
  ctx.font = `700 ${size}px ${SERIF}`;
  ctx.lineJoin = "round";
  ctx.miterLimit = 2;
  ctx.strokeStyle = "rgba(0,0,0,0.85)";
  ctx.lineWidth = Math.max(3, size * 0.18);
  ctx.strokeText(label, 0, 0);
  ctx.fillStyle = foilBright;
  ctx.fillText(label, 0, 0);
  // soft highlight pass
  ctx.fillStyle = "#fff8e8";
  ctx.globalAlpha = 0.35;
  ctx.fillText(label, 0, -0.6);
  ctx.globalAlpha = 1;
  ctx.restore();

  return c;
}

/* --------------------------------------------------------------- atlas ---- */

const ATLAS = 2048;
const CELL_W = 112;
const CELL_H = 320;
const COLS = 18;

export function makeBookAtlas(books: LibraryBookData[]) {
  const { c, ctx } = canvas2d(ATLAS, ATLAS);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, ATLAS, ATLAS);

  const cells = books.map((book, i) => {
    const cellX = (i % COLS) * CELL_W
    const cellY = Math.floor(i / COLS) * CELL_H
    const spine = makeSpineCanvas(book)
    const drawH = CELL_H
    const drawW = Math.round((spine.width / spine.height) * drawH)
    const x = cellX + Math.round((CELL_W - drawW) / 2)
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(spine, x, cellY, drawW, drawH)
    return {
      u0: x / ATLAS,
      u1: (x + drawW) / ATLAS,
      v0: 1 - (cellY + drawH) / ATLAS,
      v1: 1 - cellY / ATLAS,
    }
  })

  // flat colour patches for the non-spine faces of the books
  const utilY = Math.ceil(books.length / COLS) * CELL_H + 8;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, utilY, 256, 128);

  // cream page edges between cloth covers
  const creamGrad = ctx.createLinearGradient(256, utilY, 512, utilY + 128);
  creamGrad.addColorStop(0, "#e8dcc4");
  creamGrad.addColorStop(0.5, "#d8c8a8");
  creamGrad.addColorStop(1, "#c8b894");
  ctx.fillStyle = creamGrad;
  ctx.fillRect(256, utilY, 256, 128);
  ctx.strokeStyle = "rgba(90,70,40,0.35)";
  ctx.lineWidth = 1;
  for (let y = utilY + 14; y < utilY + 116; y += 2.5) {
    ctx.beginPath();
    ctx.moveTo(258, y);
    ctx.lineTo(510, y);
    ctx.stroke();
  }
  const gutter = ctx.createLinearGradient(256, 0, 360, 0);
  gutter.addColorStop(0, "rgba(28,18,8,0.55)");
  gutter.addColorStop(1, "rgba(28,18,8,0)");
  ctx.fillStyle = gutter;
  ctx.fillRect(256, utilY, 100, 128);
  ctx.fillStyle = "#2a1c12";
  ctx.fillRect(256, utilY + 4, 256, 7);
  ctx.fillRect(256, utilY + 117, 256, 7);

  const patch = (x: number, y: number) => ({
    u0: (x + 3) / ATLAS,
    u1: (x + 253) / ATLAS,
    v0: 1 - (y + 125) / ATLAS,
    v1: 1 - (y + 3) / ATLAS,
  });

  return {
    texture: toTexture(c, 12),
    cells,
    white: patch(0, utilY),
    cream: patch(256, utilY),
  };
}

/* ------------------------------------------------------------- board ---- */

export function makeBoard(book: LibraryBookData) {
  const W = 256
  const H = 256
  const { c, ctx } = canvas2d(W, H)
  const clothColor = shade(book.coverColor ?? book.color, -0.42)

  const base = ctx.createLinearGradient(0, 0, W, H)
  base.addColorStop(0, shade(clothColor, 0.08))
  base.addColorStop(0.42, clothColor)
  base.addColorStop(1, shade(clothColor, -0.16))
  ctx.fillStyle = base
  ctx.fillRect(0, 0, W, H)

  // woven cloth threads
  ctx.globalAlpha = 0.06
  for (let y = 0; y < H; y += 2) {
    ctx.fillStyle = y % 4 === 0 ? '#000000' : '#ffffff'
    ctx.fillRect(0, y, W, 1)
  }
  ctx.globalAlpha = 0.045
  for (let x = 0; x < W; x += 2) {
    ctx.fillStyle = x % 4 === 0 ? '#000000' : '#ffffff'
    ctx.fillRect(x, 0, 1, H)
  }
  ctx.globalAlpha = 1

  speckle(ctx, W, H, 1500, ['#000000', '#ffffff'], 0.9, 0.05)

  // rubbed, darkened edges where a board wears
  const rubs = [
    [0, 0, 22, 0, 0, 0, 22, H, 0.22],
    [W, 0, W - 22, 0, W - 22, 0, 22, H, 0.22],
    [0, H, 0, H - 22, 0, H - 22, W, 22, 0.24],
  ]
  for (const r of rubs) {
    const g = ctx.createLinearGradient(r[0], r[1], r[2], r[3])
    g.addColorStop(0, `rgba(0,0,0,${r[8]})`)
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.fillRect(r[4], r[5], r[6], r[7])
  }

  const sheen = ctx.createLinearGradient(0, 0, W * 0.7, H)
  sheen.addColorStop(0, 'rgba(255,238,208,0.1)')
  sheen.addColorStop(0.45, 'rgba(255,238,208,0)')
  ctx.fillStyle = sheen
  ctx.fillRect(0, 0, W, H)

  return toTexture(c)
}
