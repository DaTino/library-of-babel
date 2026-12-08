import { ENTRANCE_HEIGHT } from "./lift";

/**
 * The entrance hall (§3.3, v0.22): a long, colonnaded nave in white marble under
 * a glass roof, with the street doors at one end and, at the other, a domed
 * rotunda whose floor is the lift's lowest stop (§2.6). Two dinosaur skeletons
 * stand on plinths either side of the aisle.
 *
 * Room frame: the lift's axis at the origin, the rotunda round it, the nave
 * running away along +z to the doors. The visitor starts at the doors facing −z.
 */

export const ROTUNDA_RADIUS = 7.5;
/** The rotunda's drum (straight walls); its saucer dome rises from there to
 *  the crown, where the lift's shaft leaves it (ENTRANCE_HEIGHT). */
export const ROTUNDA_WALL = 10;
export const DOME_CROWN = ENTRANCE_HEIGHT;
/** The great arch between the rotunda and the nave: straight jambs, a round head. */
export const ARCH = { halfWidth: 4.6, spring: 4.4 } as const;
export const ARCH_TOP = ARCH.spring + ARCH.halfWidth;
/** The nave's end wall stands where the rotunda's drum is exactly as wide as the
 *  arch, so the drum meets the wall at the arch's jambs. */
export const NAVE = {
  x0: -12,
  x1: 12,
  z0: Math.sqrt(ROTUNDA_RADIUS ** 2 - ARCH.halfWidth ** 2),
  z1: 54,
} as const;
export const NAVE_HEIGHT = 12;
/** The glazed part of the nave's ceiling. */
export const SKYLIGHT = { x0: -6.5, x1: 6.5, z0: 9, z1: 51 } as const;
/** The street doors, in the nave's far wall. */
export const STREET_DOOR = { halfWidth: 2.2, height: 6.4 } as const;

/** Colonnades either side of the nave; the aisles behind them are walkable. */
export const COLUMN_X = 9.2;
export const COLUMN_RADIUS = 0.5;
export const COLUMN_HEIGHT = 8.85;
export const COLUMN_ZS: number[] = Array.from({ length: 9 }, (_, i) => 11.5 + i * 5);
/** Tall arched windows in the side walls, one per bay between the columns. */
export const WINDOW_ZS: number[] = Array.from({ length: 8 }, (_, i) => 14 + i * 5);
export const WINDOW = { halfWidth: 1.2, sill: 3.6, spring: 7.6 } as const;

/** A plinth, axis-aligned in the room frame (metres), and its height. */
export interface Plinth {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  h: number;
}

/** The sauropod walks in toward the rotunda on the left; the tyrannosaur
 *  turns to meet the visitor on the right. */
export const SAUROPOD_PLINTH: Plinth = { x0: -8, x1: -2.6, z0: 13, z1: 41, h: 0.45 };
export const TREX_PLINTH: Plinth = { x0: 2.6, x1: 8, z0: 27, z1: 45, h: 0.45 };
export const PLINTHS = [SAUROPOD_PLINTH, TREX_PLINTH];

/** Each skeleton's place: its hips over (x, z), facing yaw (local +x → world). */
export const SAUROPOD_MOUNT = { x: -5.3, z: 28.5, yaw: Math.PI / 2 + 0.04 } as const;
export const TREX_MOUNT = { x: 5.4, z: 35.4, yaw: -1.93 } as const;

/** A freestanding panel of introductory text near the doors. */
export const WELCOME_PANEL = { x: -3.4, z: 48.5, rot: 0.45 } as const;

/** Where a visit starts: just inside the street doors, looking down the nave. */
export const SPAWN = { x: 0, z: 50.5, yaw: 0 } as const;
