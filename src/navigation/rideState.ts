/**
 * Live, per-frame lift values (§2.6), kept out of React state so they can change
 * every frame. Written by the ride (scene/lift/LiftRide), read by the platform,
 * the hatches and the lighting.
 *  - y: the platform's height above the current room's floor
 *  - gate: the railing's gates, 0 open … 1 shut
 *  - hatch: the ceiling hatches the ride passes through, 0 shut … 1 open
 *  - weights: during a ride, how much of each stop's light to show (by level),
 *    summing to 1 — so the light never dips, and the stop arrived at is lit
 *    exactly as it is on its own when the coordinates re-base.
 */
export const rideState = {
  y: 0,
  gate: 0,
  hatch: 0,
  weights: new Map<number, number>(),
};

/** A stop's share of the light right now: all of it, unless a ride says not. */
export function lightWeight(level: number): number {
  return rideState.weights.get(level) ?? 1;
}
