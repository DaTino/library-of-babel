import { RepeatWrapping, type CanvasTexture } from "three";
import { canvas, finish } from "../canvasTextures";

/**
 * Procedural textures for the service passage and boiler room (§2.8) — drawn on
 * a canvas, nothing to source or license. Shared and never disposed (tiny).
 */

/** Deterministic noise so the textures look the same every visit. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Soot-darkened brick, tiling 2 m × 1 m per repeat. */
function brickTexture(): CanvasTexture {
  const [c, g] = canvas(512, 256);
  const r = rng(7);
  g.fillStyle = "#2b211b"; // mortar
  g.fillRect(0, 0, 512, 256);
  const rows = 8;
  const bh = 256 / rows;
  for (let row = 0; row < rows; row++) {
    const offset = row % 2 ? 32 : 0;
    for (let x = -64 + offset; x < 512; x += 64) {
      const tone = 0.7 + r() * 0.4;
      const red = Math.round(104 * tone);
      const green = Math.round(70 * tone);
      const blue = Math.round(58 * tone);
      g.fillStyle = `rgb(${red},${green},${blue})`;
      g.fillRect(x + 2, row * bh + 2, 60, bh - 4);
      // pitting and grime
      for (let k = 0; k < 6; k++) {
        g.fillStyle = `rgba(0,0,0,${0.08 + r() * 0.12})`;
        g.fillRect(x + 2 + r() * 56, row * bh + 2 + r() * (bh - 6), 2 + r() * 5, 1 + r() * 3);
      }
    }
  }
  // damp streaks running down
  for (let k = 0; k < 14; k++) {
    const x = r() * 512;
    const grad = g.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, "rgba(10,14,10,0)");
    grad.addColorStop(0.5, `rgba(10,14,10,${0.15 + r() * 0.2})`);
    grad.addColorStop(1, "rgba(10,14,10,0.35)");
    g.fillStyle = grad;
    g.fillRect(x, r() * 80, 3 + r() * 10, 256);
  }
  const t = finish(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

/** Stained concrete, 2 m per repeat. */
function concreteTexture(seed: number, base: string): CanvasTexture {
  const [c, g] = canvas(256, 256);
  const r = rng(seed);
  g.fillStyle = base;
  g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 1400; k++) {
    const v = r();
    g.fillStyle = v > 0.5 ? `rgba(255,255,255,${r() * 0.05})` : `rgba(0,0,0,${r() * 0.12})`;
    g.fillRect(r() * 256, r() * 256, 1 + r() * 3, 1 + r() * 3);
  }
  for (let k = 0; k < 5; k++) {
    const x = r() * 256;
    const y = r() * 256;
    const rad = 20 + r() * 50;
    const grad = g.createRadialGradient(x, y, 0, x, y, rad);
    grad.addColorStop(0, `rgba(0,0,0,${0.2 + r() * 0.2})`);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grad;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  const t = finish(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

/** The stencilled warning on the steel door. */
function doorSignTexture(): CanvasTexture {
  const [c, g] = canvas(512, 900);
  const r = rng(11);
  // rusted steel
  g.fillStyle = "#4a4036";
  g.fillRect(0, 0, 512, 900);
  for (let k = 0; k < 900; k++) {
    g.fillStyle = r() > 0.6 ? `rgba(120,60,25,${r() * 0.25})` : `rgba(0,0,0,${r() * 0.15})`;
    g.fillRect(r() * 512, r() * 900, 2 + r() * 8, 2 + r() * 8);
  }
  // rivets
  g.fillStyle = "rgba(20,16,12,0.8)";
  for (const y of [30, 870])
    for (let x = 30; x < 512; x += 64) {
      g.beginPath();
      g.arc(x, y, 7, 0, Math.PI * 2);
      g.fill();
    }
  // stencil
  g.fillStyle = "rgba(205,190,150,0.85)";
  g.textAlign = "center";
  g.font = "700 70px Impact, 'Arial Black', sans-serif";
  g.fillText("STAFF ONLY", 256, 330);
  g.font = "700 56px Impact, 'Arial Black', sans-serif";
  g.fillText("BOILER ROOM", 256, 410);
  g.fillStyle = "rgba(170,40,30,0.85)";
  g.fillRect(70, 450, 372, 70);
  g.fillStyle = "rgba(230,220,200,0.9)";
  g.font = "700 40px Impact, 'Arial Black', sans-serif";
  g.fillText("NO ADMITTANCE", 256, 500);
  return finish(c);
}

/** A pressure gauge's face, the needle well into the red. */
function gaugeTexture(): CanvasTexture {
  const [c, g] = canvas(256, 256);
  g.fillStyle = "#d9cfb5";
  g.beginPath();
  g.arc(128, 128, 120, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "#2b2520";
  g.lineWidth = 10;
  g.stroke();
  g.lineWidth = 3;
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * (0.75 + i * 0.15);
    g.beginPath();
    g.moveTo(128 + Math.cos(a) * 90, 128 + Math.sin(a) * 90);
    g.lineTo(128 + Math.cos(a) * 105, 128 + Math.sin(a) * 105);
    g.stroke();
  }
  g.strokeStyle = "#a3271c";
  g.lineWidth = 9;
  g.beginPath();
  g.arc(128, 128, 98, Math.PI * 1.95, Math.PI * 2.25);
  g.stroke();
  g.strokeStyle = "#111";
  g.lineWidth = 5;
  const a = Math.PI * 2.18;
  g.beginPath();
  g.moveTo(128, 128);
  g.lineTo(128 + Math.cos(a) * 95, 128 + Math.sin(a) * 95);
  g.stroke();
  g.fillStyle = "#2b2520";
  g.font = "600 22px Georgia, serif";
  g.textAlign = "center";
  g.fillText("lbs / in²", 128, 185);
  return finish(c);
}

/** A chalked magic circle on the floor: rings, a seven-pointed star, glyphs. */
function chalkCircleTexture(): CanvasTexture {
  const [c, g] = canvas(1024, 1024);
  const r = rng(23);
  g.clearRect(0, 0, 1024, 1024);
  g.strokeStyle = "rgba(235,230,215,0.85)";
  g.lineCap = "round";
  const ring = (rad: number, w: number) => {
    g.lineWidth = w;
    g.beginPath();
    for (let i = 0; i <= 90; i++) {
      const a = (i / 90) * Math.PI * 2;
      const wob = rad + (r() - 0.5) * 6;
      const x = 512 + Math.cos(a) * wob;
      const y = 512 + Math.sin(a) * wob;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
  };
  ring(480, 7);
  ring(420, 5);
  ring(150, 4);
  // heptagram
  g.lineWidth = 5;
  g.beginPath();
  for (let i = 0; i <= 7; i++) {
    const a = ((i * 3) / 7) * Math.PI * 2 - Math.PI / 2;
    const x = 512 + Math.cos(a) * 415;
    const y = 512 + Math.sin(a) * 415;
    if (i === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.stroke();
  // glyphs around the band between the outer rings
  g.fillStyle = "rgba(235,230,215,0.8)";
  g.font = "48px 'Segoe UI Symbol', 'Noto Sans Symbols', serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  const glyphs = "♄♃♂☉♀☿☽⊕△▽☿♁⚹⚸";
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    g.save();
    g.translate(512 + Math.cos(a) * 450, 512 + Math.sin(a) * 450);
    g.rotate(a + Math.PI / 2);
    g.fillText(glyphs[i % glyphs.length], 0, 0);
    g.restore();
  }
  // smudges where it has been walked through
  for (let k = 0; k < 10; k++) {
    g.globalCompositeOperation = "destination-out";
    const x = r() * 1024;
    const y = r() * 1024;
    const rad = 20 + r() * 50;
    const grad = g.createRadialGradient(x, y, 0, x, y, rad);
    grad.addColorStop(0, "rgba(0,0,0,0.7)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grad;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  g.globalCompositeOperation = "source-over";
  return finish(c);
}

let shared: {
  brick: CanvasTexture;
  floor: CanvasTexture;
  ceiling: CanvasTexture;
  doorSign: CanvasTexture;
  gauge: CanvasTexture;
  circle: CanvasTexture;
} | null = null;

export function passageTextures() {
  if (!shared)
    shared = {
      brick: brickTexture(),
      floor: concreteTexture(3, "#4d4840"),
      ceiling: concreteTexture(5, "#2a2723"),
      doorSign: doorSignTexture(),
      gauge: gaugeTexture(),
      circle: chalkCircleTexture(),
    };
  return shared;
}
