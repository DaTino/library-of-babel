import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Color, Fog } from "three";
import type { Room } from "../model/types";
import { useMuseumStore } from "../state/store";
import { STAIR_FOOT_T } from "../geometry/passage";
import { rideState } from "../navigation/rideState";

interface Air {
  near: number;
  far: number;
  color: Color;
}

/** The galleries and hallways keep the dim, close air they've always had; the
 *  sunlit atria and the entrance hall are clear and pale (v0.22); below the
 *  Library, in the service passage (§2.8), it's thick and sooty. */
const GALLERY: Air = { near: 10, far: 30, color: new Color("#07070a") };
const SUNLIT: Air = { near: 24, far: 75, color: new Color("#e6e0d4") };
const ENTRANCE: Air = { near: 40, far: 120, color: new Color("#e7e9e8") };
const BELOW: Air = { near: 2.5, far: 17, color: new Color("#0b0706") };

const airOf = (room: Room | undefined): Air =>
  room?.kind === "entrance" ? ENTRANCE : room?.kind === "atrium" ? SUNLIT : GALLERY;

const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

/**
 * The air (fog) where the visitor is. Walking a hallway it blends from the room
 * behind to the room ahead — symmetric in t, so it doesn't jump at the hand-over;
 * riding the lift it blends between the stops by their share of the light; going
 * down into the service passage it closes in by the foot of the stair. Fog
 * depends only on distance, so it's the same in either frame of a hand-over.
 */
export function Atmosphere({ room, rooms }: { room: Room; rooms: Map<string, Room> }) {
  const scene = useThree((s) => s.scene);
  const last = useRef<string | null>(null);
  const target = useRef({ near: 0, far: 0, color: new Color() });

  useFrame((_, dt) => {
    const fog = scene.fog;
    if (!(fog instanceof Fog)) return;
    const st = useMuseumStore.getState();
    const t = target.current;
    const here = airOf(room);

    if (st.ride && rideState.weights.size > 0) {
      // Between stops: their airs, weighted (all stops are sunlit or the hall).
      t.near = 0;
      t.far = 0;
      t.color.setRGB(0, 0, 0);
      for (const [level, w] of rideState.weights) {
        const a = level === room.floorLevel ? here : level < 0 ? ENTRANCE : SUNLIT;
        t.near += a.near * w;
        t.far += a.far * w;
        t.color.r += a.color.r * w;
        t.color.g += a.color.g * w;
        t.color.b += a.color.b * w;
      }
    } else if (st.passage) {
      const k = Math.min(1, st.passage.t / STAIR_FOOT_T);
      t.near = here.near + (BELOW.near - here.near) * k;
      t.far = here.far + (BELOW.far - here.far) * k;
      t.color.copy(here.color).lerp(BELOW.color, k);
    } else if (st.hallway) {
      const there = airOf(rooms.get(st.hallway.otherRoomId));
      const k = smooth(st.hallway.t);
      t.near = here.near + (there.near - here.near) * k;
      t.far = here.far + (there.far - here.far) * k;
      t.color.copy(here.color).lerp(there.color, k);
    } else {
      t.near = here.near;
      t.far = here.far;
      t.color.copy(here.color);
    }

    // A jump (spawn, R) lands in the new air at once; walking eases into it.
    const jumped = last.current !== room.id && !st.hallway && !st.passage;
    last.current = room.id;
    const ease = jumped ? 1 : Math.min(1, dt * 3);
    fog.near += (t.near - fog.near) * ease;
    fog.far += (t.far - fog.far) * ease;
    fog.color.lerp(t.color, ease);
  });
  return null;
}
