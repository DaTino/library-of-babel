import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { HemisphereLight, PointLight } from "three";
import type { RoomTheme } from "../model/types";
import { WALL_HEIGHT } from "../geometry/hexagon";
import { lightWeight } from "../navigation/rideState";

const CENTRE: [number, number, number][] = [[0, WALL_HEIGHT - 0.6, 0]];

/**
 * Per-culture lighting (§6.4). Kept bright enough to read spines and art. A room
 * has one key light at the centre of its ceiling; the atrium, whose centre is
 * the lift (§2.6), hangs several lanterns instead (`keys`), sharing the same
 * total brightness.
 *
 * During a lift ride every stop it passes is on screen at once, stacked. Each
 * stop's lights are scaled by its share of the light (`lightWeight`, by level),
 * which moves smoothly from the stop left to the stop arrived at — so each is
 * lit exactly as it is on its own when the ride re-bases.
 */
export function RoomLighting({
  theme,
  level,
  keys = CENTRE,
}: {
  theme: RoomTheme;
  level: number;
  keys?: [number, number, number][];
}) {
  const lights = useRef<(PointLight | null)[]>([]);
  const hemi = useRef<HemisphereLight>(null);
  // Spread the key brightness over the lights (a little extra, since each sits
  // closer to some walls than one central light would).
  const base = (theme.keyLight.intensity * 20 * (keys.length > 1 ? 1.4 : 1)) / keys.length;
  const hemiBase = theme.ambientLight.intensity + 0.5;

  useFrame(() => {
    const w = lightWeight(level);
    for (const l of lights.current) if (l) l.intensity = base * w;
    if (hemi.current) hemi.current.intensity = hemiBase * w;
  });

  return (
    <>
      <hemisphereLight
        ref={hemi}
        color={theme.keyLight.color}
        groundColor={theme.ambientLight.color}
        intensity={hemiBase * lightWeight(level)}
      />
      {keys.map((p, i) => (
        <pointLight
          key={i}
          ref={(l) => {
            lights.current[i] = l;
          }}
          color={theme.keyLight.color}
          intensity={base * lightWeight(level)}
          position={p}
          distance={24}
          decay={2}
        />
      ))}
    </>
  );
}
