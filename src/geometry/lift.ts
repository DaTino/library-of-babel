/**
 * The lift (§2.6, v0.22). A round platform at the centre of every atrium (and of
 * the entrance hall's rotunda) carries the visitor between floors. It rides one
 * straight vertical shaft through the whole building, so the stops are stacked
 * for real — Euclidean — and a ride can draw every stop it passes, then re-base
 * the coordinates when it arrives.
 *
 * Coordinates are each stop's own room frame: the lift's axis at the origin, the
 * stop's floor at y = 0. `stopHeight` places a stop in the shaft.
 */

/** Vertical distance between consecutive gallery floors (atrium + slab). */
export const FLOOR_TO_FLOOR = 8;
/** The atria are taller than the galleries, for their clerestory windows. */
export const ATRIUM_HEIGHT = 7;

/** The entrance hall sits below the ground floor, as level −1. */
export const ENTRANCE_LEVEL = -1;
/** How far the ground floor stands above the entrance hall's floor. */
export const ENTRANCE_DROP = 14;
/** Height of the entrance rotunda's crown, where the shaft leaves it. */
export const ENTRANCE_HEIGHT = 13;

/** The platform, the hole it rides through, and its railing. */
export const PLATFORM_RADIUS = 2.3;
export const PLATFORM_THICKNESS = 0.32;
export const WELL_RADIUS = 2.42;
export const RAIL_RADIUS = 2.12;
export const RAIL_HEIGHT = 1.02;
/** The railing's two openings face ±z. */
export const GAP_ANGLES = [Math.PI / 2, -Math.PI / 2] as const;
export const GAP_HALF_WIDTH = 0.8;
export const GAP_HALF_ANGLE = Math.asin(GAP_HALF_WIDTH / RAIL_RADIUS);
/** The console's pedestal, on the platform's +x side, facing its centre. */
export const CONSOLE = { x: 1.38, z: 0, r: 0.3 } as const;

/** Gates close (and the hatches open) before moving; the reverse on arrival. */
export const GATE_TIME = 0.8;

/** Height of a stop's floor in the shaft, from the ground floor's. */
export function stopHeight(level: number): number {
  return level === ENTRANCE_LEVEL ? -ENTRANCE_DROP : level * FLOOR_TO_FLOOR;
}

/** How high a stop's ceiling is above its floor — where the shaft leaves it. */
export function stopCeiling(level: number): number {
  return level === ENTRANCE_LEVEL ? ENTRANCE_HEIGHT : ATRIUM_HEIGHT;
}

/** Seconds to travel `distance` metres: a gentle start and stop, ~3 m/s between. */
export function rideDuration(distance: number): number {
  return 2 + Math.abs(distance) / 3.2;
}

/** Fraction of the way travelled at fraction `s` of the ride's time: eased in and
 *  out, so the platform never jolts. */
export function rideEase(s: number): number {
  const t = Math.min(1, Math.max(0, s));
  return 0.5 - 0.5 * Math.cos(Math.PI * t);
}

/** Inside the railing — where the console works and the ride carries you. */
export function onPlatform(x: number, z: number): boolean {
  return Math.hypot(x, z) < RAIL_RADIUS - 0.05;
}

/** Levels whose ceiling hatch opens for a ride between `a` and `b`: every stop
 *  the platform rises out of (going up) or descends into (going down). */
export function hatchesFor(a: number, b: number): number[] {
  const out: number[] = [];
  for (let l = Math.min(a, b); l < Math.max(a, b); l++) out.push(l);
  return out;
}
