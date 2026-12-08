import { RepeatWrapping, type CanvasTexture } from "three";
import { canvas, finish } from "../canvasTextures";

/**
 * The entrance hall's drawn surfaces (§3.3): fluting for the columns, coffers for
 * the rotunda's dome, its inscription, and the marble runner down the aisle.
 * Procedural, cached, never disposed (one hall, a few small textures).
 */

const SERIF = 'Georgia, "Times New Roman", serif';
const cache = new Map<string, CanvasTexture>();
const once = (key: string, make: () => CanvasTexture) => {
  let t = cache.get(key);
  if (!t) {
    t = make();
    cache.set(key, t);
  }
  return t;
};

/** A bump map of vertical flutes, wrapped round a column (24 flutes). */
export function flutingTexture(): CanvasTexture {
  return once("fluting", () => {
    const [c, g] = canvas(512, 8);
    const n = 24;
    const w = 512 / n;
    for (let i = 0; i < n; i++) {
      const grad = g.createLinearGradient(i * w, 0, (i + 1) * w, 0);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.12, "#9a9a9a");
      grad.addColorStop(0.5, "#202020");
      grad.addColorStop(0.88, "#9a9a9a");
      grad.addColorStop(1, "#ffffff");
      g.fillStyle = grad;
      g.fillRect(i * w, 0, w, 8);
    }
    const t = finish(c);
    t.wrapS = t.wrapT = RepeatWrapping;
    return t;
  });
}

/** Rows of square coffers, shrinking toward the crown as the dome closes in. */
export function cofferTexture(): CanvasTexture {
  return once("coffers", () => {
    const cols = 28;
    const rows = 5;
    const [c, g] = canvas(2048, 512);
    const W = c.width;
    const H = c.height;
    g.fillStyle = "#e7e0d0";
    g.fillRect(0, 0, W, H);
    const cw = W / cols;
    const rh = H / rows;
    for (let r = 0; r < rows; r++) {
      for (let k = 0; k < cols; k++) {
        const x = k * cw;
        const y = r * rh;
        const inset = cw * 0.12;
        // stepped recess: three nested squares, darker inward
        const steps = ["#d3cab6", "#c4bba6", "#b5ab95"];
        steps.forEach((col, s) => {
          const d = inset + s * cw * 0.08;
          g.fillStyle = col;
          g.fillRect(x + d, y + d * (rh / cw), cw - 2 * d, rh - 2 * d * (rh / cw));
        });
        // a gilt rosette in each
        g.fillStyle = "#c9a95c";
        g.beginPath();
        g.arc(x + cw / 2, y + rh / 2, cw * 0.07, 0, Math.PI * 2);
        g.fill();
      }
    }
    return finish(c);
  });
}

/** The inscription that runs round the rotunda's drum. */
export function inscriptionTexture(): CanvasTexture {
  return once("inscription", () => {
    const [c, g] = canvas(4096, 128);
    g.fillStyle = "#e9e2d2";
    g.fillRect(0, 0, 4096, 128);
    g.fillStyle = "#c9a95c";
    g.fillRect(0, 6, 4096, 4);
    g.fillRect(0, 118, 4096, 4);
    g.fillStyle = "#8c7548";
    g.font = `600 74px ${SERIF}`;
    g.textBaseline = "middle";
    g.textAlign = "center";
    const phrase = "THE LIBRARY OF BABEL  ·  ";
    const n = 2;
    for (let i = 0; i < n; i++) {
      g.save();
      g.letterSpacing = "18px";
      g.fillText(phrase, (4096 / n) * (i + 0.5), 66);
      g.restore();
    }
    const t = finish(c);
    t.wrapS = RepeatWrapping;
    return t;
  });
}

/** The aisle's runner: verde antico between brass fillets, repeating along it. */
export function runnerTexture(): CanvasTexture {
  return once("runner", () => {
    const [c, g] = canvas(256, 256);
    g.fillStyle = "#4d5c56";
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `rgba(${i % 2 ? 230 : 20},${i % 2 ? 236 : 30},${i % 2 ? 230 : 26},0.06)`;
      g.beginPath();
      g.arc((i * 97) % 256, (i * 173) % 256, 10 + ((i * 13) % 30), 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = "#e9e3d6";
    g.fillRect(0, 0, 22, 256);
    g.fillRect(234, 0, 22, 256);
    g.fillStyle = "#b8924a";
    g.fillRect(22, 0, 5, 256);
    g.fillRect(229, 0, 5, 256);
    // a lozenge every repeat
    g.fillStyle = "#e1d7c0";
    g.beginPath();
    g.moveTo(128, 70);
    g.lineTo(178, 128);
    g.lineTo(128, 186);
    g.lineTo(78, 128);
    g.closePath();
    g.fill();
    const t = finish(c);
    t.wrapS = t.wrapT = RepeatWrapping;
    return t;
  });
}
