import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group, MeshStandardMaterial } from "three";
import type { Room } from "../../model/types";
import {
  CONSOLE,
  GAP_ANGLES,
  GAP_HALF_ANGLE,
  PLATFORM_RADIUS,
  PLATFORM_THICKNESS,
  RAIL_HEIGHT,
  RAIL_RADIUS,
} from "../../geometry/lift";
import { interactable } from "../../interaction/types";
import { rideState } from "../../navigation/rideState";
import { useMuseumStore } from "../../state/store";
import { stopName } from "../../model/labels";
import { consoleRowY, consoleTexture, platformTexture } from "./liftTextures";

const noRaycast = () => null;
const BRASS = { color: "#b8924a", metalness: 0.75, roughness: 0.32 } as const;
const IRON = { color: "#2b2a2e", metalness: 0.6, roughness: 0.55 } as const;

const PLATE_W = 0.5;
const PLATE_H = 0.44;
const PLATE_TILT = 0.62; // rad back from vertical
const PLATE_Y = 1.22;


/**
 * The lift's platform (§2.6): a round, inlaid marble floor in a brass rim, with
 * a waist-high railing open at two sides, sliding gates that close those sides
 * for the ride, and a small console of floor buttons. It's drawn in the current
 * stop's frame at the ride's height (rideState.y) — and, between rides, always
 * here: it is wherever the visitor is.
 */
export function Lift({ here, stops }: { here: Room; stops: Room[] }) {
  const group = useRef<Group>(null);
  useFrame(() => {
    if (group.current) group.current.position.y = rideState.y;
  });

  return (
    <group ref={group}>
      <PlatformDisc />
      <Railing />
      {GAP_ANGLES.map((a) => (
        <Gate key={a} angle={a} />
      ))}
      <Console here={here} stops={stops} />
    </group>
  );
}

function PlatformDisc() {
  const map = platformTexture();
  return (
    <group>
      <mesh position-y={-PLATFORM_THICKNESS / 2} receiveShadow>
        <cylinderGeometry args={[PLATFORM_RADIUS, PLATFORM_RADIUS, PLATFORM_THICKNESS, 72]} />
        <meshStandardMaterial attach="material-0" {...BRASS} />
        <meshStandardMaterial attach="material-1" map={map} roughness={0.45} />
        <meshStandardMaterial attach="material-2" {...IRON} />
      </mesh>
      {/* underside: a hub and eight ribs, seen when it comes down from above */}
      <mesh position-y={-PLATFORM_THICKNESS - 0.12} raycast={noRaycast}>
        <cylinderGeometry args={[0.45, 0.6, 0.24, 24]} />
        <meshStandardMaterial {...IRON} />
      </mesh>
      {Array.from({ length: 8 }, (_, i) => (
        <mesh
          key={i}
          position={[0, -PLATFORM_THICKNESS - 0.08, 0]}
          rotation-y={(i * Math.PI) / 4}
          raycast={noRaycast}
        >
          <boxGeometry args={[PLATFORM_RADIUS * 1.9, 0.16, 0.08]} />
          <meshStandardMaterial {...IRON} />
        </mesh>
      ))}
    </group>
  );
}

/** An arc of rail at radius `r`, height `y`, from angle a0 to a1 (xz-plane). */
function Arc({ r, y, a0, a1, tube }: { r: number; y: number; a0: number; a1: number; tube: number }) {
  return (
    <group rotation-y={-a0} position-y={y}>
      <mesh rotation-x={Math.PI / 2} raycast={noRaycast} castShadow>
        <torusGeometry args={[r, tube, 8, 40, a1 - a0]} />
        <meshStandardMaterial {...BRASS} />
      </mesh>
    </group>
  );
}

const at = (r: number, a: number): [number, number] => [r * Math.cos(a), r * Math.sin(a)];

function Railing() {
  // Two runs of railing between the openings at ±90°.
  const runs: [number, number][] = [
    [-Math.PI / 2 + GAP_HALF_ANGLE, Math.PI / 2 - GAP_HALF_ANGLE],
    [Math.PI / 2 + GAP_HALF_ANGLE, (3 * Math.PI) / 2 - GAP_HALF_ANGLE],
  ];
  const posts = useMemo(() => {
    const list: { a: number; newel: boolean }[] = [];
    for (const [a0, a1] of runs) {
      const n = Math.round((a1 - a0) / 0.2);
      for (let i = 0; i <= n; i++) list.push({ a: a0 + ((a1 - a0) * i) / n, newel: i === 0 || i === n });
    }
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <group>
      {runs.map(([a0, a1], i) => (
        <group key={i}>
          <Arc r={RAIL_RADIUS} y={RAIL_HEIGHT} a0={a0} a1={a1} tube={0.035} />
          <Arc r={RAIL_RADIUS} y={0.52} a0={a0} a1={a1} tube={0.016} />
        </group>
      ))}
      {posts.map(({ a, newel }, i) => {
        const [x, z] = at(RAIL_RADIUS, a);
        return (
          <group key={i} position={[x, 0, z]}>
            <mesh position-y={RAIL_HEIGHT / 2} raycast={noRaycast} castShadow>
              <cylinderGeometry args={newel ? [0.045, 0.055, RAIL_HEIGHT, 10] : [0.016, 0.02, RAIL_HEIGHT, 6]} />
              <meshStandardMaterial {...BRASS} />
            </mesh>
            {newel && (
              <mesh position-y={RAIL_HEIGHT + 0.07} raycast={noRaycast}>
                <sphereGeometry args={[0.065, 14, 10]} />
                <meshStandardMaterial {...BRASS} />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
}

/** A curved gate that slides across an opening for the ride (rideState.gate),
 *  parked just inside the railing beside it the rest of the time. */
function Gate({ angle }: { angle: number }) {
  const ref = useRef<Group>(null);
  const span = 2 * GAP_HALF_ANGLE;
  const r = RAIL_RADIUS - 0.07;
  useFrame(() => {
    if (ref.current) ref.current.rotation.y = -(1 - rideState.gate) * span * 1.05;
  });
  const a0 = angle - GAP_HALF_ANGLE;
  const bars = 6;
  return (
    <group ref={ref}>
      <Arc r={r} y={RAIL_HEIGHT - 0.04} a0={a0} a1={a0 + span} tube={0.022} />
      <Arc r={r} y={0.12} a0={a0} a1={a0 + span} tube={0.016} />
      {Array.from({ length: bars + 1 }, (_, i) => {
        const [x, z] = at(r, a0 + (span * i) / bars);
        return (
          <mesh key={i} position={[x, (RAIL_HEIGHT - 0.04 + 0.12) / 2, z]} raycast={noRaycast}>
            <cylinderGeometry args={[0.012, 0.012, RAIL_HEIGHT - 0.16, 6]} />
            <meshStandardMaterial {...BRASS} />
          </mesh>
        );
      })}
    </group>
  );
}

/** The console: a slender pedestal with a sloping brass plate, one lit button per
 *  stop. The button for where you are glows; during a ride, the one you chose. */
function Console({ here, stops }: { here: Room; stops: Room[] }) {
  const ride = useMuseumStore((s) => s.ride);
  const rows = useMemo(() => [...stops].reverse(), [stops]); // top floor first
  const names = rows.map(stopName);
  const texture = useMemo(
    () => consoleTexture(names, PLATE_W, PLATE_H),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [names.join("|")],
  );
  useEffect(() => () => texture.dispose(), [texture]);
  const lit = ride ? ride.toRoomId : here.id;

  return (
    <group position={[CONSOLE.x, 0, CONSOLE.z]}>
      {/* pedestal */}
      <mesh position-y={0.05} raycast={noRaycast} castShadow>
        <boxGeometry args={[0.46, 0.1, 0.46]} />
        <meshStandardMaterial color="#e8e1d2" roughness={0.5} />
      </mesh>
      <mesh position-y={0.5} castShadow>
        <cylinderGeometry args={[0.1, 0.13, 0.8, 20]} />
        <meshStandardMaterial color="#e8e1d2" roughness={0.5} />
      </mesh>
      <mesh position-y={0.92} raycast={noRaycast}>
        <cylinderGeometry args={[0.16, 0.11, 0.08, 20]} />
        <meshStandardMaterial {...BRASS} />
      </mesh>
      {/* the sloping plate faces the platform's centre (−x) */}
      <group position-y={PLATE_Y} rotation-y={-Math.PI / 2}>
        <group rotation-x={-PLATE_TILT}>
          <mesh position-z={-0.03} raycast={noRaycast}>
            <boxGeometry args={[PLATE_W + 0.04, PLATE_H + 0.04, 0.05]} />
            <meshStandardMaterial {...IRON} />
          </mesh>
          <mesh raycast={noRaycast}>
            <planeGeometry args={[PLATE_W, PLATE_H]} />
            <meshStandardMaterial map={texture} metalness={0.55} roughness={0.38} />
          </mesh>
          {rows.map((stop, i) => (
            <Button
              key={stop.id}
              y={consoleRowY(i, rows.length) * PLATE_H}
              rowHeight={((0.94 - 0.24) / rows.length) * PLATE_H}
              lit={stop.id === lit}
              data={interactable({
                kind: "lift",
                id: `lift:${stop.id}`,
                label:
                  stop.id === here.id
                    ? `${stopName(stop)} — you are here`
                    : `Ride to ${stopName(stop)} ${stop.floorLevel > here.floorLevel ? "↑" : "↓"}`,
                targetRoomId: stop.id,
                lift: { from: here.floorLevel, to: stop.floorLevel },
              })}
            />
          ))}
        </group>
      </group>
    </group>
  );
}

function Button({
  y,
  rowHeight,
  lit,
  data,
}: {
  y: number;
  rowHeight: number;
  lit: boolean;
  data: ReturnType<typeof interactable>;
}) {
  const mat = useRef<MeshStandardMaterial>(null);
  useFrame(({ clock }) => {
    if (!mat.current) return;
    // The chosen stop pulses while the lift is moving.
    const moving = useMuseumStore.getState().ride !== null;
    mat.current.emissiveIntensity = lit ? (moving ? 1.6 + Math.sin(clock.elapsedTime * 6) : 2.2) : 0;
  });
  const bx = -PLATE_W / 2 + PLATE_W * 0.15;
  return (
    <group position-y={y}>
      <mesh position={[bx, 0, 0.012]} rotation-x={Math.PI / 2} raycast={noRaycast}>
        <cylinderGeometry args={[0.018, 0.02, 0.022, 18]} />
        <meshStandardMaterial
          ref={mat}
          color={lit ? "#ffcf7a" : "#6b5a3a"}
          emissive="#ffae3a"
          emissiveIntensity={lit ? 2.2 : 0}
          metalness={0.3}
          roughness={0.4}
        />
      </mesh>
      {/* the whole row answers the pick-ray, not just the small button */}
      <mesh position-z={0.02} userData={data}>
        <planeGeometry args={[PLATE_W * 0.94, rowHeight * 0.95]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}
