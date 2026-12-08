import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import type { Room } from "../../model/types";
import { EYE_HEIGHT } from "../../geometry/hexagon";
import {
  FLOOR_TO_FLOOR,
  GATE_TIME,
  rideDuration,
  rideEase,
  stopHeight,
} from "../../geometry/lift";
import { rideState } from "../../navigation/rideState";
import { useMuseumStore } from "../../state/store";
import { audioEngine } from "../../audio/AudioEngine";

const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

interface Plan {
  t: number;
  dy: number;
  duration: number;
  from: number;
  levels: number[];
}

/**
 * Runs a lift ride (§2.6): the gates slide shut and the hatches overhead (or
 * underfoot) part; the platform carries the visitor up or down the shaft past
 * every stop in between; then the gates open and the store re-bases into the
 * stop arrived at. Height is scripted; look stays free, and the visitor keeps
 * their spot on the platform. Each stop's light is weighted by how near the
 * platform is to it, so the stop arrived at is lit as it always is.
 */
export function LiftRide({ room, stops }: { room: Room; stops: Room[] }) {
  const camera = useThree((s) => s.camera);
  const plan = useRef<Plan | null>(null);

  useFrame((_, rawDt) => {
    const st = useMuseumStore.getState();
    const ride = st.ride;
    if (!ride || st.currentRoomId !== room.id) {
      plan.current = null;
      return;
    }
    const dt = Math.min(rawDt, 0.1);

    if (!plan.current) {
      const dy = stopHeight(ride.to) - stopHeight(ride.from);
      const lo = Math.min(ride.from, ride.to);
      const hi = Math.max(ride.from, ride.to);
      plan.current = {
        t: 0,
        dy,
        duration: rideDuration(dy),
        from: ride.from,
        levels: stops.map((s) => s.floorLevel).filter((l) => l >= lo && l <= hi),
      };
      audioEngine.liftStart(GATE_TIME + plan.current.duration);
    }

    const p = plan.current;
    p.t += dt;
    const g = GATE_TIME;

    if (p.t < g) {
      // Gates shut, hatches part.
      rideState.gate = smooth(p.t / g);
      rideState.hatch = smooth(p.t / g);
      rideState.y = 0;
    } else if (p.t < g + p.duration) {
      rideState.gate = 1;
      rideState.hatch = 1;
      rideState.y = p.dy * rideEase((p.t - g) / p.duration);
    } else if (p.t < 2 * g + p.duration) {
      // Arrived: gates open; the hatches we came through close behind us.
      const k = smooth((p.t - g - p.duration) / g);
      rideState.gate = 1 - k;
      rideState.hatch = 1 - k;
      rideState.y = p.dy;
    } else {
      rideState.gate = 0;
      rideState.hatch = 0;
      plan.current = null;
      audioEngine.liftArrive();
      // CameraRig shifts the camera (and resets rideState) in the commit that
      // swaps the scene to the stop arrived at.
      st.finishRide(-p.dy);
      return;
    }
    camera.position.y = rideState.y + EYE_HEIGHT;

    // Share the light out by how near the platform is to each stop.
    const base = stopHeight(p.from);
    let sum = 0;
    const raw = p.levels.map((l) => {
      const w = Math.max(0, 1 - Math.abs(rideState.y - (stopHeight(l) - base)) / FLOOR_TO_FLOOR);
      sum += w;
      return w;
    });
    rideState.weights.clear();
    p.levels.forEach((l, i) => rideState.weights.set(l, sum > 0 ? raw[i] / sum : 0));
  });

  return null;
}
