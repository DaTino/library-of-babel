import {
  BoxGeometry,
  BufferGeometry,
  CatmullRomCurve3,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Matrix4,
  Path,
  Quaternion,
  Shape,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * Procedural dinosaur skeletons for the entrance hall (§3.3) — built from simple
 * bone shapes (vertebrae, ribs, limb bones, a skull with its openings cut
 * through), merged into one mesh each. No models to source or license; drawn
 * after the published proportions of the animals, as a museum's mounted cast
 * would be.
 *
 * Skeleton frame: x forward (toward the head), y up, z to the animal's left,
 * the origin on the ground under the hips.
 */

const UP = new Vector3(0, 1, 0);
const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const v = (x: number, y: number, z = 0) => new Vector3(x, y, z);

/** Collects bone pieces as plain triangle soup (position + normal) and merges them. */
class Bones {
  private parts: BufferGeometry[] = [];

  add(g: BufferGeometry, m?: Matrix4) {
    if (m) g.applyMatrix4(m);
    const flat = g.index ? g.toNonIndexed() : g;
    if (flat !== g) g.dispose();
    for (const name of Object.keys(flat.attributes))
      if (name !== "position" && name !== "normal") flat.deleteAttribute(name);
    flat.clearGroups();
    this.parts.push(flat);
  }

  /** A tapered bone from a to b, with rounded knobs at its ends. */
  bone(a: Vector3, b: Vector3, r0: number, r1 = r0, knobs = true) {
    const dir = b.clone().sub(a);
    const len = dir.length();
    if (len < 1e-4) return;
    const q = new Quaternion().setFromUnitVectors(UP, dir.clone().normalize());
    const m = new Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, v(1, 1, 1).setScalar(1));
    this.add(new CylinderGeometry(r1, r0, len, 8, 1), m);
    if (knobs) {
      this.ball(a, r0 * 1.3);
      this.ball(b, r1 * 1.3);
    }
  }

  ball(c: Vector3, r: number) {
    this.add(new SphereGeometry(r, 8, 6), new Matrix4().makeTranslation(c.x, c.y, c.z));
  }

  /** An ellipsoid (pelvis blades, shoulder blades), oriented by a basis. */
  plate(c: Vector3, size: [number, number, number], basis?: Matrix4) {
    const m = new Matrix4().makeScale(...size);
    if (basis) m.premultiply(basis);
    m.premultiply(new Matrix4().makeTranslation(c.x, c.y, c.z));
    this.add(new SphereGeometry(1, 12, 8), m);
  }

  box(c: Vector3, size: [number, number, number], basis: Matrix4) {
    const m = new Matrix4().makeTranslation(c.x, c.y, c.z).multiply(basis);
    this.add(new BoxGeometry(...size), m);
  }

  tube(points: Vector3[], r: number, segments = 10) {
    this.add(new TubeGeometry(new CatmullRomCurve3(points), segments, r, 5, false));
  }

  /** A claw or tooth: a cone from its base `a` to its tip `b`. */
  spike(a: Vector3, b: Vector3, r: number) {
    const dir = b.clone().sub(a);
    const len = dir.length();
    const q = new Quaternion().setFromUnitVectors(UP, dir.clone().normalize());
    const m = new Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, v(1, 1, 1));
    this.add(new ConeGeometry(r, len, 6), m);
  }

  build(): BufferGeometry {
    const g = mergeGeometries(this.parts)!;
    this.parts.forEach((p) => p.dispose());
    this.parts = [];
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }
}

interface SpineSpec {
  /** Sagittal control points, head end first (x forward, y up). */
  points: [number, number][];
  /** Metres between vertebrae at u (0 at the skull → 1 at the tail tip). */
  spacing: (u: number) => number;
  centrum: (u: number) => number;
  neuralSpine: (u: number) => number;
  /** Dorsal region (ribs), sacrum, and where the tail's chevrons begin. */
  ribs: [number, number];
  ribDepth: (u: number) => number;
  ribWidth: (u: number) => number;
  sacrum: [number, number];
  chevron: (u: number) => number;
  /** Long thin cervical ribs under the neck (sauropods). */
  cervicalRibs?: number;
  gastralia?: boolean;
}

interface Frame3 {
  P: Vector3;
  T: Vector3; // along the spine, toward the tail
  U: Vector3; // up, square to T
  S: Vector3; // to the left
}

function frameAt(curve: CatmullRomCurve3, u: number): Frame3 {
  const P = curve.getPointAt(u);
  const T = curve.getTangentAt(u).normalize();
  const U = UP.clone().addScaledVector(T, -UP.dot(T)).normalize();
  const S = new Vector3().crossVectors(T, U).normalize();
  return { P, T, U, S };
}

/** The backbone: vertebrae with their spines and processes, ribs, chevrons. */
function spine(b: Bones, spec: SpineSpec): CatmullRomCurve3 {
  const curve = new CatmullRomCurve3(spec.points.map(([x, y]) => v(x, y)), false, "centripetal");
  const L = curve.getLength();
  let u = spec.spacing(0) / L / 2;
  while (u < 1) {
    const { P, T, U, S } = frameAt(curve, u);
    const step = spec.spacing(u);
    const c = spec.centrum(u);
    const centrumBasis = new Matrix4().makeBasis(S, T, U);
    // centrum, along the spine
    b.add(
      new CylinderGeometry(c, c * 0.92, step * 0.78, 8),
      new Matrix4().makeTranslation(P.x, P.y, P.z).multiply(centrumBasis),
    );
    const spineBasis = new Matrix4().makeBasis(S, U, T.clone().negate());
    const h = spec.neuralSpine(u);
    if (h > 0.01) {
      const tip = P.clone().addScaledVector(U, c + h / 2).addScaledVector(T, h * 0.15);
      b.box(tip, [Math.max(0.025, c * 0.35), h, step * 0.55], spineBasis);
    }
    // transverse processes over the back and the base of the tail
    if (u > spec.ribs[0] && u < spec.sacrum[1] + 0.06) {
      b.box(P.clone().addScaledVector(U, c * 0.5), [c * 2 + 0.2, 0.04, step * 0.4], spineBasis);
    }
    // ribs
    if (u >= spec.ribs[0] && u <= spec.ribs[1]) {
      const D = spec.ribDepth(u);
      const W = spec.ribWidth(u);
      for (const side of [-1, 1]) {
        const s = S.clone().multiplyScalar(side);
        const pt = (w: number, d: number, back: number) =>
          P.clone().addScaledVector(s, w).addScaledVector(U, -d).addScaledVector(T, back);
        b.tube(
          [pt(c * 1.1, -c * 0.5, 0), pt(W * 0.85, D * 0.12, D * 0.05), pt(W, D * 0.5, D * 0.14), pt(W * 0.6, D * 0.93, D * 0.2)],
          Math.max(0.018, c * 0.28),
        );
      }
      if (spec.gastralia) {
        const pt = (w: number, d: number, back: number) =>
          P.clone().addScaledVector(S, w).addScaledVector(U, -d).addScaledVector(T, back);
        b.tube([pt(-W * 0.55, D * 0.95, 0.2), pt(0, D * 1.02, 0.32), pt(W * 0.55, D * 0.95, 0.2)], 0.012, 6);
      }
    }
    // chevrons under the tail
    const ch = spec.chevron(u);
    if (ch > 0.01) {
      b.box(P.clone().addScaledVector(U, -(c + ch / 2)).addScaledVector(T, ch * 0.2), [0.03, ch, step * 0.35], spineBasis);
    }
    // cervical ribs: thin rods running back under the neck
    if (spec.cervicalRibs && u < spec.cervicalRibs) {
      for (const side of [-1, 1]) {
        const a = P.clone().addScaledVector(U, -c * 0.7).addScaledVector(S, side * c * 0.9);
        b.bone(a, a.clone().addScaledVector(T, step * 1.6).addScaledVector(U, -0.04), c * 0.16, c * 0.05, false);
      }
    }
    u += step / L;
  }
  return curve;
}

/** A chain of limb bones through the joints, thinning toward the foot. */
function limb(b: Bones, joints: Vector3[], radii: number[]) {
  for (let i = 1; i < joints.length; i++) b.bone(joints[i - 1], joints[i], radii[i - 1], radii[i]);
}

/** Toes from a foot's base: each a short chain ending in a claw. */
function toes(b: Bones, base: Vector3, tips: Vector3[], r: number, claw = true) {
  for (const tip of tips) {
    const mid = base.clone().lerp(tip, 0.55).add(v(0, 0.05, 0));
    b.bone(base, mid, r, r * 0.8);
    b.bone(mid, tip, r * 0.8, r * 0.6);
    if (claw) b.spike(tip, tip.clone().add(tip.clone().sub(mid).setY(0).normalize().multiplyScalar(r * 3)).setY(0.01), r * 0.7);
  }
}

interface SkullSpec {
  outline: [number, number][];
  holes: { c: [number, number]; r: [number, number] }[];
  /** Width of the skull across, at profile x (0 at the back). */
  width: (x: number) => number;
}

/** An extruded side profile with its openings cut through, narrowed toward the snout. */
function skullGeometry(spec: SkullSpec): BufferGeometry {
  const shape = new Shape();
  spec.outline.forEach(([x, y], i) => (i === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y)));
  shape.closePath();
  for (const h of spec.holes) {
    const p = new Path();
    p.absellipse(h.c[0], h.c[1], h.r[0], h.r[1], 0, Math.PI * 2, true, 0);
    shape.holes.push(p);
  }
  const g = new ExtrudeGeometry(shape, {
    depth: 1,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.012,
    bevelSegments: 1,
    curveSegments: 10,
  });
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    pos.setZ(i, (pos.getZ(i) - 0.5) * spec.width(x));
  }
  g.computeVertexNormals();
  return g;
}

/** One side of a lower jaw: a thin plate with its fenestra. */
function ramusGeometry(outline: [number, number][], hole: { c: [number, number]; r: [number, number] }) {
  const shape = new Shape();
  outline.forEach(([x, y], i) => (i === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y)));
  shape.closePath();
  const p = new Path();
  p.absellipse(hole.c[0], hole.c[1], hole.r[0], hole.r[1], 0, Math.PI * 2, true, 0);
  shape.holes.push(p);
  const g = new ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: false, curveSegments: 8 });
  g.translate(0, 0, -0.025);
  return g;
}

/** Place skull parts: profile origin at `at`, pitched (about z) and turned (about y). */
function headMatrix(at: Vector3, pitch: number, yaw: number): Matrix4 {
  return new Matrix4()
    .makeTranslation(at.x, at.y, at.z)
    .multiply(new Matrix4().makeRotationY(yaw))
    .multiply(new Matrix4().makeRotationZ(pitch));
}

function teeth(
  b: Bones,
  m: Matrix4,
  x0: number,
  x1: number,
  n: number,
  edge: (x: number) => number,
  halfWidth: (x: number) => number,
  len: (x: number) => number,
  dir: 1 | -1,
) {
  for (let i = 0; i < n; i++) {
    const x = lerp(x0, x1, (i + 0.5) / n);
    for (const side of [-1, 1]) {
      const z = side * halfWidth(x);
      const base = v(x, edge(x), z).applyMatrix4(m);
      const tip = v(x - 0.01, edge(x) + dir * len(x), z).applyMatrix4(m);
      b.spike(base, tip, len(x) * 0.22);
    }
  }
}

/** Tyrannosaurus rex, about 12 m long, striding, its head turned a little. */
export function tyrannosaurus(): BufferGeometry {
  const b = new Bones();
  const curve = spine(b, {
    points: [
      [4.72, 3.62],
      [4.35, 3.28],
      [3.9, 3.22],
      [3.3, 3.42],
      [1.6, 3.62],
      [0, 3.58],
      [-1.3, 3.42],
      [-3, 3.05],
      [-4.6, 2.55],
      [-5.9, 2.1],
    ],
    spacing: (u) => (u < 0.12 ? 0.17 : u < 0.47 ? 0.2 : lerp(0.2, 0.13, smoothstep(0.47, 1, u))),
    centrum: (u) =>
      u < 0.12 ? 0.085 : u < 0.47 ? 0.1 + 0.02 * smoothstep(0.3, 0.45, u) : lerp(0.11, 0.022, smoothstep(0.47, 1, u)),
    neuralSpine: (u) =>
      u < 0.12
        ? 0.1
        : u < 0.47
          ? lerp(0.32, 0.42, smoothstep(0.12, 0.3, u))
          : lerp(0.36, 0.02, smoothstep(0.47, 0.95, u)),
    ribs: [0.13, 0.4],
    ribDepth: (u) => lerp(1.15, 1.55, Math.sin(Math.PI * smoothstep(0.13, 0.4, u))) * (u > 0.34 ? lerp(1, 0.55, smoothstep(0.34, 0.4, u)) : 1),
    ribWidth: (u) => lerp(0.45, 0.72, Math.sin(Math.PI * smoothstep(0.1, 0.42, u))),
    sacrum: [0.4, 0.47],
    chevron: (u) => (u > 0.49 ? lerp(0.32, 0.03, smoothstep(0.49, 0.9, u)) : 0),
    gastralia: true,
  });

  // pelvis: ilium blades along the hips, pubis forward with its "boot", ischium back
  for (const side of [-1, 1]) {
    b.plate(v(0.05, 3.3, side * 0.28), [0.8, 0.32, 0.05]);
  }
  for (const side of [-1, 1]) {
    b.bone(v(0.3, 3.05, side * 0.2), v(0.95, 1.75, side * 0.12), 0.07, 0.06);
    b.bone(v(-0.2, 3.05, side * 0.2), v(-0.75, 2.15, side * 0.1), 0.06, 0.035);
  }
  b.plate(v(1.0, 1.66, 0), [0.42, 0.1, 0.22]);

  // hind legs, mid-stride: the left forward, the right back
  const leg = (side: 1 | -1, f: number) => {
    const z = side * 0.52;
    const hip = v(0.12, 3.08, z);
    const knee = v(0.6 + f * 0.35, 1.95, z + side * 0.04);
    const ankle = v(-0.1 + f * 0.55, 0.78, z);
    const ball = v(0.32 + f * 0.75, 0.12, z);
    limb(b, [hip, knee, ankle, ball], [0.14, 0.12, 0.09, 0.06]);
    toes(b, ball, [v(ball.x + 0.65, 0.03, z), v(ball.x + 0.55, 0.03, z + 0.22), v(ball.x + 0.55, 0.03, z - 0.22)], 0.045);
    b.bone(ball, v(ball.x - 0.2, 0.05, z - side * 0.1), 0.03, 0.02); // the small first toe
  };
  leg(1, 0.45);
  leg(-1, -0.45);

  // shoulders and the small, strong arms
  for (const side of [-1, 1]) {
    const z = side * 0.62;
    b.plate(v(3.05, 3.0, z), [0.12, 0.55, 0.05], new Matrix4().makeRotationZ(0.35));
    const shoulder = v(2.85, 2.5, z);
    const elbow = v(3.08, 2.12, z + side * 0.05);
    const wrist = v(3.3, 2.0, z + side * 0.04);
    limb(b, [shoulder, elbow, wrist], [0.05, 0.04, 0.03]);
    toes(b, wrist, [v(3.45, 1.9, z + side * 0.06), v(3.43, 1.88, z)], 0.018);
  }

  // the skull and jaw, at the front of the neck
  const atlas = curve.getPointAt(0);
  const m = headMatrix(atlas.clone().add(v(-0.06, -0.28, 0)), -0.12, 0.28);
  const skull: SkullSpec = {
    outline: [
      [0, 0.18],
      [0.02, 0.52],
      [0.3, 0.64],
      [0.48, 0.58],
      [0.75, 0.5],
      [1.1, 0.4],
      [1.42, 0.28],
      [1.47, 0.12],
      [1.36, 0.02],
      [0.9, 0.0],
      [0.45, 0.04],
      [0.18, -0.04],
      [0.08, -0.16],
      [0.02, 0.0],
    ],
    holes: [
      { c: [0.36, 0.42], r: [0.07, 0.1] }, // orbit
      { c: [0.74, 0.26], r: [0.21, 0.11] }, // antorbital fenestra
      { c: [0.15, 0.27], r: [0.08, 0.15] }, // infratemporal fenestra
      { c: [1.33, 0.22], r: [0.05, 0.035] }, // nostril
    ],
    width: (x) => 0.3 + 0.62 * (1 - smoothstep(0.3, 1.45, x)),
  };
  b.add(skullGeometry(skull), m.clone());
  teeth(b, m, 0.5, 1.38, 9, () => 0.02, (x) => skull.width(x) * 0.42, (x) => lerp(0.13, 0.08, x / 1.4), -1);

  // the lower jaw, a little open
  const jawM = m.clone().multiply(new Matrix4().makeTranslation(0.1, -0.1, 0)).multiply(new Matrix4().makeRotationZ(-0.2));
  const ramus = (): BufferGeometry =>
    ramusGeometry(
      [
        [0, 0.02],
        [0.35, 0.06],
        [1.3, 0.06],
        [1.33, -0.08],
        [1.0, -0.2],
        [0.35, -0.3],
        [0.02, -0.18],
      ],
      { c: [0.3, -0.12], r: [0.1, 0.05] },
    );
  for (const side of [-1, 1]) {
    const back = skull.width(0.1) * 0.46;
    const front = skull.width(1.3) * 0.42;
    const yaw = Math.atan2(back - front, 1.2) * side;
    const g = ramus();
    g.applyMatrix4(new Matrix4().makeTranslation(0, 0, side * back).multiply(new Matrix4().makeRotationY(yaw)));
    b.add(g, jawM.clone());
  }
  teeth(
    b,
    jawM.clone().multiply(new Matrix4().makeTranslation(0, 0.06, 0)),
    0.45,
    1.28,
    8,
    () => 0,
    (x) => lerp(skull.width(0.1) * 0.46, skull.width(1.3) * 0.42, (x - 0.1) / 1.2),
    () => 0.07,
    1,
  );
  return b.build();
}

/** A diplodocid sauropod, about 21 m long: long neck raised, whip tail. */
export function sauropod(): BufferGeometry {
  const b = new Bones();
  const curve = spine(b, {
    points: [
      [9.55, 6.15],
      [8.9, 5.95],
      [7.9, 5.4],
      [6.6, 4.45],
      [5.2, 3.65],
      [4.3, 3.5],
      [2.4, 3.72],
      [0, 3.62],
      [-2.6, 3.25],
      [-5.6, 2.35],
      [-8.4, 1.6],
      [-11.2, 1.25],
    ],
    spacing: (u) => (u < 0.27 ? 0.46 : u < 0.47 ? 0.3 : lerp(0.3, 0.1, smoothstep(0.47, 1, u))),
    centrum: (u) =>
      u < 0.27
        ? lerp(0.08, 0.16, smoothstep(0, 0.27, u))
        : u < 0.47
          ? 0.15
          : lerp(0.15, 0.018, smoothstep(0.47, 1, u)),
    neuralSpine: (u) =>
      u < 0.27
        ? lerp(0.06, 0.25, smoothstep(0.05, 0.27, u))
        : u < 0.47
          ? lerp(0.45, 0.75, smoothstep(0.27, 0.42, u))
          : lerp(0.6, 0, smoothstep(0.47, 0.8, u)),
    ribs: [0.28, 0.42],
    ribDepth: (u) => lerp(1.4, 1.75, Math.sin(Math.PI * smoothstep(0.26, 0.43, u))) * (u > 0.38 ? lerp(1, 0.55, smoothstep(0.38, 0.42, u)) : 1),
    ribWidth: (u) => lerp(0.6, 0.95, Math.sin(Math.PI * smoothstep(0.26, 0.44, u))),
    sacrum: [0.42, 0.47],
    chevron: (u) => (u > 0.48 ? lerp(0.4, 0.02, smoothstep(0.48, 0.8, u)) : 0),
    cervicalRibs: 0.25,
  });

  // pelvis
  for (const side of [-1, 1]) {
    b.plate(v(0.1, 3.35, side * 0.42), [0.85, 0.45, 0.06]);
    b.bone(v(0.35, 3.0, side * 0.3), v(0.75, 2.0, side * 0.18), 0.08, 0.06);
    b.bone(v(-0.15, 3.0, side * 0.3), v(-0.6, 2.15, side * 0.15), 0.07, 0.05);
  }

  // pillar legs, with short spreading feet
  const pillar = (hip: Vector3, knee: Vector3, ankle: Vector3, r: number) => {
    limb(b, [hip, knee, ankle], [r, r * 0.85, r * 0.7]);
    const base = v(ankle.x, 0.28, ankle.z);
    b.bone(ankle, base, r * 0.6, r * 0.55);
    const tips: Vector3[] = [];
    for (let k = -2; k <= 2; k++) tips.push(v(base.x + 0.32 - Math.abs(k) * 0.05, 0.04, base.z + k * 0.09));
    toes(b, base, tips, 0.04, true);
  };
  for (const side of [-1, 1] as const) {
    const z = side * 0.62;
    const f = side * 0.25; // a slow walk: one side ahead of the other
    pillar(v(0.12, 3.05, z), v(0.3 + f, 1.62, z), v(0.18 + f * 1.4, 0.42, z), 0.17);
    const zf = side * 0.75;
    b.plate(v(4.75, 3.15, zf), [0.22, 0.75, 0.06], new Matrix4().makeRotationZ(0.45)); // shoulder blade
    pillar(v(4.55, 2.75, zf), v(4.7 - f, 1.55, zf), v(4.62 - f * 1.4, 0.42, zf), 0.15);
  }

  // the small skull, nodding down at the top of the neck
  const atlas = curve.getPointAt(0);
  const m = headMatrix(atlas.clone().add(v(-0.02, -0.14, 0)), -0.5, -0.12);
  const skull: SkullSpec = {
    outline: [
      [0, 0.1],
      [0.02, 0.3],
      [0.18, 0.4],
      [0.32, 0.43],
      [0.44, 0.3],
      [0.62, 0.14],
      [0.66, 0.02],
      [0.5, -0.02],
      [0.12, -0.02],
    ],
    holes: [
      { c: [0.18, 0.26], r: [0.065, 0.07] },
      { c: [0.38, 0.17], r: [0.08, 0.05] },
      { c: [0.32, 0.36], r: [0.05, 0.03] },
    ],
    width: (x) => 0.22 + 0.12 * (1 - smoothstep(0.1, 0.65, x)),
  };
  b.add(skullGeometry(skull), m.clone());
  teeth(b, m, 0.46, 0.64, 5, () => 0.0, (x) => skull.width(x) * 0.42, () => 0.05, -1);
  const jawM = m.clone().multiply(new Matrix4().makeTranslation(0.08, -0.03, 0)).multiply(new Matrix4().makeRotationZ(-0.05));
  for (const side of [-1, 1]) {
    const g = ramusGeometry(
      [
        [0, 0.02],
        [0.56, 0.02],
        [0.58, -0.05],
        [0.3, -0.09],
        [0.02, -0.08],
      ],
      { c: [0.18, -0.035], r: [0.05, 0.02] },
    );
    g.applyMatrix4(new Matrix4().makeTranslation(0, 0, side * skull.width(0.3) * 0.44));
    b.add(g, jawM.clone());
  }
  return b.build();
}

/** Where to hang the iron armature: points under the skeleton that rods hold up. */
export const TREX_SUPPORTS: [number, number][] = [
  [0.1, 2.95],
  [2.6, 2.2],
  [-3.4, 2.85],
];
export const SAUROPOD_SUPPORTS: [number, number][] = [
  [0.1, 2.95],
  [3.2, 2.15],
  [6.4, 4.1],
  [-5.2, 2.1],
  [-8.6, 1.45],
];
