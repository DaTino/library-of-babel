import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { Billboard } from "@react-three/drei";
import {
  AdditiveBlending,
  BackSide,
  DoubleSide,
  Object3D,
  Path,
  Plane,
  Shape,
  ShapeGeometry,
  Vector3,
  type BufferGeometry,
  type InstancedMesh,
} from "three";
import type { Room } from "../../model/types";
import { WELL_RADIUS } from "../../geometry/lift";
import {
  ARCH,
  ARCH_TOP,
  COLUMN_HEIGHT,
  COLUMN_X,
  COLUMN_ZS,
  DOME_CROWN,
  NAVE,
  NAVE_HEIGHT,
  ROTUNDA_RADIUS,
  ROTUNDA_WALL,
  SAUROPOD_MOUNT,
  SAUROPOD_PLINTH,
  SKYLIGHT,
  STREET_DOOR,
  TREX_MOUNT,
  TREX_PLINTH,
  WELCOME_PANEL,
  WINDOW,
  WINDOW_ZS,
  type Plinth,
} from "../../geometry/entrance";
import { ENTRANCE_INTRO } from "../../data/introductions";
import { interactable } from "../../interaction/types";
import { RoomLighting } from "../RoomLighting";
import { SunBeam, Sunlight } from "../sun";
import { SUN } from "../../geometry/sun";
import { LiftShaft } from "../lift/LiftShaft";
import { CanvasPlane } from "../CanvasPlane";
import { TextPlane } from "../TextPlane";
import { introPanelTexture, sharedTextures } from "../canvasTextures";
import { floorTexture } from "../surfaces";
import {
  SAUROPOD_SUPPORTS,
  TREX_SUPPORTS,
  sauropod,
  tyrannosaurus,
} from "./skeleton";
import { cofferTexture, flutingTexture, inscriptionTexture, runnerTexture } from "./entranceTextures";

const noRaycast = () => null;
const MARBLE = "#f1eee8";
const STONE = "#ebe5d8";
const WALL = "#efe9de";
const GILT = "#cdb06e";
const BRONZE = "#4a3a24";
const BONE = "#b99c74";
const GLASS_SUN = "#fff4dc";
const GLASS_SKY = "#e3ecf3";

/** Keep only what's on the rotunda's side of the nave's end wall (z ≤ NAVE.z0):
 *  the drum and dome are cut where the great arch opens into the nave. */
const ROTUNDA_CLIP = [new Plane(new Vector3(0, 0, -1), NAVE.z0)];

/**
 * The entrance hall (§3.3): where a visit starts. The street doors stand open on
 * daylight; a nave of white marble runs under a glass roof between colonnades,
 * past a sauropod and a tyrannosaur on their plinths, to a domed rotunda. In
 * the middle of its floor waits the lift (§2.6), which rises through the oculus
 * at the dome's crown to the ground floor and the galleries above.
 */
export function EntranceHall({
  room,
  lift,
}: {
  room: Room;
  lift: { below: boolean; above: number | null };
}) {
  const level = room.floorLevel;
  return (
    <group>
      <RoomLighting
        theme={room.theme}
        level={level}
        keys={[
          [0, 8.5, 0],
          [0, 9.5, 22],
          [0, 9.5, 42],
        ]}
      />
      <Sunlight level={level} intensity={2.3} shadows at={[0, 0, 28]} extent={72} />
      <Floor />
      <Nave />
      <Colonnades />
      <SideWindows />
      <Rotunda />
      <StreetDoors />
      <Fossil
        make={sauropod}
        plinth={SAUROPOD_PLINTH}
        mount={SAUROPOD_MOUNT}
        supports={SAUROPOD_SUPPORTS}
        id="fossil:diplodocus"
        label="Diplodocus · Late Jurassic"
        card={{
          heading: "Late Jurassic · 154–152 million years ago",
          title: "Diplodocus",
          dates: "Western North America",
          text: "A plant-eater some twenty-five metres long, most of it neck and tail. It probably swept its neck low over ferns and horsetails rather than reaching up into trees, and its tail tapered to a long, thin whip. Casts of one skeleton, given to museums by Andrew Carnegie in the early 1900s, still greet visitors across Europe and the Americas.",
        }}
        cardAt={[SAUROPOD_PLINTH.x1 - 0.35, SAUROPOD_PLINTH.z1 - 0.6, 0.55]}
      />
      <Fossil
        make={tyrannosaurus}
        plinth={TREX_PLINTH}
        mount={TREX_MOUNT}
        supports={TREX_SUPPORTS}
        id="fossil:tyrannosaurus"
        label="Tyrannosaurus rex · Late Cretaceous"
        card={{
          heading: "Late Cretaceous · 68–66 million years ago",
          title: "Tyrannosaurus rex",
          dates: "Western North America",
          text: "One of the largest land predators there has ever been: about twelve metres long and eight tonnes in weight, with a bite that could crush bone. Its arms were short but strong. It lived among the last of the great dinosaurs, until the asteroid impact that ended the Cretaceous.",
        }}
        cardAt={[TREX_PLINTH.x0 + 0.35, TREX_PLINTH.z1 - 0.6, -0.55]}
      />
      <WelcomePanel />
      <LiftShaft level={level} below={lift.below} above={lift.above} />
    </group>
  );
}

/** Shape coordinates (x, −z) → a floor (rotation-x −π/2) with UVs in metres. */
function floorShapeGeometry(shape: Shape): BufferGeometry {
  const g = new ShapeGeometry(shape, 48);
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i), pos.getY(i));
  uv.needsUpdate = true;
  return g;
}

function Floor() {
  const geo = useMemo(() => {
    const s = new Shape();
    const z0 = NAVE.z0;
    s.moveTo(NAVE.x1, -NAVE.z1);
    s.lineTo(NAVE.x0, -NAVE.z1);
    s.lineTo(NAVE.x0, -z0);
    s.lineTo(-ARCH.halfWidth, -z0);
    // round the back of the rotunda, from the left jamb to the right
    const a0 = Math.PI - Math.asin(z0 / ROTUNDA_RADIUS);
    const a1 = 2 * Math.PI + Math.asin(z0 / ROTUNDA_RADIUS);
    const n = 96;
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      s.lineTo(ROTUNDA_RADIUS * Math.cos(a), -ROTUNDA_RADIUS * Math.sin(a));
    }
    s.lineTo(ARCH.halfWidth, -z0);
    s.lineTo(NAVE.x1, -z0);
    s.closePath();
    const hole = new Path();
    hole.absarc(0, 0, WELL_RADIUS, 0, Math.PI * 2, true);
    s.holes.push(hole);
    return floorShapeGeometry(s);
  }, []);
  useEffect(() => () => geo.dispose(), [geo]);
  const map = floorTexture("marble");
  const runner = useMemo(() => {
    const t = runnerTexture();
    t.repeat.set(1, (NAVE.z1 - NAVE.z0) / 3.2);
    return t;
  }, []);
  const runLen = NAVE.z1 - NAVE.z0;
  return (
    <group>
      <mesh geometry={geo} rotation-x={-Math.PI / 2} receiveShadow>
        <meshStandardMaterial map={map} color={MARBLE} roughness={0.35} />
      </mesh>
      <mesh
        rotation-x={-Math.PI / 2}
        position={[0, 0.004, (NAVE.z0 + NAVE.z1) / 2]}
        receiveShadow
        raycast={noRaycast}
      >
        <planeGeometry args={[3.2, runLen]} />
        <meshStandardMaterial map={runner} roughness={0.3} polygonOffset polygonOffsetFactor={-1} />
      </mesh>
      {/* inlaid rings round the lift */}
      {[
        [3.2, 3.5, "#4d5c56"],
        [3.5, 3.56, "#b8924a"],
        [6.9, 7.1, "#4d5c56"],
      ].map(([r0, r1, c], i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} position-y={0.003} receiveShadow raycast={noRaycast}>
          <ringGeometry args={[r0 as number, r1 as number, 96]} />
          <meshStandardMaterial color={c as string} roughness={0.3} polygonOffset polygonOffsetFactor={-1} />
        </mesh>
      ))}
    </group>
  );
}

/** A wall as a shape in its own plane (x across, y up), with UVs in metres. */
function wallShapeGeometry(shape: Shape): BufferGeometry {
  const g = new ShapeGeometry(shape, 32);
  return g;
}

function Nave() {
  const len = NAVE.z1 - NAVE.z0;
  const mid = (NAVE.z0 + NAVE.z1) / 2;
  const doorWall = useMemo(() => {
    const s = new Shape();
    s.moveTo(-12, 0);
    s.lineTo(-STREET_DOOR.halfWidth, 0);
    s.lineTo(-STREET_DOOR.halfWidth, STREET_DOOR.height);
    s.lineTo(STREET_DOOR.halfWidth, STREET_DOOR.height);
    s.lineTo(STREET_DOOR.halfWidth, 0);
    s.lineTo(12, 0);
    s.lineTo(12, NAVE_HEIGHT);
    s.lineTo(-12, NAVE_HEIGHT);
    s.closePath();
    return wallShapeGeometry(s);
  }, []);
  const archWall = useMemo(() => {
    const s = new Shape();
    s.moveTo(-12, 0);
    s.lineTo(-ARCH.halfWidth, 0);
    s.lineTo(-ARCH.halfWidth, ARCH.spring);
    s.absarc(0, ARCH.spring, ARCH.halfWidth, Math.PI, 0, true);
    s.lineTo(ARCH.halfWidth, 0);
    s.lineTo(12, 0);
    s.lineTo(12, NAVE_HEIGHT);
    s.lineTo(-12, NAVE_HEIGHT);
    s.closePath();
    return wallShapeGeometry(s);
  }, []);
  const ceiling = useMemo(() => {
    const s = new Shape();
    s.moveTo(NAVE.x0, NAVE.z0);
    s.lineTo(NAVE.x1, NAVE.z0);
    s.lineTo(NAVE.x1, NAVE.z1);
    s.lineTo(NAVE.x0, NAVE.z1);
    s.closePath();
    const h = new Path();
    h.moveTo(SKYLIGHT.x0, SKYLIGHT.z0);
    h.lineTo(SKYLIGHT.x0, SKYLIGHT.z1);
    h.lineTo(SKYLIGHT.x1, SKYLIGHT.z1);
    h.lineTo(SKYLIGHT.x1, SKYLIGHT.z0);
    h.closePath();
    s.holes.push(h);
    return new ShapeGeometry(s);
  }, []);
  useEffect(
    () => () => {
      doorWall.dispose();
      archWall.dispose();
      ceiling.dispose();
    },
    [doorWall, archWall, ceiling],
  );
  const wallMat = <meshStandardMaterial color={WALL} roughness={0.85} side={DoubleSide} />;
  const skyW = SKYLIGHT.x1 - SKYLIGHT.x0;
  const skyL = SKYLIGHT.z1 - SKYLIGHT.z0;
  const skyMid = (SKYLIGHT.z0 + SKYLIGHT.z1) / 2;
  return (
    <group>
      {/* side walls, with a darker marble dado and a cornice */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 12, 0, mid]} rotation-y={-s * (Math.PI / 2)}>
          <mesh position-y={NAVE_HEIGHT / 2} receiveShadow raycast={noRaycast}>
            <planeGeometry args={[len, NAVE_HEIGHT]} />
            {wallMat}
          </mesh>
          <mesh position={[0, 0.6, 0.02]} receiveShadow raycast={noRaycast}>
            <planeGeometry args={[len, 1.2]} />
            <meshStandardMaterial color="#d9d2c4" roughness={0.4} />
          </mesh>
          <mesh position={[0, 1.22, 0.04]} raycast={noRaycast}>
            <boxGeometry args={[len, 0.06, 0.08]} />
            <meshStandardMaterial color={GILT} metalness={0.3} roughness={0.5} />
          </mesh>
        </group>
      ))}
      <mesh geometry={doorWall} position-z={NAVE.z1} rotation-y={Math.PI} receiveShadow>
        {wallMat}
      </mesh>
      <mesh geometry={archWall} position-z={NAVE.z0} receiveShadow>
        {wallMat}
      </mesh>
      {/* the arch's moulded frame, its jambs and keystone, and the name over it */}
      <group position-z={NAVE.z0 + 0.06}>
        <mesh position-y={ARCH.spring} raycast={noRaycast}>
          <torusGeometry args={[ARCH.halfWidth + 0.12, 0.16, 10, 48, Math.PI]} />
          <meshStandardMaterial color={STONE} roughness={0.5} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * (ARCH.halfWidth + 0.28), ARCH.spring / 2, 0.05]} raycast={noRaycast}>
            <boxGeometry args={[0.56, ARCH.spring, 0.2]} />
            <meshStandardMaterial color={STONE} roughness={0.5} />
          </mesh>
        ))}
        <mesh position={[0, ARCH_TOP + 0.1, 0.06]} raycast={noRaycast}>
          <boxGeometry args={[0.7, 0.9, 0.3]} />
          <meshStandardMaterial color={GILT} metalness={0.3} roughness={0.45} />
        </mesh>
        <group position={[0, 10.75, 0.05]}>
          <TextPlane
            width={11}
            height={1.1}
            style={{ background: "#ece6da", ppu: 160 }}
            lines={[{ text: "THE LIBRARY OF BABEL", size: 0.58, color: "#8a7040", bold: true, tracking: 22 }]}
          />
        </group>
      </group>
      {/* ceiling: coffered by its beams, glazed down the middle */}
      <mesh geometry={ceiling} rotation-x={Math.PI / 2} position-y={NAVE_HEIGHT} raycast={noRaycast}>
        <meshStandardMaterial color="#f3eee4" roughness={0.9} side={DoubleSide} />
      </mesh>
      {COLUMN_ZS.map((z) => (
        <mesh key={z} position={[0, NAVE_HEIGHT - 0.3, z]} raycast={noRaycast}>
          <boxGeometry args={[24, 0.6, 0.5]} />
          <meshStandardMaterial color={STONE} roughness={0.7} />
        </mesh>
      ))}
      {[SKYLIGHT.x0, SKYLIGHT.x1].map((x) => (
        <mesh key={x} position={[x, NAVE_HEIGHT - 0.3, (NAVE.z0 + NAVE.z1) / 2]} raycast={noRaycast}>
          <boxGeometry args={[0.5, 0.6, NAVE.z1 - NAVE.z0]} />
          <meshStandardMaterial color={STONE} roughness={0.7} />
        </mesh>
      ))}
      {/* the glass roof over the skylight, and its iron glazing bars */}
      <group position={[0, NAVE_HEIGHT + 0.7, skyMid]}>
        <mesh rotation-x={Math.PI / 2} raycast={noRaycast}>
          <planeGeometry args={[skyW, skyL]} />
          <meshBasicMaterial color="#f6f9fb" toneMapped={false} side={DoubleSide} />
        </mesh>
        {Array.from({ length: 9 }, (_, i) => (
          <mesh key={`l${i}`} position={[SKYLIGHT.x0 + (skyW * (i + 0.5)) / 9, -0.05, 0]} raycast={noRaycast}>
            <boxGeometry args={[0.06, 0.08, skyL]} />
            <meshStandardMaterial color="#3a3a3e" metalness={0.5} roughness={0.5} />
          </mesh>
        ))}
        {Array.from({ length: 28 }, (_, i) => (
          <mesh key={`t${i}`} position={[0, -0.05, -skyL / 2 + (skyL * (i + 0.5)) / 28]} raycast={noRaycast}>
            <boxGeometry args={[skyW, 0.08, 0.05]} />
            <meshStandardMaterial color="#3a3a3e" metalness={0.5} roughness={0.5} />
          </mesh>
        ))}
      </group>
      {/* the skylight's well, between the ceiling and the glass */}
      {[-1, 1].map((s) => (
        <mesh key={`wx${s}`} position={[s === -1 ? SKYLIGHT.x0 : SKYLIGHT.x1, NAVE_HEIGHT + 0.35, skyMid]} rotation-y={Math.PI / 2} raycast={noRaycast}>
          <planeGeometry args={[skyL, 0.7]} />
          <meshStandardMaterial color="#f3eee4" side={DoubleSide} />
        </mesh>
      ))}
      {[SKYLIGHT.z0, SKYLIGHT.z1].map((z) => (
        <mesh key={`wz${z}`} position={[0, NAVE_HEIGHT + 0.35, z]} raycast={noRaycast}>
          <planeGeometry args={[skyW, 0.7]} />
          <meshStandardMaterial color="#f3eee4" side={DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}

/** Instanced copies of one mesh at a list of positions. */
function Instanced({
  positions,
  children,
  castShadow,
}: {
  positions: [number, number, number][];
  children: ReactNode;
  castShadow?: boolean;
}) {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const o = new Object3D();
    positions.forEach((p, i) => {
      o.position.set(...p);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [positions]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, positions.length]} castShadow={castShadow} raycast={noRaycast}>
      {children}
    </instancedMesh>
  );
}

const SHAFT_BOTTOM = 0.62;
const SHAFT_TOP = COLUMN_HEIGHT - 0.68;

function Colonnades() {
  const at = useMemo(() => {
    const list: [number, number][] = [];
    for (const z of COLUMN_ZS) for (const x of [-COLUMN_X, COLUMN_X]) list.push([x, z]);
    return list;
  }, []);
  const pos = (y: number) => at.map(([x, z]) => [x, y, z] as [number, number, number]);
  const fluting = flutingTexture();
  const shaftH = SHAFT_TOP - SHAFT_BOTTOM;
  const entZ0 = COLUMN_ZS[0] - 2.5;
  const entLen = NAVE.z1 - entZ0;
  const stone = <meshStandardMaterial color={STONE} roughness={0.5} />;
  return (
    <group>
      <Instanced positions={pos(0.2)} castShadow>
        <boxGeometry args={[1.3, 0.4, 1.3]} />
        {stone}
      </Instanced>
      <Instanced positions={pos(0.5)} castShadow>
        <cylinderGeometry args={[0.62, 0.66, 0.2, 32]} />
        {stone}
      </Instanced>
      <Instanced positions={pos(SHAFT_BOTTOM + shaftH / 2)} castShadow>
        <cylinderGeometry args={[0.44, 0.5, shaftH, 48]} />
        <meshStandardMaterial color={MARBLE} roughness={0.4} bumpMap={fluting} bumpScale={4} />
      </Instanced>
      <Instanced positions={pos(SHAFT_TOP + 0.08)} castShadow>
        <cylinderGeometry args={[0.5, 0.46, 0.16, 32]} />
        <meshStandardMaterial color={GILT} metalness={0.3} roughness={0.45} />
      </Instanced>
      <Instanced positions={pos(SHAFT_TOP + 0.34)} castShadow>
        <cylinderGeometry args={[0.68, 0.5, 0.36, 32]} />
        {stone}
      </Instanced>
      <Instanced positions={pos(COLUMN_HEIGHT - 0.15)} castShadow>
        <boxGeometry args={[1.45, 0.3, 1.45]} />
        {stone}
      </Instanced>
      {/* the entablature each colonnade carries: architrave, frieze, cornice */}
      {[-COLUMN_X, COLUMN_X].map((x) => (
        <group key={x} position={[x, COLUMN_HEIGHT, entZ0 + entLen / 2]}>
          <mesh position-y={0.38} castShadow raycast={noRaycast}>
            <boxGeometry args={[1.1, 0.76, entLen]} />
            {stone}
          </mesh>
          <mesh position-y={1.08} raycast={noRaycast}>
            <boxGeometry args={[0.95, 0.64, entLen]} />
            <meshStandardMaterial color="#e2dac9" roughness={0.6} />
          </mesh>
          <mesh position-y={1.52} raycast={noRaycast}>
            <boxGeometry args={[1.5, 0.24, entLen]} />
            <meshStandardMaterial color={GILT} metalness={0.25} roughness={0.5} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** An arched window's outline in its wall's plane (x across, y up). */
function archOutline(n = 14): [number, number][] {
  const pts: [number, number][] = [[WINDOW.halfWidth, WINDOW.sill]];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI;
    pts.push([WINDOW.halfWidth * Math.cos(a), WINDOW.spring + WINDOW.halfWidth * Math.sin(a)]);
  }
  pts.push([-WINDOW.halfWidth, WINDOW.sill]);
  return pts;
}

/** Tall round-headed windows in both side walls: the east side (+x) takes the
 *  sun, which slants down across the nave through them. */
function SideWindows() {
  const glass = useMemo(() => {
    const s = new Shape();
    archOutline().forEach(([x, y], i) => (i === 0 ? s.moveTo(x, y) : s.lineTo(x, y)));
    s.closePath();
    return new ShapeGeometry(s);
  }, []);
  useEffect(() => () => glass.dispose(), [glass]);
  const beams = useMemo(
    () =>
      WINDOW_ZS.map((z) =>
        archOutline(10).map(([x, y]) => [NAVE.x1 - 0.05, y, z - x] as [number, number, number]),
      ),
    [],
  );
  const facing = SUN.x / Math.hypot(SUN.x, SUN.z);
  return (
    <group>
      {WINDOW_ZS.map((z) =>
        [-1, 1].map((s) => (
          <group key={`${z}:${s}`} position={[s * (12 - 0.03), 0, z]} rotation-y={-s * (Math.PI / 2)}>
            <mesh geometry={glass} raycast={noRaycast}>
              <meshBasicMaterial color={s > 0 ? GLASS_SUN : GLASS_SKY} toneMapped={false} />
            </mesh>
            <mesh position={[0, WINDOW.spring, 0.04]} raycast={noRaycast}>
              <torusGeometry args={[WINDOW.halfWidth + 0.06, 0.09, 8, 24, Math.PI]} />
              <meshStandardMaterial color={STONE} roughness={0.5} />
            </mesh>
            {[-1, 1].map((k) => (
              <mesh
                key={k}
                position={[k * (WINDOW.halfWidth + 0.06), (WINDOW.sill + WINDOW.spring) / 2, 0.04]}
                raycast={noRaycast}
              >
                <boxGeometry args={[0.18, WINDOW.spring - WINDOW.sill, 0.12]} />
                <meshStandardMaterial color={STONE} roughness={0.5} />
              </mesh>
            ))}
            <mesh position={[0, WINDOW.sill - 0.06, 0.08]} raycast={noRaycast}>
              <boxGeometry args={[WINDOW.halfWidth * 2 + 0.5, 0.12, 0.25]} />
              <meshStandardMaterial color={STONE} roughness={0.5} />
            </mesh>
            {/* glazing bars */}
            <mesh position={[0, (WINDOW.sill + WINDOW.spring + WINDOW.halfWidth) / 2, 0.02]} raycast={noRaycast}>
              <boxGeometry args={[0.05, WINDOW.spring + WINDOW.halfWidth - WINDOW.sill, 0.04]} />
              <meshStandardMaterial color={BRONZE} metalness={0.4} roughness={0.5} />
            </mesh>
            {[0.25, 0.5, 0.75].map((f) => (
              <mesh key={f} position={[0, WINDOW.sill + (WINDOW.spring - WINDOW.sill) * f, 0.02]} raycast={noRaycast}>
                <boxGeometry args={[WINDOW.halfWidth * 2, 0.05, 0.04]} />
                <meshStandardMaterial color={BRONZE} metalness={0.4} roughness={0.5} />
              </mesh>
            ))}
          </group>
        )),
      )}
      {facing > 0.25 &&
        beams.map((outline, i) => <SunBeam key={i} outline={outline} strength={0.7} />)}
    </group>
  );
}

/** Solve for the saucer dome's sphere: it springs from the drum's top (radius
 *  ROTUNDA_RADIUS, height ROTUNDA_WALL) and closes at the oculus (radius
 *  WELL_RADIUS, height DOME_CROWN). */
function domeSphere() {
  const rise = DOME_CROWN - ROTUNDA_WALL;
  let lo = ROTUNDA_RADIUS;
  let hi = 100;
  for (let i = 0; i < 60; i++) {
    const R = (lo + hi) / 2;
    const d = Math.sqrt(R * R - WELL_RADIUS ** 2) - Math.sqrt(R * R - ROTUNDA_RADIUS ** 2);
    if (d > rise) lo = R;
    else hi = R;
  }
  const R = (lo + hi) / 2;
  return {
    R,
    y: DOME_CROWN - Math.sqrt(R * R - WELL_RADIUS ** 2),
    t0: Math.asin(WELL_RADIUS / R),
    t1: Math.asin(ROTUNDA_RADIUS / R),
  };
}

function Rotunda() {
  const dome = useMemo(domeSphere, []);
  const coffers = cofferTexture();
  const inscription = useMemo(() => {
    const t = inscriptionTexture();
    t.repeat.x = -2; // twice round, and read from inside the drum
    return t;
  }, []);
  // Round windows in the drum, and pilasters between them, kept off the arch.
  const opening = (a: number) => Math.sin(a) > 0 && Math.abs(Math.cos(a)) * ROTUNDA_RADIUS < ARCH.halfWidth + 0.8;
  // Pilasters every 30° (from 15°); the windows sit between them.
  const oculi = [-30, 0, 30, 150, 180, 210, 240, 300, 330]
    .map((d) => (d * Math.PI) / 180)
    .filter((a) => !opening(a));
  const pilasters = Array.from({ length: 12 }, (_, i) => (i * Math.PI) / 6 + Math.PI / 12).filter((a) => !opening(a));
  const clip = { clippingPlanes: ROTUNDA_CLIP, clipShadows: true };
  return (
    <group>
      <mesh position-y={ROTUNDA_WALL / 2} receiveShadow raycast={noRaycast}>
        <cylinderGeometry args={[ROTUNDA_RADIUS, ROTUNDA_RADIUS, ROTUNDA_WALL, 96, 1, true]} />
        <meshStandardMaterial color={WALL} roughness={0.85} side={BackSide} {...clip} />
      </mesh>
      <mesh position-y={dome.y} raycast={noRaycast}>
        <sphereGeometry args={[dome.R, 96, 20, 0, Math.PI * 2, dome.t0, dome.t1 - dome.t0]} />
        <meshStandardMaterial map={coffers} roughness={0.85} side={BackSide} {...clip} />
      </mesh>
      {/* the oculus' collar up to the crown, where the shaft's hatch sits */}
      <mesh position-y={DOME_CROWN - 0.25} raycast={noRaycast}>
        <cylinderGeometry args={[WELL_RADIUS, WELL_RADIUS, 0.6, 48, 1, true]} />
        <meshStandardMaterial color="#d8c08a" metalness={0.3} roughness={0.5} side={BackSide} />
      </mesh>
      <mesh position-y={ROTUNDA_WALL - 0.65} raycast={noRaycast}>
        <cylinderGeometry args={[ROTUNDA_RADIUS - 0.04, ROTUNDA_RADIUS - 0.04, 0.7, 96, 1, true]} />
        <meshStandardMaterial map={inscription} roughness={0.7} side={BackSide} {...clip} />
      </mesh>
      <mesh position-y={ROTUNDA_WALL - 0.12} rotation-x={Math.PI / 2} raycast={noRaycast}>
        <torusGeometry args={[ROTUNDA_RADIUS - 0.1, 0.14, 8, 96]} />
        <meshStandardMaterial color={GILT} metalness={0.3} roughness={0.5} {...clip} />
      </mesh>
      {oculi.map((a) => (
        <group
          key={a}
          position={[(ROTUNDA_RADIUS - 0.05) * Math.cos(a), 7.0, (ROTUNDA_RADIUS - 0.05) * Math.sin(a)]}
          rotation-y={Math.atan2(-Math.cos(a), -Math.sin(a))}
        >
          <mesh raycast={noRaycast}>
            <circleGeometry args={[0.8, 32]} />
            <meshBasicMaterial color={GLASS_SKY} toneMapped={false} />
          </mesh>
          <mesh position-z={0.03} raycast={noRaycast}>
            <torusGeometry args={[0.86, 0.09, 8, 32]} />
            <meshStandardMaterial color={STONE} roughness={0.5} />
          </mesh>
        </group>
      ))}
      {pilasters.map((a) => (
        <group
          key={a}
          position={[(ROTUNDA_RADIUS - 0.06) * Math.cos(a), 0, (ROTUNDA_RADIUS - 0.06) * Math.sin(a)]}
          rotation-y={Math.atan2(-Math.cos(a), -Math.sin(a))}
        >
          <mesh position-y={(ROTUNDA_WALL - 0.9) / 2} raycast={noRaycast}>
            <boxGeometry args={[0.6, ROTUNDA_WALL - 0.9, 0.12]} />
            <meshStandardMaterial color={STONE} roughness={0.5} />
          </mesh>
          <mesh position-y={ROTUNDA_WALL - 1.1} raycast={noRaycast}>
            <boxGeometry args={[0.78, 0.28, 0.2]} />
            <meshStandardMaterial color={GILT} metalness={0.3} roughness={0.45} />
          </mesh>
        </group>
      ))}
      {/* a sign at the lift: where it goes */}
      <group position={[0, 3.6, -ROTUNDA_RADIUS + 0.36]}>
        <TextPlane
          width={3.3}
          height={0.66}
          style={{ background: "#0b0a0d", border: "rgba(194,162,90,0.45)" }}
          lines={[{ text: "The Lift · to the Galleries ↑", size: 0.3 }]}
        />
      </group>
    </group>
  );
}

/** The street doors, thrown open on bright daylight. */
function StreetDoors() {
  const glow = sharedTextures().glow;
  const z = NAVE.z1;
  const hw = STREET_DOOR.halfWidth;
  const h = STREET_DOOR.height;
  return (
    <group>
      <mesh position={[0, h / 2 + 1, z + 1.6]} raycast={noRaycast}>
        <planeGeometry args={[hw * 4, h * 1.6]} />
        <meshBasicMaterial color="#fffaf0" toneMapped={false} side={DoubleSide} />
      </mesh>
      {/* reveals, so the opening has depth */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * hw, h / 2, z + 0.4]} rotation-y={Math.PI / 2} raycast={noRaycast}>
          <planeGeometry args={[0.8, h]} />
          <meshStandardMaterial color={STONE} side={DoubleSide} />
        </mesh>
      ))}
      <mesh position={[0, h, z + 0.4]} rotation-x={Math.PI / 2} raycast={noRaycast}>
        <planeGeometry args={[hw * 2, 0.8]} />
        <meshStandardMaterial color={STONE} side={DoubleSide} />
      </mesh>
      {/* the bronze leaves, swung outward */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * hw, 0, z + 0.8]} rotation-y={s * 1.25}>
          <mesh position={[-s * hw * 0.5, h / 2, 0]} raycast={noRaycast}>
            <boxGeometry args={[hw, h, 0.12]} />
            <meshStandardMaterial color={BRONZE} metalness={0.6} roughness={0.45} />
          </mesh>
        </group>
      ))}
      {/* frame and pediment on the inside */}
      <group position-z={z - 0.05}>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * (hw + 0.25), h / 2, 0]} raycast={noRaycast}>
            <boxGeometry args={[0.5, h, 0.14]} />
            <meshStandardMaterial color={STONE} roughness={0.5} />
          </mesh>
        ))}
        <mesh position={[0, h + 0.25, 0]} raycast={noRaycast}>
          <boxGeometry args={[hw * 2 + 1.4, 0.5, 0.2]} />
          <meshStandardMaterial color={STONE} roughness={0.5} />
        </mesh>
        <Pediment width={hw * 2 + 1.8} height={1.3} y={h + 0.5} />
      </group>
      {/* a half-round fanlight high in the wall */}
      <mesh position={[0, 8.6, z - 0.03]} rotation-y={Math.PI} raycast={noRaycast}>
        <circleGeometry args={[2.8, 32, 0, Math.PI]} />
        <meshBasicMaterial color={GLASS_SKY} toneMapped={false} />
      </mesh>
      <Billboard position={[0, h / 2, z - 0.2]}>
        <mesh raycast={noRaycast}>
          <planeGeometry args={[10, 10]} />
          <meshBasicMaterial
            map={glow}
            color="#fff3da"
            transparent
            opacity={0.32}
            blending={AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </Billboard>
    </group>
  );
}

function Pediment({ width, height, y }: { width: number; height: number; y: number }) {
  const geo = useMemo(() => {
    const s = new Shape();
    s.moveTo(-width / 2, 0);
    s.lineTo(width / 2, 0);
    s.lineTo(0, height);
    s.closePath();
    return new ShapeGeometry(s);
  }, [width, height]);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <mesh geometry={geo} position-y={y} rotation-y={Math.PI} raycast={noRaycast}>
      <meshStandardMaterial color={STONE} roughness={0.5} side={DoubleSide} />
    </mesh>
  );
}

interface Card {
  heading: string;
  title: string;
  dates: string;
  text: string;
}

/** A skeleton on its plinth: the iron armature that holds it up, a label on a
 *  small lectern at the plinth's corner, and — for the pick-ray — a box round
 *  it that names it on hover. */
function Fossil({
  make,
  plinth,
  mount,
  supports,
  id,
  label,
  card,
  cardAt,
}: {
  make: () => BufferGeometry;
  plinth: Plinth;
  mount: { x: number; z: number; yaw: number };
  supports: [number, number][];
  id: string;
  label: string;
  card: Card;
  /** x, z, and the lectern's yaw. */
  cardAt: [number, number, number];
}) {
  const geo = useMemo(make, [make]);
  useEffect(() => () => geo.dispose(), [geo]);
  const box = geo.boundingBox!;
  const size = box.getSize(new Vector3());
  const centre = box.getCenter(new Vector3());
  const w = plinth.x1 - plinth.x0;
  const d = plinth.z1 - plinth.z0;
  return (
    <group>
      <mesh
        position={[(plinth.x0 + plinth.x1) / 2, plinth.h / 2, (plinth.z0 + plinth.z1) / 2]}
        castShadow
        receiveShadow
        raycast={noRaycast}
      >
        <boxGeometry args={[w, plinth.h, d]} />
        <meshStandardMaterial color="#e4ddcf" roughness={0.35} />
      </mesh>
      <mesh
        position={[(plinth.x0 + plinth.x1) / 2, plinth.h + 0.02, (plinth.z0 + plinth.z1) / 2]}
        receiveShadow
        raycast={noRaycast}
      >
        <boxGeometry args={[w + 0.12, 0.04, d + 0.12]} />
        <meshStandardMaterial color="#77736b" roughness={0.3} />
      </mesh>
      <group position={[mount.x, plinth.h + 0.04, mount.z]} rotation-y={mount.yaw}>
        <mesh geometry={geo} castShadow raycast={noRaycast}>
          <meshStandardMaterial color={BONE} roughness={0.7} />
        </mesh>
        {supports.map(([x, y]) => (
          <mesh key={`${x}:${y}`} position={[x, y / 2, 0]} castShadow raycast={noRaycast}>
            <cylinderGeometry args={[0.035, 0.045, y, 8]} />
            <meshStandardMaterial color="#26252a" metalness={0.6} roughness={0.5} />
          </mesh>
        ))}
        <mesh
          position={centre}
          userData={interactable({ kind: "fossil", id, label })}
        >
          <boxGeometry args={[size.x, size.y, size.z]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>
      <group position={[cardAt[0], plinth.h, cardAt[1]]} rotation-y={cardAt[2]}>
        <mesh position-y={0.45} castShadow raycast={noRaycast}>
          <cylinderGeometry args={[0.03, 0.04, 0.9, 8]} />
          <meshStandardMaterial color={BRONZE} metalness={0.6} roughness={0.45} />
        </mesh>
        <group position-y={1.1} rotation-x={-0.5}>
          <CanvasPlane
            width={0.72}
            height={1.0}
            cacheKey={`${card.title}|${card.text}`}
            make={() => introPanelTexture(card.heading, card.title, card.dates, card.text, 0.72, 1.0)}
          />
        </group>
      </group>
    </group>
  );
}

function WelcomePanel() {
  const p = WELCOME_PANEL;
  return (
    <group position={[p.x, 0, p.z]} rotation-y={p.rot}>
      {[-0.5, 0.5].map((x) => (
        <mesh key={x} position={[x, 0.7, -0.02]} castShadow raycast={noRaycast}>
          <boxGeometry args={[0.06, 1.4, 0.06]} />
          <meshStandardMaterial color={BRONZE} metalness={0.6} roughness={0.45} />
        </mesh>
      ))}
      <group position-y={1.55}>
        <CanvasPlane
          width={1.1}
          height={1.65}
          cacheKey={`welcome|${ENTRANCE_INTRO.text}`}
          make={() =>
            introPanelTexture(
              ENTRANCE_INTRO.heading,
              ENTRANCE_INTRO.title,
              ENTRANCE_INTRO.dates,
              ENTRANCE_INTRO.text,
              1.1,
              1.65,
            )
          }
        />
      </group>
    </group>
  );
}
