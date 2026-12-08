import type { CanvasTexture } from "three";
import { canvas, finish } from "../canvasTextures";

/**
 * The lift's drawn surfaces (§2.6): the platform's inlaid marble floor, the
 * bronze rosette on the underside of each ceiling hatch, and the console's
 * engraved brass plate. All procedural — nothing to source or license.
 */

const SERIF = 'Georgia, "Times New Roman", serif';
let platformTex: CanvasTexture | null = null;
let hatchTex: CanvasTexture | null = null;

/** Pale marble with a dark border band and an eight-point compass star. */
export function platformTexture(): CanvasTexture {
  if (platformTex) return platformTex;
  const S = 1024;
  const [c, g] = canvas(S, S);
  const m = S / 2;
  g.fillStyle = "#ece6da";
  g.fillRect(0, 0, S, S);
  // faint veining
  g.lineCap = "round";
  for (let i = 0; i < 18; i++) {
    g.strokeStyle = `rgba(90,84,96,${0.05 + ((i * 37) % 10) / 100})`;
    g.lineWidth = 1 + (i % 3);
    g.beginPath();
    let x = ((i * 211) % S) * 1.0;
    let y = ((i * 389) % S) * 1.0;
    g.moveTo(x, y);
    for (let k = 0; k < 4; k++) {
      x += (((i + k) * 97) % 300) - 120;
      y += (((i * k + 7) * 53) % 260) - 130;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  const ring = (r0: number, r1: number, color: string) => {
    g.beginPath();
    g.arc(m, m, r1, 0, Math.PI * 2);
    g.arc(m, m, r0, 0, Math.PI * 2, true);
    g.fillStyle = color;
    g.fill();
  };
  ring(m * 0.9, m * 0.985, "#3d4a46"); // verde antico border
  ring(m * 0.875, m * 0.9, "#b8924a"); // brass fillet
  ring(m * 0.985, m, "#b8924a");
  // the star: eight long points (alternating tones) and eight short ones
  const point = (a: number, len: number, half: number, light: string, dark: string) => {
    const tip = [m + Math.cos(a) * len, m + Math.sin(a) * len];
    const l = [m + Math.cos(a - Math.PI / 2) * half, m + Math.sin(a - Math.PI / 2) * half];
    const r = [m + Math.cos(a + Math.PI / 2) * half, m + Math.sin(a + Math.PI / 2) * half];
    g.fillStyle = light;
    g.beginPath();
    g.moveTo(m, m);
    g.lineTo(l[0], l[1]);
    g.lineTo(tip[0], tip[1]);
    g.closePath();
    g.fill();
    g.fillStyle = dark;
    g.beginPath();
    g.moveTo(m, m);
    g.lineTo(r[0], r[1]);
    g.lineTo(tip[0], tip[1]);
    g.closePath();
    g.fill();
  };
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    point(a, m * 0.6, m * 0.09, "#cbbf9f", "#9e8f6c");
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    point(a, m * 0.84, m * 0.12, i % 2 ? "#d6c79c" : "#e9dfc4", i % 2 ? "#5b6b64" : "#8c7a52");
  }
  ring(0, m * 0.12, "#b8924a");
  ring(0, m * 0.085, "#3d4a46");
  platformTex = finish(c);
  return platformTex;
}

/** A bronze ceiling rosette: concentric mouldings and sixteen petals. */
export function hatchTexture(): CanvasTexture {
  if (hatchTex) return hatchTex;
  const S = 512;
  const [c, g] = canvas(S, S);
  const m = S / 2;
  g.fillStyle = "#6e5630";
  g.fillRect(0, 0, S, S);
  const grad = g.createRadialGradient(m, m, 0, m, m, m);
  grad.addColorStop(0, "#b8924a");
  grad.addColorStop(0.55, "#8a6c38");
  grad.addColorStop(1, "#5a4526");
  g.fillStyle = grad;
  g.beginPath();
  g.arc(m, m, m, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "rgba(255,226,160,0.55)";
  for (const r of [0.96, 0.82, 0.8, 0.36, 0.34]) {
    g.lineWidth = r > 0.9 ? 6 : 3;
    g.beginPath();
    g.arc(m, m, m * r, 0, Math.PI * 2);
    g.stroke();
  }
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    g.save();
    g.translate(m, m);
    g.rotate(a);
    const petal = g.createLinearGradient(m * 0.38, 0, m * 0.78, 0);
    petal.addColorStop(0, "#d9b46a");
    petal.addColorStop(1, "#7a5e30");
    g.fillStyle = petal;
    g.beginPath();
    g.moveTo(m * 0.38, 0);
    g.quadraticCurveTo(m * 0.58, -m * 0.1, m * 0.78, 0);
    g.quadraticCurveTo(m * 0.58, m * 0.1, m * 0.38, 0);
    g.fill();
    g.restore();
  }
  g.fillStyle = "#d9b46a";
  g.beginPath();
  g.arc(m, m, m * 0.12, 0, Math.PI * 2);
  g.fill();
  // the seam the two leaves part along
  g.fillStyle = "rgba(20,14,6,0.8)";
  g.fillRect(m - 2, 0, 4, S);
  hatchTex = finish(c);
  return hatchTex;
}

/** The console's brass plate: a row per stop, top floor first, each with a
 *  ring for its button and the stop's name engraved beside it. */
export function consoleTexture(names: string[], width: number, height: number): CanvasTexture {
  const ppu = 900;
  const [c, g] = canvas(Math.round(width * ppu), Math.round(height * ppu));
  const W = c.width;
  const H = c.height;
  const grad = g.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, "#c9a45c");
  grad.addColorStop(0.5, "#a98642");
  grad.addColorStop(1, "#c3a058");
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
  g.strokeStyle = "rgba(60,40,10,0.7)";
  g.lineWidth = W * 0.012;
  g.strokeRect(W * 0.03, H * 0.03, W * 0.94, H * 0.94);
  g.fillStyle = "#3a2a12";
  g.textBaseline = "middle";
  g.font = `600 ${Math.round(H * 0.075)}px ${SERIF}`;
  g.textAlign = "center";
  g.fillText("THE LIFT", W / 2, H * 0.12);
  const top = 0.24;
  const step = (0.94 - top) / names.length;
  g.textAlign = "left";
  g.font = `${Math.round(H * 0.075)}px ${SERIF}`;
  names.forEach((name, i) => {
    const y = H * (top + step * (i + 0.5));
    g.strokeStyle = "rgba(50,34,8,0.8)";
    g.lineWidth = W * 0.008;
    g.beginPath();
    g.arc(W * 0.15, y, H * 0.05, 0, Math.PI * 2);
    g.stroke();
    g.fillText(name, W * 0.26, y);
  });
  return finish(c);
}

/** Where row `i` of `n` sits on the console plate, from its centre (fraction of
 *  the plate's height; +up). Matches consoleTexture's layout. */
export function consoleRowY(i: number, n: number): number {
  const top = 0.24;
  const step = (0.94 - top) / n;
  return 0.5 - (top + step * (i + 0.5));
}
