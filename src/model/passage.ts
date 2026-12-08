import type { Hallway, Passage, Room } from "./types";

/**
 * One end of the service passage (§2.8): the hallway its door is in, which side
 * of the passage this is (0 = authored, 1 = its point reflection), and the room
 * whose frame the passage is walked in from here — the hallway's ends[0] room,
 * whose leg the door is on. `other` is the matching end on the far floor.
 */
export interface PassageEnd {
  side: 0 | 1;
  hallway: Hallway;
  roomId: string;
  /** The hallway's ends[0] doorway wall in that room. */
  wall: number;
}

export function passageEnds(
  passage: Passage | undefined,
  hallways: Map<string, Hallway>,
): [PassageEnd, PassageEnd] | null {
  if (!passage) return null;
  const ends = passage.hallways.map((id, side) => {
    const hallway = hallways.get(id);
    return hallway
      ? {
          side: side as 0 | 1,
          hallway,
          roomId: hallway.ends[0].roomId,
          wall: hallway.ends[0].wallIndex,
        }
      : null;
  });
  return ends[0] && ends[1] ? [ends[0], ends[1]] : null;
}

/** The passage end walked from `roomId`'s frame, and the end across from it. */
export function passageFromRoom(
  passage: Passage | undefined,
  hallways: Map<string, Hallway>,
  roomId: string,
): { here: PassageEnd; there: PassageEnd } | null {
  const ends = passageEnds(passage, hallways);
  if (!ends) return null;
  if (ends[0].roomId === roomId) return { here: ends[0], there: ends[1] };
  if (ends[1].roomId === roomId) return { here: ends[1], there: ends[0] };
  return null;
}

/** Which passage side opens off this hallway, if any. */
export function passageSideOf(passage: Passage | undefined, hallwayId: string): 0 | 1 | null {
  if (!passage) return null;
  const i = passage.hallways.indexOf(hallwayId);
  return i === 0 || i === 1 ? i : null;
}

/**
 * Hallways the passage can open off: the room-to-room ones, whose ends[0] is a
 * themed room (the door goes on that end's leg). Never a spoke — its ends[0] is
 * an atrium, whose six doorways leave no rock beside the stair.
 */
export function passageCandidates(
  hallways: Iterable<Hallway>,
  rooms: Map<string, Room>,
): Hallway[] {
  return [...hallways].filter((h) => {
    const r = rooms.get(h.ends[0].roomId);
    return r !== undefined && r.kind !== "atrium";
  });
}

/**
 * Where the lever sends the passage (§2.8): two hallways on different floors,
 * neither of them one it opens off now. Null if the museum is too small.
 */
export function nextPassageRoute(
  current: readonly string[],
  hallways: Map<string, Hallway>,
  rooms: Map<string, Room>,
  random: () => number = Math.random,
): [string, string] | null {
  const pool = passageCandidates(hallways.values(), rooms).filter((h) => !current.includes(h.id));
  const pick = <T>(xs: T[]) => xs[Math.min(xs.length - 1, Math.floor(random() * xs.length))];
  if (pool.length === 0) return null;
  const a = pick(pool);
  const others = pool.filter((h) => h.floorLevel !== a.floorLevel);
  if (others.length === 0) return null;
  return [a.id, pick(others).id];
}

/**
 * Moving the passage while the visitor is inside it: they stay on their side,
 * which now opens off another hallway — so they're re-expressed in that
 * hallway's ends[0] room (from their old room's door wall to the new one's).
 */
export function passageRebase(
  passage: Passage,
  route: [string, string],
  hallways: Map<string, Hallway>,
  roomId: string,
): { toRoomId: string; fromWall: number; toWall: number } | null {
  const here = passageFromRoom(passage, hallways, roomId)?.here;
  const next = passageEnds({ ...passage, hallways: route }, hallways);
  if (!here || !next) return null;
  const to = next[here.side];
  return { toRoomId: to.roomId, fromWall: here.wall, toWall: to.wall };
}

/** An occult object's slot number, from its id ("col-occult-7-…" → 7). */
export function occultSlotNumber(id: string): number | null {
  const m = /^col-occult-(\d+)-/.exec(id);
  return m ? Number(m[1]) : null;
}
