import { describe, expect, it } from "vitest";
import { FLOORS } from "../config/layout";
import { placeholderContent } from "../data/placeholder";
import { deriveMuseum, hallwaysById, roomsById } from "./deriveMuseum";
import {
  nextPassageRoute,
  passageCandidates,
  passageEnds,
  passageFromRoom,
  passageRebase,
} from "./passage";

const museum = deriveMuseum(FLOORS, placeholderContent);
const hallways = hallwaysById(museum);
const rooms = roomsById(museum);
const passage = museum.passage!;

/** A repeatable stand-in for Math.random. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

describe("the lever moves the service passage (§2.8)", () => {
  it("only opens off room-to-room hallways — never an atrium's", () => {
    const pool = passageCandidates(hallways.values(), rooms);
    expect(pool.length).toBe(museum.floors.length * 6);
    for (const h of pool) expect(rooms.get(h.ends[0].roomId)?.kind).not.toBe("atrium");
    // the configured pair qualifies too
    for (const id of passage.hallways) expect(pool.some((h) => h.id === id)).toBe(true);
  });

  it("picks two other hallways, on different floors", () => {
    const random = seeded(7);
    let route: [string, string] = passage.hallways;
    for (let i = 0; i < 50; i++) {
      const next = nextPassageRoute(route, hallways, rooms, random)!;
      expect(next).not.toBeNull();
      const [a, b] = next.map((id) => hallways.get(id)!);
      expect(a.floorLevel).not.toBe(b.floorLevel);
      for (const id of next) expect(route).not.toContain(id);
      route = next;
    }
  });

  it("re-bases the visitor onto their own side's new hallway", () => {
    const route = nextPassageRoute(passage.hallways, hallways, rooms, seeded(3))!;
    const [side0, side1] = passageEnds(passage, hallways)!;
    const moved = passageEnds({ ...passage, hallways: route }, hallways)!;
    for (const [here, to] of [
      [side0, moved[0]],
      [side1, moved[1]],
    ] as const) {
      const r = passageRebase(passage, route, hallways, here.roomId)!;
      expect(r).toEqual({ toRoomId: to.roomId, fromWall: here.wall, toWall: to.wall });
      // and from the new room, that's the same side of the moved passage
      const after = passageFromRoom({ ...passage, hallways: route }, hallways, r.toRoomId)!;
      expect(after.here.side).toBe(here.side);
    }
    // not walking the passage from this room: nothing to re-base
    expect(passageRebase(passage, route, hallways, "floor-1:atrium")).toBeNull();
  });
});
