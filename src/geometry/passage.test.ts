import { describe, expect, it } from "vitest";
import { doorFrame, inHallway, toLocal, toWorld, type Local } from "./hallway";
import { APOTHEM, HEX_RADIUS } from "./hexagon";
import {
  APPROACH,
  APPROACH_X,
  BOILER,
  CORRIDOR_H,
  FOOT,
  LONG,
  OCCULT_SLOTS,
  PASSAGE_BLOCKS,
  PASSAGE_HALF,
  TWIST,
  TWIST_WALL_U,
  passageRebasePose,
  passageWalkShapes,
  twistAt,
  twistUnder,
  LANDING,
  MID,
  PASSAGE_DEPTH,
  PASSAGE_SWAP_MARGIN,
  PASSAGE_WALLS,
  ROOM,
  STAIR,
  STAIR_WALLS,
  flipBox,
  flipPassage,
  inBox,
  floorYAt,
  inPassage,
  passageFrame,
  passageProgress,
  passageSwapPose,
  shouldSwapPassage,
} from "./passage";

const key = (p: Local) => `${p.x.toFixed(3)},${p.z.toFixed(3)}`;

/** Do segments ab and cd properly cross? */
function crosses(a: Local, b: Local, c: Local, d: Local): boolean {
  const cross = (p: Local, q: Local, r: Local) =>
    (q.x - p.x) * (r.z - p.z) - (q.z - p.z) * (r.x - p.x);
  return cross(c, d, a) * cross(c, d, b) < 0 && cross(a, b, c) * cross(a, b, d) < 0;
}
const ALL_WALLS: [Local, Local][] = [
  ...PASSAGE_WALLS.filter((w) => w.y0 < -PASSAGE_DEPTH + 2).map(
    (w) => [w.a, w.b] as [Local, Local],
  ),
  ...STAIR_WALLS,
  ...STAIR_WALLS.map(([a, b]) => [flipPassage(a), flipPassage(b)] as [Local, Local]),
];
const blocked = (eye: Local, target: Local) =>
  ALL_WALLS.some(([c, d]) => crosses(eye, target, c, d));

describe("the service passage (§2.8)", () => {
  it("is point-symmetric about the middle of the boiler room", () => {
    expect(flipBox(ROOM)).toEqual(ROOM);
    const p = { x: 3.2, z: -11.7 };
    const back = flipPassage(flipPassage(p));
    expect(back.x).toBeCloseTo(p.x);
    expect(back.z).toBeCloseTo(p.z);
    const walls = new Set(PASSAGE_WALLS.map((w) => [key(w.a), key(w.b)].sort().join("|")));
    for (const w of PASSAGE_WALLS) {
      const flipped = [key(flipPassage(w.a)), key(flipPassage(w.b))].sort().join("|");
      expect(walls.has(flipped), `${key(w.a)}→${key(w.b)}`).toBe(true);
    }
  });

  it("descends from the hallway floor to the boiler room and back, the same both ways", () => {
    expect(floorYAt({ x: 0, z: -0.5 })).toBe(0);
    expect(floorYAt({ x: 0, z: STAIR.z0 + 0.01 })).toBeCloseTo(-PASSAGE_DEPTH, 1);
    expect(floorYAt(MID)).toBe(-PASSAGE_DEPTH);
    for (const p of [
      { x: 0, z: -4 },
      { x: 0.3, z: -7.8 },
      { x: 4, z: TWIST.z },
      { x: 16, z: -12.6 },
      { x: APPROACH_X, z: -20 },
    ]) {
      expect(floorYAt(flipPassage(p))).toBeCloseTo(floorYAt(p));
    }
  });

  it("hands over just past the middle of the room, with hysteresis", () => {
    const just = { x: MID.x - 2, z: MID.z - PASSAGE_SWAP_MARGIN - 0.01 };
    expect(shouldSwapPassage(just)).toBe(true);
    // the same spot, seen from side B, is on its near half — no swap back
    expect(shouldSwapPassage(flipPassage(just))).toBe(false);
    expect(shouldSwapPassage({ x: MID.x - 2, z: MID.z })).toBe(false);
    expect(passageProgress({ x: 0, z: 0 })).toBeCloseTo(0);
    expect(passageProgress(MID)).toBeCloseTo(1);
  });

  it("a hand-over and back returns the same pose", () => {
    const a = doorFrame(3);
    const b = doorFrame(3);
    const start = toWorld(passageFrame(a), { x: MID.x - 1.5, z: MID.z - 0.6 });
    const there = passageSwapPose(a, b, start.x, start.z);
    const back = passageSwapPose(b, a, there.x, there.z);
    expect(back.x).toBeCloseTo(start.x);
    expect(back.z).toBeCloseTo(start.z);
    expect(Math.cos(there.dYaw + back.dYaw)).toBeCloseTo(1);
  });

  it("from anywhere near the swap line, neither door can be seen", () => {
    const doorSide = [
      { x: 0, z: 0.5 },
      { x: -0.6, z: -0.8 },
      { x: 0.6, z: -3 },
      { x: 0, z: -8.8 },
    ];
    const targets = [...doorSide, ...doorSide.map(flipPassage)];
    for (let x = ROOM.x0 + 0.5; x <= BOILER.x - BOILER.radius; x += 0.5) {
      for (let dz = -1; dz <= 1; dz += 0.5) {
        const eye = { x, z: MID.z + dz };
        for (const t of targets) expect(blocked(eye, t), `${key(eye)} → ${key(t)}`).toBe(true);
      }
    }
  });

  it("the part above ground clears the room and its other hallways", () => {
    // The landing and the stair while its ceiling is still above the hallway floor.
    const aboveGround = (l: Local) =>
      l.z > STAIR.z0 &&
      floorYAt(l) + CORRIDOR_H > 0 &&
      l.x >= LANDING.x0 - 0.2 &&
      l.x <= LANDING.x1 + 0.2;
    const hall = doorFrame(3); // a rim hallway's ends[0]: the room's "next" doorway
    const mount = passageFrame(hall);
    for (let z = 0; z >= STAIR.z0; z -= 0.25) {
      for (const x of [LANDING.x0 - 0.2, 0, LANDING.x1 + 0.2]) {
        const l = { x, z: Math.min(z, -0.05) };
        if (!aboveGround(l)) continue;
        const w = toWorld(mount, l);
        // outside the hexagonal room…
        const insideHex = [0, 1, 2, 3, 4, 5].every((i) => {
          const a = (i * Math.PI) / 3 + Math.PI / 6;
          return w.x * Math.cos(a) + w.z * Math.sin(a) <= APOTHEM;
        });
        expect(insideHex || Math.hypot(w.x, w.z) < HEX_RADIUS * 0.5, key(w)).toBe(false);
        // …and out of the room's other two hallways (and this one).
        for (const wall of [1, 3, 5])
          expect(inHallway(toLocal(doorFrame(wall), w.x, w.z))).toBe(false);
      }
    }
  });

  it("knows where the passage is", () => {
    expect(inPassage({ x: 0, z: 0.3 })).toBe(false); // still in the hallway
    expect(inPassage({ x: 0, z: -4 })).toBe(true);
    expect(inPassage(MID)).toBe(true);
    expect(inPassage(flipPassage({ x: 0, z: -4 }))).toBe(true);
    expect(inPassage({ x: 3, z: -5 })).toBe(false); // solid rock beside the stair
  });
  it("is long: a long corridor and an approach after the stair, papers near the room", () => {
    expect(PASSAGE_HALF).toBeGreaterThan(55);
    expect(LONG.x1 - LONG.x0).toBeGreaterThan(25);
    // the corridor papers hang on the approach, within a few metres of the door
    const corridorPapers = OCCULT_SLOTS.filter(
      (s) => !inBox(ROOM, s) && !inBox(ROOM, flipPassage(s)),
    );
    expect(corridorPapers).toHaveLength(4);
    for (const s of corridorPapers) {
      const a = inBox(APPROACH, s, 0.05) ? s : flipPassage(s);
      expect(inBox(APPROACH, a, 0.05), key(s)).toBe(true);
      expect(a.z - ROOM.z1).toBeLessThan(6);
    }
  });

  it("twists one full turn along the middle of the long corridor, smoothly", () => {
    expect(twistAt(TWIST.x0)).toBe(0);
    expect(twistAt(TWIST.x1)).toBeCloseTo(2 * Math.PI * TWIST.turns);
    expect(twistAt(TWIST.x0 - 5)).toBe(0);
    // eased: no kink where the straight corridor meets the twist
    expect(twistAt(TWIST.x0 + 0.01)).toBeLessThan(1e-3);
    expect(2 * Math.PI - twistAt(TWIST.x1 - 0.01)).toBeLessThan(1e-3);
    let last = -1;
    for (let x = TWIST.x0; x <= TWIST.x1; x += 0.5) {
      expect(twistAt(x)).toBeGreaterThanOrEqual(last);
      last = twistAt(x);
    }
    // nothing turns outside the long corridor; its ends are upright (0 or 2π)
    expect(twistUnder({ x: 0, z: -5 })).toBe(0);
    expect(twistUnder({ x: APPROACH_X, z: -20 })).toBe(0);
    expect(Math.cos(twistUnder({ x: LONG.x1 - 0.5, z: TWIST.z }))).toBeCloseTo(1);
  });

  it("keeps the twisted stretch clear of the openings, with no plain wall inside it", () => {
    expect(TWIST.x0).toBeGreaterThan(FOOT.x1);
    expect(TWIST.x1).toBeLessThan(APPROACH.x0);
    expect(LONG.z1 - LONG.z0).toBeCloseTo(2 * TWIST.half); // square section
    for (const w of PASSAGE_WALLS) {
      const onLong = (p: Local) => Math.abs(p.z - LONG.z0) < 1e-6 || Math.abs(p.z - LONG.z1) < 1e-6;
      if (!onLong(w.a) || !onLong(w.b)) continue;
      const lo = Math.min(w.a.x, w.b.x);
      const hi = Math.max(w.a.x, w.b.x);
      expect(hi <= TWIST.x0 + 1e-6 || lo >= TWIST.x1 - 1e-6, `${key(w.a)}→${key(w.b)}`).toBe(true);
    }
    // bricks line up where the twisted walls meet the plain ones
    for (const u of [TWIST_WALL_U.north, TWIST_WALL_U.south]) {
      expect(u(TWIST.x0) % 1).toBeCloseTo(0);
      expect(u(TWIST.x1) % 1).toBeCloseTo(0);
    }
  });

  it("can be walked end to end, and not through the fixtures", () => {
    const pr = 0.3;
    const { capsules, boxes } = passageWalkShapes(pr);
    const walkable = (l: Local) =>
      boxes.some((b) => inBox(b, l)) ||
      capsules.some(({ a, b, r }) => {
        const vx = b.x - a.x;
        const vz = b.z - a.z;
        const t = Math.max(
          0,
          Math.min(1, ((l.x - a.x) * vx + (l.z - a.z) * vz) / (vx * vx + vz * vz)),
        );
        return Math.hypot(a.x + vx * t - l.x, a.z + vz * t - l.z) <= r;
      });
    const path: Local[] = [
      { x: 0, z: -1 },
      { x: 0, z: -9 },
      { x: 0, z: TWIST.z },
      { x: 12, z: TWIST.z },
      { x: APPROACH_X, z: TWIST.z },
      { x: APPROACH_X, z: ROOM.z1 + 1 },
      { x: APPROACH_X, z: ROOM.z1 - 1 },
      MID,
    ];
    for (let i = 1; i < path.length; i++) {
      for (let k = 0; k <= 20; k++) {
        const l = {
          x: path[i - 1].x + ((path[i].x - path[i - 1].x) * k) / 20,
          z: path[i - 1].z + ((path[i].z - path[i - 1].z) * k) / 20,
        };
        expect(walkable(l), key(l)).toBe(true);
        expect(walkable(flipPassage(l)), key(flipPassage(l))).toBe(true);
      }
    }
    // the walkable shapes stay inside the corridors
    for (const b of boxes)
      for (const c of [
        { x: b.x0, z: b.z0 },
        { x: b.x1, z: b.z1 },
      ])
        expect(inPassage(c)).toBe(true);
    // every fixture stands in the boiler room
    for (const c of PASSAGE_BLOCKS) expect(inBox(ROOM, c), key(c)).toBe(true);
  });

  it("re-bases a pose onto another hallway and back (the lever)", () => {
    const a = doorFrame(3);
    const b = doorFrame(1);
    const start = toWorld(passageFrame(a), { x: MID.x - 1, z: MID.z + 2 });
    const there = passageRebasePose(a, b, start.x, start.z);
    // the same passage-local spot, now under b
    const l = toLocal(passageFrame(b), there.x, there.z);
    expect(l.x).toBeCloseTo(MID.x - 1);
    expect(l.z).toBeCloseTo(MID.z + 2);
    const back = passageRebasePose(b, a, there.x, there.z);
    expect(back.x).toBeCloseTo(start.x);
    expect(back.z).toBeCloseTo(start.z);
    expect(Math.cos(there.dYaw + back.dYaw)).toBeCloseTo(1);
  });
});
