import type { Room } from "../model/types";
import { MAX_WALK_RADIUS, PLAYER_RADIUS } from "../geometry/hexagon";
import {
  CASE_POINTS,
  CASE_RADIUS,
  doorFrame,
  hallWalkSegments,
  toLocal,
  toWorld,
  type Frame,
} from "../geometry/hallway";
import {
  PASSAGE_BLOCKS,
  flipPassage,
  floorYAt,
  inPassage,
  passageFrame,
  passageWalkShapes,
} from "../geometry/passage";
import { CONSOLE, GAP_ANGLES, GAP_HALF_WIDTH, RAIL_RADIUS } from "../geometry/lift";
import {
  ARCH,
  COLUMN_RADIUS,
  COLUMN_X,
  COLUMN_ZS,
  NAVE,
  PLINTHS,
  ROTUNDA_RADIUS,
  WELCOME_PANEL,
} from "../geometry/entrance";

/**
 * Where the visitor may stand (§2.7). A room's walkable area is a union of simple
 * shapes — the room floor (a disk; round the lift, a ring, with the platform's
 * inside and its two openings), each doorway passage, and each hallway's three
 * legs (capsules) — minus a few blocked circles (display cases, columns) and
 * rectangles (plinths). Movement is clamped to it.
 */
export type Shape =
  | { kind: "disk"; x: number; z: number; r: number }
  | { kind: "ring"; x: number; z: number; rIn: number; rOut: number }
  | { kind: "capsule"; ax: number; az: number; bx: number; bz: number; r: number }
  /** An axis-aligned box in a rotated local frame (the boiler room, §2.8). */
  | { kind: "box"; frame: Frame; x0: number; x1: number; z0: number; z1: number };

export interface Circle {
  x: number;
  z: number;
  r: number;
}

/** An axis-aligned rectangle in the room frame. */
export interface Rect {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

export interface WalkArea {
  allow: Shape[];
  block: Circle[];
  blockRects?: Rect[];
  /** Floor height under a point (the passage's stairs, §2.8); 0 if absent. */
  floorY?: (x: number, z: number) => number;
}

const EPS = 1e-4;
/** Half-diagonal of a themed room's centrepiece case (1.3 m square). */
const CENTREPIECE_RADIUS = 0.92;

/** The current room's walkable area — set by the Scene (in the commit that swaps
 *  rooms), read every frame by the player controller. */
export const activeWalkArea: { current: WalkArea | null } = { current: null };

function closestOnSegment(s: Extract<Shape, { kind: "capsule" }>, x: number, z: number) {
  const vx = s.bx - s.ax;
  const vz = s.bz - s.az;
  const len2 = vx * vx + vz * vz || 1;
  const t = Math.max(0, Math.min(1, ((x - s.ax) * vx + (z - s.az) * vz) / len2));
  return { x: s.ax + vx * t, z: s.az + vz * t };
}

export function inShape(s: Shape, x: number, z: number): boolean {
  if (s.kind === "box") {
    const l = toLocal(s.frame, x, z);
    return l.x >= s.x0 - EPS && l.x <= s.x1 + EPS && l.z >= s.z0 - EPS && l.z <= s.z1 + EPS;
  }
  if (s.kind === "disk") return Math.hypot(x - s.x, z - s.z) <= s.r + EPS;
  if (s.kind === "ring") {
    const d = Math.hypot(x - s.x, z - s.z);
    return d >= s.rIn - EPS && d <= s.rOut + EPS;
  }
  const c = closestOnSegment(s, x, z);
  return Math.hypot(x - c.x, z - c.z) <= s.r + EPS;
}

/** Nearest point inside `s` to (x, z). */
export function closestInShape(s: Shape, x: number, z: number): { x: number; z: number } {
  if (inShape(s, x, z)) return { x, z };
  if (s.kind === "box") {
    const l = toLocal(s.frame, x, z);
    return toWorld(s.frame, {
      x: Math.max(s.x0, Math.min(s.x1, l.x)),
      z: Math.max(s.z0, Math.min(s.z1, l.z)),
    });
  }
  if (s.kind === "capsule") {
    const c = closestOnSegment(s, x, z);
    const d = Math.hypot(x - c.x, z - c.z) || 1;
    return { x: c.x + ((x - c.x) / d) * s.r, z: c.z + ((z - c.z) / d) * s.r };
  }
  const dx = x - s.x;
  const dz = z - s.z;
  const d = Math.hypot(dx, dz) || 1;
  const r = s.kind === "disk" ? s.r : d < s.rIn ? s.rIn : s.rOut;
  return { x: s.x + (dx / d) * r, z: s.z + (dz / d) * r };
}

const inRect = (r: Rect, x: number, z: number) =>
  x > r.x0 + EPS && x < r.x1 - EPS && z > r.z0 + EPS && z < r.z1 - EPS;

export function isWalkable(area: WalkArea, x: number, z: number): boolean {
  if (!area.allow.some((s) => inShape(s, x, z))) return false;
  if (area.blockRects?.some((r) => inRect(r, x, z))) return false;
  return !area.block.some((b) => Math.hypot(x - b.x, z - b.z) < b.r - EPS);
}

/** Push a point out of a blocked rectangle through its nearest side. */
function outOfRect(r: Rect, p: { x: number; z: number }): { x: number; z: number } {
  if (!inRect(r, p.x, p.z)) return p;
  const d = [p.x - r.x0, r.x1 - p.x, p.z - r.z0, r.z1 - p.z];
  const m = Math.min(...d);
  if (m === d[0]) return { x: r.x0 - EPS, z: p.z };
  if (m === d[1]) return { x: r.x1 + EPS, z: p.z };
  if (m === d[2]) return { x: p.x, z: r.z0 - EPS };
  return { x: p.x, z: r.z1 + EPS };
}

/**
 * Clamp a desired position into the walkable area, sliding along its edges. Falls
 * back to the previous position if no nearby walkable point is found.
 */
export function clampToWalkArea(
  area: WalkArea,
  x: number,
  z: number,
  prevX: number,
  prevZ: number,
): { x: number; z: number } {
  if (isWalkable(area, x, z)) return { x, z };

  let best: { x: number; z: number } | null = null;
  let bestD = Infinity;
  for (const s of area.allow) {
    let p = closestInShape(s, x, z);
    for (const b of area.block) {
      const dx = p.x - b.x;
      const dz = p.z - b.z;
      const d = Math.hypot(dx, dz);
      if (d < b.r) {
        const k = (b.r + EPS) / (d || 1);
        p = { x: b.x + dx * k, z: b.z + dz * k };
      }
    }
    for (const r of area.blockRects ?? []) p = outOfRect(r, p);
    if (!isWalkable(area, p.x, p.z)) continue;
    const d = Math.hypot(p.x - x, p.z - z);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best ?? { x: prevX, z: prevZ };
}

/**
 * The walkable area of a room in its own frame, including its hallways — and,
 * for the room whose hallway holds a door of the service passage (§2.8), the
 * passage itself: `passage` gives that hallway's ends[0] doorway wall and which
 * side of the passage opens there.
 */
export function roomWalkArea(room: Room, passage?: { wall: number; side: 0 | 1 }): WalkArea {
  const allow: Shape[] = [];
  const block: Circle[] = [];

  let blockRects: Rect[] | undefined;
  if (room.kind === "atrium") {
    // Walk round the lift, or onto it through one of its openings (§2.6).
    liftShapes(allow, block, MAX_WALK_RADIUS);
  } else if (room.kind === "entrance") {
    blockRects = entranceShapes(allow, block);
  } else {
    allow.push({ kind: "disk", x: 0, z: 0, r: MAX_WALK_RADIUS });
    // The centrepiece's glass case (1.3 m square) stands in the middle.
    if (room.centerpiece) block.push({ x: 0, z: 0, r: CENTREPIECE_RADIUS + PLAYER_RADIUS });
  }

  for (const exit of room.exits) {
    if (exit.kind !== "doorway" || exit.wallIndex === undefined) continue;
    const f = doorFrame(exit.wallIndex);
    for (const seg of hallWalkSegments(PLAYER_RADIUS)) {
      const a = toWorld(f, seg.a);
      const b = toWorld(f, seg.b);
      allow.push({ kind: "capsule", ax: a.x, az: a.z, bx: b.x, bz: b.z, r: seg.r });
    }
    for (const c of CASE_POINTS) {
      const w = toWorld(f, c);
      block.push({ x: w.x, z: w.z, r: CASE_RADIUS + PLAYER_RADIUS });
    }
  }

  if (!passage) return { allow, block, blockRects };

  // The service passage (§2.8): symmetric corridors + the boiler room, whose
  // fixtures are authored from side A and so mirror on side B.
  const mount = passageFrame(doorFrame(passage.wall));
  const shapes = passageWalkShapes(PLAYER_RADIUS);
  for (const c of shapes.capsules) {
    const a = toWorld(mount, c.a);
    const b = toWorld(mount, c.b);
    allow.push({ kind: "capsule", ax: a.x, az: a.z, bx: b.x, bz: b.z, r: c.r });
  }
  for (const b of shapes.boxes) allow.push({ kind: "box", frame: mount, ...b });
  for (const c of PASSAGE_BLOCKS) {
    const w = toWorld(mount, passage.side === 1 ? flipPassage(c) : c);
    block.push({ x: w.x, z: w.z, r: c.r + PLAYER_RADIUS });
  }
  const floorY = (x: number, z: number) => {
    const l = toLocal(mount, x, z);
    return inPassage(l) ? floorYAt(l) : 0;
  };
  return { allow, block, blockRects, floorY };
}

/** The floor round the lift out to `rOut` from its axis, the platform inside its
 *  railing, and the railing's two openings between them; the console blocks. */
function liftShapes(allow: Shape[], block: Circle[], rOut: number) {
  const rail = 0.06;
  allow.push({ kind: "ring", x: 0, z: 0, rIn: RAIL_RADIUS + rail + PLAYER_RADIUS, rOut });
  allow.push({ kind: "disk", x: 0, z: 0, r: RAIL_RADIUS - rail - PLAYER_RADIUS });
  for (const a of GAP_ANGLES) {
    const r0 = RAIL_RADIUS - 0.9;
    const r1 = RAIL_RADIUS + 0.9;
    allow.push({
      kind: "capsule",
      ax: r0 * Math.cos(a),
      az: r0 * Math.sin(a),
      bx: r1 * Math.cos(a),
      bz: r1 * Math.sin(a),
      r: GAP_HALF_WIDTH - rail - PLAYER_RADIUS,
    });
  }
  block.push({ x: CONSOLE.x, z: CONSOLE.z, r: CONSOLE.r + PLAYER_RADIUS });
}

/** The entrance hall (§3.3): the rotunda round the lift, the great arch, and the
 *  nave — less its columns, the plinths and the welcome panel. */
function entranceShapes(allow: Shape[], block: Circle[]): Rect[] {
  const pr = PLAYER_RADIUS;
  const id = { x: 0, z: 0, rot: 0 };
  liftShapes(allow, block, ROTUNDA_RADIUS - pr);
  allow.push({
    kind: "box",
    frame: id,
    x0: -ARCH.halfWidth + pr,
    x1: ARCH.halfWidth - pr,
    z0: ROTUNDA_RADIUS - 2.5,
    z1: NAVE.z0 + pr + 0.5,
  });
  allow.push({
    kind: "box",
    frame: id,
    x0: NAVE.x0 + pr,
    x1: NAVE.x1 - pr,
    z0: NAVE.z0 + pr,
    z1: NAVE.z1 - pr,
  });
  for (const z of COLUMN_ZS)
    for (const x of [-COLUMN_X, COLUMN_X]) block.push({ x, z, r: COLUMN_RADIUS + 0.12 + pr });
  block.push({ x: WELCOME_PANEL.x, z: WELCOME_PANEL.z, r: 0.55 + pr });
  return PLINTHS.map((p) => ({ x0: p.x0 - pr, x1: p.x1 + pr, z0: p.z0 - pr, z1: p.z1 + pr }));
}
