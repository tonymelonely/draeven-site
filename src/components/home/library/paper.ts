import * as THREE from "three";
import { SERIF, canvas2d, drawTracked, speckle, wrapTracked } from "./textures";
import type { LibraryBookData } from "./types";

/** Bump when page art changes so an already-open book rebuilds its textures. */
export const PAGE_REV = 5;

const PAGE_W = 640;
const PAGE_H = 980;
const SCALE = 1.75;

const INNER = 96;
const OUTER = 88;
const TOP = 96;
const BOTTOM = 100;

function texture(canvas: HTMLCanvasElement, aniso = 8) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  t.needsUpdate = true;
  return t;
}

function mirrorCanvas(src: HTMLCanvasElement) {
  const { c, ctx } = canvas2d(src.width, src.height);
  ctx.translate(src.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(src, 0, 0);
  return c;
}

function mix(a: string, b: string, t: number) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const c = (k: number) =>
    Math.round(((pa >> k) & 255) * (1 - t) + ((pb >> k) & 255) * t);
  return `rgb(${c(16)},${c(8)},${c(0)})`;
}

function paperBase(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  gutterOnLeft: boolean
) {
  const base = ctx.createLinearGradient(0, 0, W * 0.35, H);
  base.addColorStop(0, "#e4d7c2");
  base.addColorStop(0.45, "#dccdb4");
  base.addColorStop(1, "#d2c2a6");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, W, H);

  for (let i = 0; i < 24; i++) {
    const x = Math.random() * W;
    const y = Math.random() * H;
    const r = 60 + Math.random() * 190;
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, `rgba(150,120,74,${0.012 + Math.random() * 0.016})`);
    rg.addColorStop(1, "rgba(150,120,74,0)");
    ctx.fillStyle = rg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  ctx.lineWidth = 0.6;
  for (let i = 0; i < 1500; i++) {
    const x = Math.random() * W;
    const y = Math.random() * H;
    const len = 2 + Math.random() * 7;
    const a = Math.random() * Math.PI;
    ctx.strokeStyle =
      Math.random() > 0.5 ? "rgba(140,112,66,0.05)" : "rgba(255,253,246,0.07)";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
  }
  speckle(ctx, W, H, 2600, ["#8a6a3a", "#fffdf6"], 0.8, 0.035);

  const gw = W * 0.22;
  const gut = gutterOnLeft
    ? ctx.createLinearGradient(0, 0, gw, 0)
    : ctx.createLinearGradient(W, 0, W - gw, 0);
  gut.addColorStop(0, "rgba(40,24,8,0.62)");
  gut.addColorStop(0.08, "rgba(40,24,8,0.4)");
  gut.addColorStop(0.26, "rgba(40,24,8,0.14)");
  gut.addColorStop(0.6, "rgba(40,24,8,0.03)");
  gut.addColorStop(1, "rgba(40,24,8,0)");
  ctx.fillStyle = gut;
  ctx.fillRect(gutterOnLeft ? 0 : W - gw, 0, gw, H);
}

function titlePage(
  ctx: CanvasRenderingContext2D,
  book: LibraryBookData,
  left: number,
  right: number
) {
  const H = PAGE_H;
  const cx = (left + right) / 2;

  ctx.fillStyle = "#1f6f68";
  ctx.font = `700 18px Syne, sans-serif`;
  ctx.textAlign = "left";
  drawTracked(ctx, book.author.toUpperCase(), cx, 148, 3.2);

  // delicate ornament under author
  ctx.strokeStyle = "rgba(42,157,143,0.55)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx - 52, 168);
  ctx.lineTo(cx - 10, 168);
  ctx.moveTo(cx + 10, 168);
  ctx.lineTo(cx + 52, 168);
  ctx.stroke();
  ctx.fillStyle = "rgba(42,157,143,0.7)";
  ctx.beginPath();
  ctx.moveTo(cx, 164);
  ctx.lineTo(cx + 4, 168);
  ctx.lineTo(cx, 172);
  ctx.lineTo(cx - 4, 168);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#1a140e";
  let size = 58;
  let lines: string[] = [];
  for (let s = 58; s >= 28; s -= 2) {
    ctx.font = `700 ${s}px ${SERIF}`;
    const attempt = wrapTracked(ctx, book.title, right - left - 24, 1.5);
    if (attempt.length <= 3) {
      size = s;
      lines = attempt;
      break;
    }
  }
  ctx.font = `700 ${size}px ${SERIF}`;
  const lh = size * 1.3;
  let y = 252 - ((lines.length - 1) * lh) / 2;
  for (const line of lines) {
    drawTracked(ctx, line, cx, y, 1.5);
    y += lh;
  }

  ctx.fillStyle = "#1c140e";
  ctx.font = `500 28px ${SERIF}`;
  ctx.textAlign = "left";
  const bodyLines = wrapTracked(ctx, book.body || "", right - left - 8, 0);
  y += 56;
  for (const line of bodyLines.slice(0, 8)) {
    ctx.fillText(line, left, y);
    y += 42;
  }

  ctx.fillStyle = "rgba(40,35,28,0.42)";
  ctx.font = `500 12px ${SERIF}`;
  drawTracked(ctx, "— 1 —", cx, H - 48, 1);
}

function codePage(
  ctx: CanvasRenderingContext2D,
  book: LibraryBookData,
  left: number,
  right: number
) {
  const H = PAGE_H;
  const cx = (left + right) / 2;
  const code = (book.code || "").replace(/\t/g, "  ").split("\n").slice(0, 16);

  ctx.fillStyle = "#1f6f68";
  ctx.font = `700 18px Syne, sans-serif`;
  ctx.textAlign = "left";
  drawTracked(ctx, (book.filename || "bot.ts").toUpperCase(), cx, 148, 3.2);

  ctx.font = `500 26px ui-monospace, Menlo, monospace`;
  ctx.textAlign = "left";
  let y = 230;
  code.forEach((line, i) => {
    ctx.fillStyle = "#8a7964";
    ctx.fillText(String(i + 1).padStart(2, " "), left, y);
    const clipped = line.length > 32 ? `${line.slice(0, 31)}…` : line;
    if (/^\s*(import|export|from|const|let|function|return|await)\b/.test(clipped)) {
      ctx.fillStyle = "#1a4a46";
    } else if (/["'`]/.test(clipped)) {
      ctx.fillStyle = "#6a4520";
    } else if (/\/\//.test(clipped)) {
      ctx.fillStyle = "#8a7964";
    } else {
      ctx.fillStyle = "#1a140e";
    }
    ctx.fillText(clipped, left + 52, y);
    y += 40;
  });

  ctx.fillStyle = "rgba(40,35,28,0.42)";
  ctx.font = `500 12px ${SERIF}`;
  drawTracked(ctx, "— 2 —", cx, H - 48, 1);
}

function pageCanvas(
  book: LibraryBookData,
  kind: "title" | "code",
  side: "left" | "right"
) {
  const W = PAGE_W;
  const H = PAGE_H;
  const { c, ctx } = canvas2d(W * SCALE, H * SCALE);
  ctx.scale(SCALE, SCALE);

  const left = side === "left" ? OUTER : INNER;
  const right = W - (side === "left" ? INNER : OUTER);

  paperBase(ctx, W, H, side !== "left");
  if (kind === "title") titlePage(ctx, book, left, right);
  else codePage(ctx, book, left, right);
  return c;
}

const pageCache = new Map<string, THREE.Texture>();

export function makePage(
  book: LibraryBookData,
  kind: "title" | "code" = "title",
  side: "left" | "right" = "right"
) {
  const key = `${PAGE_REV}|${book.title}|${book.body?.slice(0, 48)}|${book.filename}|${book.code?.slice(0, 40)}|${kind}|${side}`;
  const hit = pageCache.get(key);
  if (hit) return hit;
  let canvas = pageCanvas(book, kind, side);
  if (side === "left") canvas = mirrorCanvas(canvas);
  const t = texture(canvas, 4);
  pageCache.set(key, t);
  if (pageCache.size > 16) pageCache.delete(pageCache.keys().next().value!);
  return t;
}

let edgeTex: THREE.Texture | null = null;

export function makePageEdges() {
  if (edgeTex) return edgeTex;

  const S = 128;
  const { c, ctx } = canvas2d(S, S);
  ctx.fillStyle = "#e0d2b4";
  ctx.fillRect(0, 0, S, S);

  const g = ctx.createLinearGradient(0, 0, 0, S);
  g.addColorStop(0, "rgba(88,66,38,0.5)");
  g.addColorStop(0.045, "rgba(88,66,38,0.0)");
  g.addColorStop(0.3, "rgba(255,250,238,0.09)");
  g.addColorStop(0.62, "rgba(120,96,58,0.1)");
  g.addColorStop(1, "rgba(88,66,38,0.34)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);

  for (let i = 0; i < 4; i++) {
    const y = ((i + 0.5) / 4) * S;
    ctx.strokeStyle = "rgba(96,72,42,0.16)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(S, y);
    ctx.stroke();
  }

  speckle(ctx, S, S, 1100, ["#8a6a3a", "#fffdf6"], 0.9, 0.05);

  const t = texture(c, 2);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  edgeTex = t;
  return t;
}

const endpaperCache = new Map<string, THREE.Texture>();

export function makeEndpaper(book: LibraryBookData) {
  const cached = endpaperCache.get(`v3|${book.color}`);
  if (cached) return cached;

  const W = 300;
  const H = 430;
  const { c, ctx } = canvas2d(W, H);

  const base = ctx.createLinearGradient(0, 0, W, H);
  base.addColorStop(0, mix(book.color, "#f3ead8", 0.86));
  base.addColorStop(0.5, mix(book.color, "#eadfc8", 0.82));
  base.addColorStop(1, mix(book.color, "#e2d4b8", 0.78));
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, W, H);

  for (let i = 0; i < 52; i++) {
    ctx.beginPath();
    const y0 = -20 + (i / 52) * (H + 40);
    ctx.moveTo(-10, y0);
    for (let x = -10; x <= W + 10; x += 8) {
      ctx.lineTo(
        x,
        y0 +
          Math.sin(x * 0.021 + i * 0.9) * (5 + Math.random() * 7) +
          Math.sin(x * 0.08 + i) * 1.6
      );
    }
    ctx.strokeStyle =
      i % 2 === 0
        ? `rgba(240,229,203,${0.06 + Math.random() * 0.07})`
        : `rgba(${Math.random() > 0.5 ? "26,18,12" : "150,120,74"},${0.04 + Math.random() * 0.05})`;
    ctx.lineWidth = 0.5 + Math.random() * 1.1;
    ctx.stroke();
  }

  speckle(ctx, W, H, 1200, ["#000000", "#ffffff"], 1.6, 0.05);

  const t = texture(c);
  endpaperCache.set(`v3|${book.color}`, t);
  return t;
}
