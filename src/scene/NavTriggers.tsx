import { useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import type { Hallway, Passage, Room } from "../model/types";
import { hallwayEndIndex } from "../model/deriveMuseum";
import { passageFromRoom } from "../model/passage";
import {
  ROOM,
  inBox,
  inPassage,
  passageProgress,
  shouldSwapPassage,
  toPassageLocal,
} from "../geometry/passage";
import {
  HALL_LENGTH,
  doorFrame,
  hallProgress,
  inHallway,
  shouldSwap,
  toLocal,
  type Frame,
} from "../geometry/hallway";
import { onPlatform } from "../geometry/lift";
import { useMuseumStore } from "../state/store";

interface Door {
  frame: Frame;
  wall: number;
  hallway: Hallway;
  toRoomId: string;
  toWall: number;
}

/**
 * Per-frame navigation checks for the current room:
 *  - The service passage (§2.8): how far in the visitor is, and — once they
 *    cross the middle of the boiler room — hand over to the far floor's room.
 *  - Hallways (§2.7): which one the visitor is in and how far along (for the HUD
 *    and the audio blend), and — once they pass its midpoint — hand over to the
 *    room at the far end.
 *  - The lift (§2.6): whether the visitor is standing on its platform — the
 *    console only works from there, and the HUD says so.
 */
export function NavTriggers({
  room,
  hallways,
  passage,
}: {
  room: Room;
  hallways: Map<string, Hallway>;
  passage?: Passage;
}) {
  const camera = useThree((s) => s.camera);
  // The service passage (§2.8), if one of its doors is walked from this room.
  const passageEnds = useMemo(
    () => passageFromRoom(passage, hallways, room.id),
    [passage, hallways, room.id],
  );

  const doors = useMemo<Door[]>(() => {
    const list: Door[] = [];
    for (const e of room.exits) {
      if (e.kind !== "doorway" || e.wallIndex === undefined || !e.hallwayId) continue;
      const hallway = hallways.get(e.hallwayId);
      if (!hallway) continue;
      const end = hallwayEndIndex(hallway, room.id);
      if (end < 0) continue;
      list.push({
        frame: doorFrame(e.wallIndex),
        wall: e.wallIndex,
        hallway,
        toRoomId: e.toRoomId,
        toWall: hallway.ends[end === 0 ? 1 : 0].wallIndex,
      });
    }
    return list;
  }, [room, hallways]);

  const isStop = room.kind === "atrium" || room.kind === "entrance";

  useFrame(() => {
    const st = useMuseumStore.getState();
    // Mid-fade, mid-ride, or a room change not yet committed: hold still.
    if (st.isTraveling || st.ride || st.currentRoomId !== room.id) return;

    const x = camera.position.x;
    const z = camera.position.z;

    // --- the service passage (§2.8) ---
    if (passageEnds) {
      const l = toPassageLocal(doorFrame(passageEnds.here.wall), x, z);
      if (inPassage(l)) {
        if (shouldSwapPassage(l)) {
          const { here, there } = passageEnds;
          st.traversePassage(there.roomId, here.wall, there.wall);
          return;
        }
        const p = { t: Math.round(passageProgress(l) * 100) / 100, room: inBox(ROOM, l) };
        if (st.passage?.t !== p.t || st.passage?.room !== p.room) st.setPassage(p);
        if (st.hallway) st.setHallway(null);
        return;
      }
    }
    if (st.passage) st.setPassage(null);

    // --- hallways ---
    let here: { id: string; otherRoomId: string; t: number } | null = null;
    for (const d of doors) {
      const l = toLocal(d.frame, x, z);
      if (!inHallway(l)) continue;
      if (shouldSwap(l)) {
        st.traverseHallway(d.toRoomId, d.wall, d.toWall);
        return;
      }
      const t = Math.round((hallProgress(l) / HALL_LENGTH) * 100) / 100;
      here = { id: d.hallway.id, otherRoomId: d.toRoomId, t };
      break;
    }
    const cur = st.hallway;
    if (cur?.id !== here?.id || cur?.t !== here?.t) st.setHallway(here);

    // --- the lift ---
    const aboard = isStop && onPlatform(x, z);
    if (aboard !== st.onLift) st.setOnLift(aboard);
  });

  return null;
}
