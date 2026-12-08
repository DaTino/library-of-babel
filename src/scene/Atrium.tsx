import { useMemo } from "react";
import { Billboard } from "@react-three/drei";
import { AdditiveBlending } from "three";
import type { Room } from "../model/types";
import { wallTransform } from "../geometry/hexagon";
import { ATRIUM_HEIGHT } from "../geometry/lift";
import { HexShell, type WallWindow } from "./HexShell";
import { RoomLighting } from "./RoomLighting";
import { ExitWall, type IntroText } from "./walls/ExitWall";
import { roomDisplayName } from "../model/labels";
import { DEFAULT_FLOOR_INTRO, FLOOR_INTROS } from "../data/introductions";
import { sharedTextures } from "./canvasTextures";
import { LiftShaft } from "./lift/LiftShaft";
import { SunBeam, Sunlight } from "./sun";
import { SUN } from "../geometry/sun";

const LANTERN_R = 4.1;
const LANTERN_Y = 4.9;
/** Three lanterns around the lift (which fills the atrium's centre). */
const LANTERNS: [number, number, number][] = [90, 210, 330].map((deg) => {
  const a = (deg * Math.PI) / 180;
  return [LANTERN_R * Math.cos(a), LANTERN_Y, LANTERN_R * Math.sin(a)];
});

/** A half-round "thermal" window over every door (the classical baths' window). */
const CLERESTORY: WallWindow = { sill: 4.62, radius: 2.05 };
/** Pilasters flank each door; an entablature runs round the room above them. */
const PILASTER_X = 2.45;
const ENTABLATURE_Y = 4.1;

const STONE = "#ebe4d4";
const GILT = "#d8bf86";
const noRaycast = () => null;

/** The atrium hub (§3.2): hexagonal, all 6 walls are signed/color-cued doorways.
 *  Taller than the galleries, in pale stone, with a window over every door that
 *  lets the sun in (v0.22); lanterns hang round the lift at its centre (§2.6).
 *  `lift` says what the shaft does here: a pit below the lowest stop, and a
 *  skylight over the highest. */
export function Atrium({
  room,
  rooms,
  floorTitle,
  lift,
}: {
  room: Room;
  rooms: Map<string, Room>;
  floorTitle: string;
  lift: { below: boolean; above: number | null };
}) {
  const floorId = room.id.split(":")[0];
  const fi = FLOOR_INTROS[floorId] ?? DEFAULT_FLOOR_INTRO;
  const intro: IntroText = {
    heading: "The Atrium",
    title: floorTitle,
    dates: fi.dates,
    text: fi.text,
  };
  return (
    <group>
      <RoomLighting theme={room.theme} level={room.floorLevel} keys={LANTERNS} />
      <Sunlight level={room.floorLevel} intensity={1.2} />
      <HexShell room={room} height={ATRIUM_HEIGHT} clerestory={CLERESTORY} />
      <Classical />
      <Windows />
      {LANTERNS.map((p, i) => (
        <Lantern key={i} position={p} />
      ))}
      <LiftShaft level={room.floorLevel} below={lift.below} above={lift.above} />

      {room.exits
        .filter((exit) => exit.kind === "doorway")
        .map((exit) => (
          <ExitWall
            key={exit.toRoomId}
            exit={exit}
            sign={roomDisplayName(exit.toRoomId)}
            accent={rooms.get(exit.toRoomId)?.theme.palette[0]}
            intro={intro}
          />
        ))}
    </group>
  );
}

/** Pilasters either side of every door and an entablature round the room. */
function Classical() {
  return (
    <>
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const t = wallTransform(i);
        return (
          <group key={i} position={[t.position[0], 0, t.position[2]]} rotation-y={t.rotationY}>
            {[-PILASTER_X, PILASTER_X].map((x) => (
              <group key={x} position-x={x}>
                <mesh position={[0, 0.16, 0.08]} raycast={noRaycast}>
                  <boxGeometry args={[0.6, 0.32, 0.16]} />
                  <meshStandardMaterial color={STONE} roughness={0.6} />
                </mesh>
                <mesh position={[0, (0.32 + ENTABLATURE_Y - 0.28) / 2, 0.05]} raycast={noRaycast}>
                  <boxGeometry args={[0.46, ENTABLATURE_Y - 0.6, 0.1]} />
                  <meshStandardMaterial color={STONE} roughness={0.55} />
                </mesh>
                <mesh position={[0, ENTABLATURE_Y - 0.14, 0.08]} raycast={noRaycast}>
                  <boxGeometry args={[0.62, 0.28, 0.16]} />
                  <meshStandardMaterial color={GILT} metalness={0.35} roughness={0.45} />
                </mesh>
              </group>
            ))}
            {/* architrave, frieze and cornice */}
            <mesh position={[0, ENTABLATURE_Y + 0.17, 0.07]} raycast={noRaycast}>
              <boxGeometry args={[t.width, 0.34, 0.14]} />
              <meshStandardMaterial color={STONE} roughness={0.6} />
            </mesh>
            <mesh position={[0, ENTABLATURE_Y + 0.38, 0.12]} raycast={noRaycast}>
              <boxGeometry args={[t.width, 0.09, 0.24]} />
              <meshStandardMaterial color={GILT} metalness={0.35} roughness={0.45} />
            </mesh>
          </group>
        );
      })}
    </>
  );
}

/** The glazing and frame of each window, and a shaft of sun through each one
 *  that faces it. */
function Windows() {
  const beams = useMemo(() => {
    const list: { outline: [number, number, number][]; strength: number }[] = [];
    for (let i = 0; i < 6; i++) {
      const t = wallTransform(i);
      // Outward normal of the wall (local −Z) in the room frame.
      const nx = -Math.sin(t.rotationY);
      const nz = -Math.cos(t.rotationY);
      const facing = nx * SUN.x + nz * SUN.z;
      if (facing < 0.25) continue;
      const outline: [number, number, number][] = [];
      const R = CLERESTORY.radius * 0.96;
      for (let k = 0; k <= 16; k++) {
        const th = (k / 16) * Math.PI;
        const lx = R * Math.cos(th);
        const ly = CLERESTORY.sill + R * Math.sin(th);
        // local (lx, ly, 0) → room frame
        outline.push([
          t.position[0] + lx * Math.cos(t.rotationY),
          ly,
          t.position[2] - lx * Math.sin(t.rotationY),
        ]);
      }
      list.push({ outline, strength: Math.min(1, facing * 1.1) });
    }
    return list;
  }, []);

  return (
    <>
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const t = wallTransform(i);
        const nx = -Math.sin(t.rotationY);
        const nz = -Math.cos(t.rotationY);
        const sunny = nx * SUN.x + nz * SUN.z > 0.25;
        return (
          <group key={i} position={[t.position[0], 0, t.position[2]]} rotation-y={t.rotationY}>
            <group position-y={CLERESTORY.sill}>
              {/* the glass, just outside the wall: bright sky, warmer where the sun is */}
              <mesh position-z={-0.09} raycast={noRaycast}>
                <circleGeometry args={[CLERESTORY.radius + 0.02, 32, 0, Math.PI]} />
                <meshBasicMaterial color={sunny ? "#fff6e2" : "#e6eef4"} toneMapped={false} />
              </mesh>
              {/* frame: the arch, the sill and two mullions */}
              <mesh position-z={0.03} raycast={noRaycast}>
                <torusGeometry args={[CLERESTORY.radius, 0.08, 8, 32, Math.PI]} />
                <meshStandardMaterial color={STONE} roughness={0.55} />
              </mesh>
              <mesh position={[0, 0.03, 0.06]} raycast={noRaycast}>
                <boxGeometry args={[CLERESTORY.radius * 2 + 0.3, 0.1, 0.22]} />
                <meshStandardMaterial color={STONE} roughness={0.55} />
              </mesh>
              {[-1, 1].map((s) => {
                const x = (s * CLERESTORY.radius) / 3;
                const h = Math.sqrt(CLERESTORY.radius ** 2 - x * x);
                return (
                  <mesh key={s} position={[x, h / 2, -0.04]} raycast={noRaycast}>
                    <boxGeometry args={[0.07, h, 0.07]} />
                    <meshStandardMaterial color="#6d5a3a" metalness={0.4} roughness={0.5} />
                  </mesh>
                );
              })}
            </group>
          </group>
        );
      })}
      {beams.map((b, i) => (
        <SunBeam key={i} outline={b.outline} strength={b.strength} />
      ))}
    </>
  );
}

/** A hanging lantern: rod, cap, glowing glass and a halo (its light is in RoomLighting). */
function Lantern({ position }: { position: [number, number, number] }) {
  const glow = sharedTextures().glow;
  const rod = ATRIUM_HEIGHT - position[1] - 0.3;
  return (
    <group position={position}>
      <mesh position-y={0.3 + rod / 2} raycast={noRaycast}>
        <cylinderGeometry args={[0.012, 0.012, rod, 6]} />
        <meshStandardMaterial color="#2a241c" metalness={0.5} roughness={0.5} />
      </mesh>
      <mesh position-y={0.27} raycast={noRaycast}>
        <coneGeometry args={[0.2, 0.14, 6]} />
        <meshStandardMaterial color="#2a241c" metalness={0.5} roughness={0.5} />
      </mesh>
      <mesh raycast={noRaycast}>
        <cylinderGeometry args={[0.15, 0.13, 0.4, 6]} />
        <meshBasicMaterial color="#ffd994" toneMapped={false} />
      </mesh>
      <mesh position-y={-0.22} raycast={noRaycast}>
        <cylinderGeometry args={[0.16, 0.12, 0.05, 6]} />
        <meshStandardMaterial color="#2a241c" metalness={0.5} roughness={0.5} />
      </mesh>
      <Billboard>
        <mesh raycast={noRaycast}>
          <planeGeometry args={[1.6, 1.6]} />
          <meshBasicMaterial
            map={glow}
            color="#ffcf80"
            transparent
            opacity={0.35}
            blending={AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </Billboard>
    </group>
  );
}
