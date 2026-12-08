import { HALL_WIDTH, toLocal, toWorld, type Frame, type Local } from "./hallway";

/**
 * The service passage (§2.8): a steel door in one hallway, iron stairs down, a
 * long bent corridor, a boiler room, then the same in reverse up into a hallway
 * on another floor. Like the hallways (§2.7) it is **point-symmetric** — about
 * the middle of the boiler room, M — so it looks identical from either end, and
 * that's where the visitor's frame swaps from one end's room to the other's.
 * The two bends on each side keep both doors out of sight from the swap line.
 *
 * Coordinates are "passage-local", authored from side A: origin at the door's
 * centre on the floor, −Z into the passage, +X to the right walking in. Side B
 * is the point reflection about M (`flipPassage`). The passage hangs off a
 * hallway at PASSAGE_MOUNT, given in that hallway's ends[0] door-local frame —
 * on the left wall of the leg nearest ends[0], just before the bend.
 */

const H = HALL_WIDTH / 2;

/** Where the door sits in its hallway (ends[0] door-local): left wall of leg 1,
 *  facing into the passage (−Z here = −X in the hallway). */
export const PASSAGE_MOUNT: Frame = { x: -H, z: -7.6, rot: Math.PI / 2 };

export const PDOOR_W = 1.3;
export const PDOOR_H = 2.35;
/** How far the boiler room's floor sits below the hallways. */
export const PASSAGE_DEPTH = 5;
/** Corridor clearance above the floor (the stair's ceiling follows its slope). */
export const CORRIDOR_H = 3;
/** The boiler room's ceiling (passage-local y): tall, but still below ground. */
export const ROOM_CEIL = -0.6;

export interface Box {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

/** Side A's pieces (passage-local, x0 < x1, z0 < z1). */
export const LANDING: Box = { x0: -0.8, x1: 0.8, z0: -1.6, z1: 0 };
export const STAIR: Box = { x0: -0.8, x1: 0.8, z0: -9.1, z1: -1.6 };
/** From the foot of the stair to the long corridor. */
export const FOOT: Box = { x0: -1, x1: 1, z0: -12, z1: -9.1 };
/** The long corridor: square in section (3 m × 3 m), so it can twist (TWIST). */
export const LONG: Box = { x0: -1, x1: 52, z0: -15, z1: -12 };
/** The last stretch down to the boiler room — where the pinned papers start. */
export const APPROACH_X = 51;
export const ROOM: Box = { x0: 48, x1: 60, z0: -41, z1: -27 };
export const APPROACH: Box = { x0: APPROACH_X - 1, x1: APPROACH_X + 1, z0: ROOM.z1, z1: LONG.z0 };
export const CORRIDORS: Box[] = [FOOT, LONG, APPROACH];
/** Centre of symmetry — the middle of the boiler room. */
export const MID: Local = { x: (ROOM.x0 + ROOM.x1) / 2, z: (ROOM.z0 + ROOM.z1) / 2 };
/** Side A enters the room here (x range on its south wall, z = ROOM.z1). */
export const ROOM_DOOR_A = { x0: APPROACH.x0, x1: APPROACH.x1 };
export const STEPS = 28;
/** Hysteresis either side of the swap line (like the hallways' SWAP_MARGIN). */
export const PASSAGE_SWAP_MARGIN = 0.45;

/**
 * The twist (§2.8): along the middle of the long corridor its square section
 * turns one full revolution about the corridor's axis — eased in and out, so the
 * corners run smoothly into the straight ends. Walking it, gravity follows the
 * floor: the Library turns about the visitor (scene/passage/PassageWarp) so the
 * floor underfoot stays level while the corridor ahead corkscrews away. A whole
 * turn brings everything beyond it back upright.
 */
export const TWIST = {
  x0: 3,
  x1: 49,
  /** The axis runs along +X through the middle of the corridor's section. */
  y: -PASSAGE_DEPTH + CORRIDOR_H / 2,
  z: (LONG.z0 + LONG.z1) / 2,
  /** Half the (square) section. */
  half: CORRIDOR_H / 2,
  turns: 1,
};

/** How far the long corridor's section is turned at x (radians, about +X). */
export function twistAt(x: number): number {
  const s = Math.max(0, Math.min(1, (x - TWIST.x0) / (TWIST.x1 - TWIST.x0)));
  return 2 * Math.PI * TWIST.turns * s * s * (3 - 2 * s);
}

/** The turn to undo for a visitor standing at l (passage-local, near side): the
 *  corridor's turn there while in the long corridor; none anywhere else. */
export function twistUnder(l: Local): number {
  return inBox(LONG, l) ? twistAt(l.x) : 0;
}

/** The same physical point seen from side B (point reflection about MID). */
export function flipPassage(l: Local): Local {
  return { x: 2 * MID.x - l.x, z: 2 * MID.z - l.z };
}

export function flipBox(b: Box): Box {
  const a = flipPassage({ x: b.x0, z: b.z0 });
  const c = flipPassage({ x: b.x1, z: b.z1 });
  return {
    x0: Math.min(a.x, c.x),
    x1: Math.max(a.x, c.x),
    z0: Math.min(a.z, c.z),
    z1: Math.max(a.z, c.z),
  };
}

export const inBox = (b: Box, l: Local, pad = 0) =>
  l.x >= b.x0 - pad && l.x <= b.x1 + pad && l.z >= b.z0 - pad && l.z <= b.z1 + pad;

/** Floor height (passage-local y) at a point on side A's stair or below. */
export function passageFloorY(l: Local): number {
  if (inBox(LANDING, l)) return 0;
  if (inBox(STAIR, l)) {
    const t = (STAIR.z1 - l.z) / (STAIR.z1 - STAIR.z0); // 0 at the top → 1 at the foot
    return -PASSAGE_DEPTH * Math.max(0, Math.min(1, t));
  }
  return -PASSAGE_DEPTH;
}

const SIDE_A = [LANDING, STAIR, ...CORRIDORS];
const SIDE_B = SIDE_A.map(flipBox);

/** Inside the passage (either side, or the boiler room)? Past the door plane. */
export function inPassage(l: Local): boolean {
  if (l.z > 0) return false;
  return inBox(ROOM, l) || SIDE_A.some((b) => inBox(b, l)) || SIDE_B.some((b) => inBox(b, l));
}

/** Floor height anywhere in the passage (side B mirrors side A). */
export function floorYAt(l: Local): number {
  if (inBox(ROOM, l)) return -PASSAGE_DEPTH;
  if (SIDE_A.some((b) => inBox(b, l))) return passageFloorY(l);
  if (SIDE_B.some((b) => inBox(b, l))) return passageFloorY(flipPassage(l));
  return 0;
}

/** Past the middle of the boiler room (plus hysteresis): hand over to side B. */
export function shouldSwapPassage(l: Local): boolean {
  return inBox(ROOM, l) && l.z < MID.z - PASSAGE_SWAP_MARGIN;
}

// Path length from the door to the middle of the boiler room (horizontal metres).
const PATH: Local[] = [
  { x: 0, z: 0 },
  { x: 0, z: TWIST.z },
  { x: APPROACH_X, z: TWIST.z },
  { x: APPROACH_X, z: ROOM.z1 },
  MID,
];
const SEG_LEN = PATH.slice(1).map((p, i) => Math.hypot(p.x - PATH[i].x, p.z - PATH[i].z));
export const PASSAGE_HALF = SEG_LEN.reduce((a, b) => a + b, 0);

/** How far into the passage, 0 at side A's door → 1 at the middle of the room. */
export function passageProgress(l: Local): number {
  let best = Infinity;
  let progress = 0;
  let offset = 0;
  for (let i = 0; i < SEG_LEN.length; i++) {
    const a = PATH[i];
    const b = PATH[i + 1];
    const vx = b.x - a.x;
    const vz = b.z - a.z;
    const len = SEG_LEN[i];
    const t = Math.max(0, Math.min(1, ((l.x - a.x) * vx + (l.z - a.z) * vz) / (len * len)));
    const d = Math.hypot(a.x + vx * t - l.x, a.z + vz * t - l.z);
    if (d < best) {
      best = d;
      progress = offset + t * len;
    }
    offset += len;
  }
  return Math.min(1, progress / PASSAGE_HALF);
}

/** Progress at the foot of the stair, and at the boiler room's door. */
export const STAIR_FOOT_T = passageProgress({ x: 0, z: STAIR.z0 });
export const ROOM_DOOR_T = passageProgress({ x: APPROACH_X, z: ROOM.z1 });

/** A passage-local frame composed onto a hallway frame (both yaw-only). */
export function compose(outer: Frame, inner: Frame): Frame {
  const p = toWorld(outer, inner);
  return { x: p.x, z: p.z, rot: outer.rot + inner.rot };
}

/** The passage mount in a room's frame, given the hallway's ends[0] door frame. */
export const passageFrame = (hallDoor: Frame) => compose(hallDoor, PASSAGE_MOUNT);

/** Room frame → passage-local. */
export const toPassageLocal = (hallDoor: Frame, x: number, z: number) =>
  toLocal(passageFrame(hallDoor), x, z);

/**
 * Re-express a pose in the far room's frame (§2.8): world-in-A → passage-local
 * → flip about the room's middle → world-in-B. Returns the new position and the
 * yaw to add to the camera.
 */
export function passageSwapPose(
  fromHallDoor: Frame,
  toHallDoor: Frame,
  x: number,
  z: number,
): { x: number; z: number; dYaw: number } {
  const from = passageFrame(fromHallDoor);
  const to = passageFrame(toHallDoor);
  const w = toWorld(to, flipPassage(toLocal(from, x, z)));
  return { x: w.x, z: w.z, dYaw: to.rot + Math.PI - from.rot };
}

/**
 * The lever (§2.8) moved the passage's doors: re-express a pose on the same
 * side of the passage, now hung off another hallway — world-in-old-room →
 * passage-local (unchanged) → world-in-new-room.
 */
export function passageRebasePose(
  fromHallDoor: Frame,
  toHallDoor: Frame,
  x: number,
  z: number,
): { x: number; z: number; dYaw: number } {
  const from = passageFrame(fromHallDoor);
  const to = passageFrame(toHallDoor);
  const w = toWorld(to, toLocal(from, x, z));
  return { x: w.x, z: w.z, dYaw: to.rot - from.rot };
}

/** Walkable capsules + boxes (passage-local) for the player clamp; radii and
 *  half-extents already exclude the player's radius. */
export function passageWalkShapes(playerRadius: number): {
  capsules: { a: Local; b: Local; r: number }[];
  boxes: Box[];
} {
  const pr = playerRadius;
  const side = (flip: boolean) => {
    const f = (l: Local) => (flip ? flipPassage(l) : l);
    return [
      // through the door, down the stair, into the long corridor
      { a: f({ x: 0, z: 0.9 }), b: f({ x: 0, z: TWIST.z }), r: 0.8 - pr },
      // from the long corridor down the approach into the room
      { a: f({ x: APPROACH_X, z: TWIST.z }), b: f({ x: APPROACH_X, z: ROOM.z1 - 1 }), r: 1 - pr },
    ];
  };
  const inset = (b: Box): Box => ({ x0: b.x0 + pr, x1: b.x1 - pr, z0: b.z0 + pr, z1: b.z1 - pr });
  return {
    capsules: [...side(false), ...side(true)],
    boxes: [inset(LONG), inset(flipBox(LONG)), inset(ROOM)],
  };
}

// --- Walls (passage-local) -----------------------------------------------------

export interface WallSeg {
  a: Local;
  b: Local;
  /** Bottom and top (passage-local y) — constant along the segment. */
  y0: number;
  y1: number;
}

const LOW = -PASSAGE_DEPTH;
const LOW_TOP = LOW + CORRIDOR_H;

/** Side A's corridor walls below the stair (the stair's own walls slope and are
 *  built separately, from STAIR; the twisted stretch of the long corridor is
 *  built from TWIST). Openings: the stair foot and the room door. Each wall
 *  either side of the twist runs away from it, so bricks line up at the seams. */
const SIDE_A_WALLS: WallSeg[] = [
  [
    { x: STAIR.x0, z: FOOT.z1 },
    { x: FOOT.x0, z: FOOT.z1 },
  ],
  [
    { x: FOOT.x0, z: FOOT.z1 },
    { x: LONG.x0, z: LONG.z0 },
  ],
  [
    { x: LONG.x0, z: LONG.z0 },
    { x: TWIST.x0, z: LONG.z0 },
  ],
  [
    { x: TWIST.x1, z: LONG.z0 },
    { x: APPROACH.x0, z: LONG.z0 },
  ],
  [
    { x: APPROACH.x0, z: LONG.z0 },
    { x: APPROACH.x0, z: ROOM.z1 },
  ],
  [
    { x: APPROACH.x1, z: ROOM.z1 },
    { x: LONG.x1, z: LONG.z1 },
  ],
  [
    { x: TWIST.x1, z: LONG.z1 },
    { x: LONG.x1, z: LONG.z1 },
  ],
  [
    { x: FOOT.x1, z: LONG.z1 },
    { x: TWIST.x0, z: LONG.z1 },
  ],
  [
    { x: FOOT.x1, z: LONG.z1 },
    { x: FOOT.x1, z: FOOT.z1 },
  ],
  [
    { x: FOOT.x1, z: FOOT.z1 },
    { x: STAIR.x1, z: FOOT.z1 },
  ],
].map(([a, b]) => ({ a, b, y0: LOW, y1: LOW_TOP }));

/** The brick course offset (u) where each of the twist's walls meets its
 *  straight neighbours — matching their u at the seam (u = metres / 2). */
export const TWIST_WALL_U = {
  /** z = LONG.z1, whose west neighbour starts at the foot (x = FOOT.x1). */
  north: (x: number) => (x - FOOT.x1) / 2,
  /** z = LONG.z0, whose west neighbour starts at the corner (x = LONG.x0). */
  south: (x: number) => (x - LONG.x0) / 2,
};

const flipWall = (w: WallSeg): WallSeg => ({ ...w, a: flipPassage(w.a), b: flipPassage(w.b) });

/** The boiler room's walls, with a doorway on the south (side A) and north
 *  (side B) walls; lintels close the gap above each doorway. */
const ROOM_WALLS: WallSeg[] = [
  [
    { x: ROOM.x0, z: ROOM.z1 },
    { x: ROOM_DOOR_A.x0, z: ROOM.z1 },
  ],
  [
    { x: ROOM_DOOR_A.x1, z: ROOM.z1 },
    { x: ROOM.x1, z: ROOM.z1 },
  ],
  [
    { x: ROOM.x1, z: ROOM.z1 },
    { x: ROOM.x1, z: ROOM.z0 },
  ],
  [
    { x: ROOM.x1, z: ROOM.z0 },
    { x: 2 * MID.x - ROOM_DOOR_A.x0, z: ROOM.z0 },
  ],
  [
    { x: 2 * MID.x - ROOM_DOOR_A.x1, z: ROOM.z0 },
    { x: ROOM.x0, z: ROOM.z0 },
  ],
  [
    { x: ROOM.x0, z: ROOM.z0 },
    { x: ROOM.x0, z: ROOM.z1 },
  ],
].map(([a, b]) => ({ a, b, y0: LOW, y1: ROOM_CEIL }));

const LINTELS: WallSeg[] = [
  {
    a: { x: ROOM_DOOR_A.x0, z: ROOM.z1 },
    b: { x: ROOM_DOOR_A.x1, z: ROOM.z1 },
    y0: LOW_TOP,
    y1: ROOM_CEIL,
  },
].flatMap((w) => [w, flipWall(w)]);

/** Every vertical wall below the stairs, both sides plus the boiler room. */
export const PASSAGE_WALLS: WallSeg[] = [
  ...SIDE_A_WALLS,
  ...SIDE_A_WALLS.map(flipWall),
  ...ROOM_WALLS,
  ...LINTELS,
];

/** The stair's two side walls (2D), for sight-line checks. */
export const STAIR_WALLS: [Local, Local][] = [
  [
    { x: STAIR.x0, z: LANDING.z1 },
    { x: STAIR.x0, z: STAIR.z0 },
  ],
  [
    { x: STAIR.x1, z: LANDING.z1 },
    { x: STAIR.x1, z: STAIR.z0 },
  ],
];

// --- Fixtures (passage-local, side A) ---------------------------------------
// The boiler room's contents are placed relative to its middle (MID) and walls,
// so the room can move without re-authoring them.

const at = (dx: number, dz: number) => ({ x: MID.x + dx, z: MID.z + dz });

/** The boiler: a riveted drum along the room's east wall, firebox facing west. */
export const BOILER = { ...at(3.7, 0), radius: 1.55, length: 6.4, axisY: -5 + 2 };

/** The lever by the boiler (§2.8) — pull it and the passage's doors move. Its
 *  front (+Z) faces west, into the room. */
export const LEVER = { ...at(1.9, 3.6), rot: -Math.PI / 2 };

/** Circles the visitor can't walk through (boiler, bench, cabinet, lectern,
 *  lever). */
export const PASSAGE_BLOCKS: { x: number; z: number; r: number }[] = [
  { ...at(3.6, -2.3), r: 1.8 },
  { ...at(3.6, 0), r: 1.8 },
  { ...at(3.6, 2.3), r: 1.8 },
  { ...at(-5.1, -1.4), r: 0.55 },
  { ...at(-5.1, -0.2), r: 0.55 },
  { ...at(-5.1, 1), r: 0.55 },
  { ...at(-5.1, 2.2), r: 0.55 },
  { ...at(-4.7, -5.6), r: 0.6 },
  { ...at(-0.7, 4.6), r: 0.45 },
  { x: LEVER.x, z: LEVER.z, r: 0.35 },
];

export type OccultSlotKind = "plate" | "bench" | "case" | "lectern";

export interface OccultSlot {
  /** Which OCCULT_OBJECTS entry (1-based, matching its id) hangs here. */
  item: number;
  kind: OccultSlotKind;
  x: number;
  /** Height of the object's centre above the local floor. */
  y: number;
  z: number;
  /** Facing (yaw of the +Z normal). */
  rot: number;
  /** A slight skew for papers tacked to the wall. */
  tilt?: number;
}

// Facings, as the yaw of the object's front (+Z) — named for the direction faced.
const FACE_E = Math.PI / 2; // +X: on a west wall (the room's x = ROOM.x0, or a corridor's)
const FACE_W = -Math.PI / 2; // −X: on a corridor's east wall
const FACE_N = Math.PI; // −Z: on the room's side-A wall (z = ROOM.z1), facing into the room
const FACE_S = 0; // +Z: on the room's side-B wall (z = ROOM.z0), facing into the room

/** Where each occult object goes. The two corridor papers hang on the approach,
 *  the last few metres before the boiler room door, on both sides. */
export const OCCULT_SLOTS: OccultSlot[] = [
  // the approach (side A, then side B mirrored)
  {
    item: 8,
    kind: "plate",
    x: APPROACH.x0 + 0.02,
    y: 1.6,
    z: ROOM.z1 + 5.2,
    rot: FACE_E,
    tilt: 0.05,
  }, // The Moon
  {
    item: 9,
    kind: "plate",
    x: APPROACH.x1 - 0.02,
    y: 1.6,
    z: ROOM.z1 + 2.4,
    rot: FACE_W,
    tilt: -0.04,
  }, // Death
  mirrorSlot({
    item: 10,
    kind: "plate",
    x: APPROACH.x0 + 0.02,
    y: 1.6,
    z: ROOM.z1 + 5.2,
    rot: FACE_E,
    tilt: 0.03,
  }), // The Tower
  mirrorSlot({
    item: 14,
    kind: "plate",
    x: APPROACH.x1 - 0.02,
    y: 1.6,
    z: ROOM.z1 + 2.4,
    rot: FACE_W,
    tilt: -0.05,
  }), // Malleus
  // the boiler room walls
  { item: 1, kind: "plate", x: ROOM.x0 + 0.03, y: 2.1, z: MID.z + 4.8, rot: FACE_E, tilt: 0.02 }, // Dee's seal
  { item: 3, kind: "plate", x: ROOM.x0 + 0.03, y: 2.2, z: MID.z - 4.8, rot: FACE_E, tilt: -0.03 }, // Voynich
  { item: 11, kind: "plate", x: MID.x - 1.4, y: 2.1, z: ROOM.z0 + 0.03, rot: FACE_S, tilt: 0.04 }, // Splendor Solis
  { item: 6, kind: "plate", x: MID.x + 0.6, y: 2.0, z: ROOM.z1 - 0.03, rot: FACE_N }, // Dee's mirror
  // the workbench along the west wall
  { item: 4, kind: "bench", ...at(-5, -1.4), y: 1.25, rot: FACE_E }, // Pazuzu
  { item: 5, kind: "bench", ...at(-5, -0.2), y: 1.2, rot: FACE_E }, // incantation bowl
  { item: 12, kind: "bench", ...at(-5, 1), y: 1.25, rot: FACE_E }, // witch bottle
  { item: 13, kind: "bench", ...at(-5, 2.2), y: 1.2, rot: FACE_E }, // Lamashtu
  // a cabinet in the corner, and a lectern by the chalk circle
  { item: 7, kind: "case", ...at(-4.7, -5.6), y: 0, rot: FACE_E }, // Hand of Glory
  { item: 2, kind: "lectern", ...at(-0.7, 4.6), y: 0, rot: FACE_N + 0.4 }, // Codex Gigas
];

function mirrorSlot(s: OccultSlot): OccultSlot {
  const p = flipPassage(s);
  return { ...s, x: p.x, z: p.z, rot: s.rot + Math.PI };
}

export interface Bulb {
  x: number;
  z: number;
  /** Height (passage-local y) — before any twist. */
  y: number;
  flicker: boolean;
}

const CORRIDOR_BULB_Y = -PASSAGE_DEPTH + CORRIDOR_H - 0.3;

/** Caged bulbs (passage-local, side A + mirrored, and the room's): few and far
 *  between once the corridors are long. The twisted stretch has its own. */
export const BULBS: Bulb[] = (() => {
  const a = [
    { x: 0, z: -0.9, y: 2.75, flicker: false },
    { x: 0, z: -5.4, y: CORRIDOR_H - PASSAGE_DEPTH * 0.5 - 0.3, flicker: true },
    { x: 0, z: -10.8, y: CORRIDOR_BULB_Y, flicker: false },
    { x: APPROACH_X - 0.5, z: TWIST.z, y: CORRIDOR_BULB_Y, flicker: true },
    { x: APPROACH_X, z: -19.5, y: CORRIDOR_BULB_Y, flicker: false },
    { x: APPROACH_X, z: ROOM.z1 + 3.8, y: CORRIDOR_BULB_Y, flicker: true },
  ];
  const room = [
    { ...at(-2.5, 3.5), y: ROOM_CEIL - 0.5, flicker: false },
    { ...at(-2.5, -3.5), y: ROOM_CEIL - 0.5, flicker: true },
  ];
  return [...a, ...a.map((b) => ({ ...b, ...flipPassage(b) })), ...room];
})();

/** Bulbs down the twisted stretch, every 4 m, turned with it — their pools of
 *  light trace the spiral ahead. (Drawn with the corridor, so side B's come
 *  from its mirrored copy.) */
export const TWIST_BULBS: Bulb[] = Array.from({ length: 11 }, (_, i) => ({
  x: TWIST.x0 + 3 + i * 4,
  z: TWIST.z,
  y: CORRIDOR_BULB_Y,
  flicker: i === 2 || i === 6 || i === 9,
}));
