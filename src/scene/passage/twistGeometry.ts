import {
  BufferGeometry,
  CatmullRomCurve3,
  Float32BufferAttribute,
  TubeGeometry,
  Vector3,
} from "three";
import { TWIST, TWIST_WALL_U, twistAt } from "../../geometry/passage";

/**
 * The twisted stretch of the service passage's long corridor (§2.8): its square
 * section turned about the corridor's axis by `twistAt(x)`. Built from strips of
 * cross-sections, so the turn is smooth; UVs are those of the untwisted
 * corridor (floor in metres, brick 2 m × 1 m), so the textures run straight on
 * from the plain walls at either end.
 */

const SEGMENTS = 160;

/** Turn a point given relative to the axis (dy, dz) by θ about +X. */
function turn(dy: number, dz: number, theta: number): [number, number] {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  return [TWIST.y + dy * c - dz * s, TWIST.z + dy * s + dz * c];
}

export type TwistFace = "floor" | "ceiling" | "north" | "south";

/** One face of the twisted stretch as a strip along x. */
export function twistFaceGeometry(face: TwistFace): BufferGeometry {
  const h = TWIST.half;
  // The face's two edges in the section, relative to the axis (dy, dz).
  const edges: [[number, number], [number, number]] =
    face === "floor"
      ? [
          [-h, -h],
          [-h, h],
        ]
      : face === "ceiling"
        ? [
            [h, -h],
            [h, h],
          ]
        : face === "north"
          ? [
              [-h, h],
              [h, h],
            ]
          : [
              [-h, -h],
              [h, -h],
            ];
  const pos: number[] = [];
  const uv: number[] = [];
  for (let i = 0; i <= SEGMENTS; i++) {
    const x = TWIST.x0 + ((TWIST.x1 - TWIST.x0) * i) / SEGMENTS;
    const theta = twistAt(x);
    for (const [dy, dz] of edges) {
      const [y, z] = turn(dy, dz, theta);
      pos.push(x, y, z);
      if (face === "floor" || face === "ceiling") uv.push(x, -(TWIST.z + dz));
      else uv.push(TWIST_WALL_U[face](x), TWIST.y + dy);
    }
  }
  const index: number[] = [];
  for (let i = 0; i < SEGMENTS; i++) {
    const a = i * 2;
    index.push(a, a + 2, a + 3, a, a + 3, a + 1);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return g;
}

/** A pipe run along the twisted stretch at (dy, dz) from the axis, turning with
 *  it; it meets the plain runs either end of the stretch. */
export function twistPipeGeometry(dy: number, dz: number, radius: number): TubeGeometry {
  const pts: Vector3[] = [];
  const n = 64;
  for (let i = 0; i <= n; i++) {
    const x = TWIST.x0 + ((TWIST.x1 - TWIST.x0) * i) / n;
    const [y, z] = turn(dy, dz, twistAt(x));
    pts.push(new Vector3(x, y, z));
  }
  return new TubeGeometry(new CatmullRomCurve3(pts), 220, radius, 8, false);
}

/** A bulb's pool of light on the twisted floor, centred at x: a short strip of
 *  the floor itself, just proud of it (a flat plane would cut through it). UVs
 *  span 0–1 for the glow texture. */
export function twistPoolGeometry(x: number, length: number): BufferGeometry {
  const h = TWIST.half;
  const n = 16;
  const across = 6;
  const pos: number[] = [];
  const uv: number[] = [];
  for (let i = 0; i <= n; i++) {
    const px = x - length / 2 + (length * i) / n;
    const theta = twistAt(px);
    for (let j = 0; j <= across; j++) {
      const dz = -h + (2 * h * j) / across;
      const [y, z] = turn(-h + 0.015, dz, theta);
      pos.push(px, y, z);
      uv.push(i / n, j / across);
    }
  }
  const index: number[] = [];
  const row = across + 1;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < across; j++) {
      const a = i * row + j;
      index.push(a, a + row, a + row + 1, a, a + row + 1, a + 1);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return g;
}

/** The group transform that turns something authored in the plain corridor at
 *  x to where the twist carries it: rotation θ about the axis. */
export function twistAbout(x: number): {
  position: [number, number, number];
  rotationX: number;
  inner: [number, number, number];
} {
  return {
    position: [0, TWIST.y, TWIST.z],
    rotationX: twistAt(x),
    inner: [0, -TWIST.y, -TWIST.z],
  };
}
