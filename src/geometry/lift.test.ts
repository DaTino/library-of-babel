import { describe, expect, it } from "vitest";
import {
  ATRIUM_HEIGHT,
  ENTRANCE_DROP,
  ENTRANCE_HEIGHT,
  ENTRANCE_LEVEL,
  FLOOR_TO_FLOOR,
  PLATFORM_RADIUS,
  RAIL_RADIUS,
  WELL_RADIUS,
  hatchesFor,
  onPlatform,
  rideDuration,
  rideEase,
  stopCeiling,
  stopHeight,
} from "./lift";
import { APOTHEM } from "./hexagon";
import { HALL_HEIGHT } from "./hallway";

describe("the lift (§2.6)", () => {
  it("stacks its stops in one shaft, each above the last one's ceiling", () => {
    const levels = [ENTRANCE_LEVEL, 0, 1, 2];
    for (let i = 1; i < levels.length; i++) {
      const below = levels[i - 1];
      const gap = stopHeight(levels[i]) - stopHeight(below);
      expect(gap).toBeGreaterThan(stopCeiling(below)); // a slab between them
    }
    expect(stopHeight(0)).toBe(0);
    expect(stopHeight(1)).toBe(FLOOR_TO_FLOOR);
    expect(stopHeight(ENTRANCE_LEVEL)).toBe(-ENTRANCE_DROP);
    expect(stopCeiling(ENTRANCE_LEVEL)).toBe(ENTRANCE_HEIGHT);
  });

  it("keeps the entrance hall below the ground floor's hallways, whatever runs above", () => {
    // During a ride both are drawn, stacked: the hall's roof must stay under the
    // ground floor (and the hallways' floor, which is level with it).
    expect(ENTRANCE_HEIGHT + 0.7).toBeLessThan(ENTRANCE_DROP); // skylight glass included
    expect(ATRIUM_HEIGHT).toBeGreaterThan(HALL_HEIGHT);
  });

  it("fits the platform in its well, and the well in the atrium", () => {
    expect(PLATFORM_RADIUS).toBeLessThan(WELL_RADIUS);
    expect(RAIL_RADIUS).toBeLessThan(PLATFORM_RADIUS);
    expect(WELL_RADIUS + 2).toBeLessThan(APOTHEM); // room to walk round it
    expect(onPlatform(0, 0)).toBe(true);
    expect(onPlatform(RAIL_RADIUS, 0)).toBe(false);
  });

  it("rides smoothly: eased from rest to rest, a little longer for a longer ride", () => {
    expect(rideEase(0)).toBe(0);
    expect(rideEase(1)).toBeCloseTo(1);
    let prev = 0;
    for (let s = 0.01; s <= 1; s += 0.01) {
      const y = rideEase(s);
      expect(y).toBeGreaterThanOrEqual(prev);
      prev = y;
    }
    // gentle at both ends
    expect(rideEase(0.02)).toBeLessThan(0.005);
    expect(1 - rideEase(0.98)).toBeLessThan(0.005);
    expect(rideDuration(16)).toBeGreaterThan(rideDuration(8));
    // never faster than ~4.5 m/s at its peak
    for (const d of [8, 14, 16, 22, 30]) {
      const peak = ((Math.PI / 2) * d) / rideDuration(d);
      expect(peak).toBeLessThan(4.5);
    }
  });

  it("opens the hatches between the stops a ride passes, and no others", () => {
    expect(hatchesFor(0, 1)).toEqual([0]);
    expect(hatchesFor(1, 0)).toEqual([0]);
    expect(hatchesFor(ENTRANCE_LEVEL, 2)).toEqual([-1, 0, 1]);
    expect(hatchesFor(2, 0)).toEqual([0, 1]);
  });
});
