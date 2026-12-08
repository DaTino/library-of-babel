import type { Room } from "../model/types";
import { EYE_HEIGHT } from "../geometry/hexagon";
import { SPAWN } from "../geometry/entrance";

export interface EntryTransform {
  position: [number, number, number];
  /** Y-rotation so the camera faces the room center on arrival. */
  yaw: number;
}

// Stand a little inside the entry doorway, looking toward the center — far
// enough out to clear the atrium's lift (§2.6).
const ENTRY_RADIUS = 4.2;
// An atrium with no known origin: between the lift and a doorway, facing that
// doorway (and the hallway beyond it).
const DEFAULT_ENTRY: EntryTransform = { position: [0, EYE_HEIGHT, 4.2], yaw: Math.PI };
// The entrance hall (§3.3): just inside the street doors, looking down the nave.
const ENTRANCE_ENTRY: EntryTransform = {
  position: [SPAWN.x, EYE_HEIGHT, SPAWN.z],
  yaw: SPAWN.yaw,
};

/**
 * Where to place the camera when arriving in `room` by a jump (§2.4) — the first
 * spawn (at the entrance hall's doors, §3.3), or R → atrium. We enter at the doorway that leads back to where we came
 * from, standing just inside it and facing the room's center. Hallway and stair
 * arrivals don't come through here: those carry the visitor's pose over
 * continuously (§2.7), and so do lift rides (§2.6).
 */
export function entryTransform(room: Room, fromRoomId: string | null): EntryTransform {
  if (room.kind === "entrance") return ENTRANCE_ENTRY;
  const back = room.exits.find((e) => e.toRoomId === fromRoomId && e.wallIndex !== undefined);
  if (!back || back.wallIndex === undefined) return DEFAULT_ENTRY;

  const phi = ((back.wallIndex * 60 + 30) * Math.PI) / 180;
  const x = ENTRY_RADIUS * Math.cos(phi);
  const z = ENTRY_RADIUS * Math.sin(phi);
  return { position: [x, EYE_HEIGHT, z], yaw: Math.atan2(x, z) };
}
