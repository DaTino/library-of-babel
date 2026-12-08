import { Suspense, useLayoutEffect, useMemo, useRef, type ReactElement } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Billboard } from "@react-three/drei";
import {
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  Quaternion,
  Shape,
  ShapeGeometry,
  Vector3,
} from "three";
import type { Artwork } from "../../model/types";
import type { Local } from "../../geometry/hallway";
import {
  APPROACH,
  BOILER,
  BULBS,
  CORRIDOR_H,
  FOOT,
  LANDING,
  LEVER,
  LONG,
  MID,
  OCCULT_SLOTS,
  PASSAGE_DEPTH,
  PASSAGE_MOUNT,
  PASSAGE_WALLS,
  PDOOR_H,
  PDOOR_W,
  ROOM,
  ROOM_CEIL,
  STAIR,
  STEPS,
  TWIST,
  TWIST_BULBS,
  floorYAt,
  inBox,
  type Bulb,
  type OccultSlot,
} from "../../geometry/passage";
import {
  twistAbout,
  twistFaceGeometry,
  twistPipeGeometry,
  twistPoolGeometry,
} from "./twistGeometry";
import { occultSlotNumber } from "../../model/passage";
import { interactable } from "../../interaction/types";
import { useMuseumStore } from "../../state/store";
import { ArtImage } from "../ArtImage";
import { ArtLabel } from "../Label";
import { TextPlane } from "../TextPlane";
import { Vitrine } from "../props/Vitrine";
import { sharedTextures } from "../canvasTextures";
import { passageTextures } from "./passageTextures";

/**
 * The service passage (§2.8), drawn off its steel door in a hallway, in the
 * frame of that hallway's ends[0] room. Everything is unlit, with painted-on
 * light (like the hallways, §2.7), so it looks identical from either end — the
 * interior is authored from side A and, seen from side B, drawn as its point
 * reflection about the middle of the boiler room, where the frame swaps.
 *
 * `full` draws the interior; from the hallway's far room only the closed door
 * shows. The far side's stair is never drawn (both bends hide it).
 */
export function PassageView({
  side,
  full,
  exhibits,
}: {
  side: 0 | 1;
  full: boolean;
  exhibits: Artwork[];
}) {
  return (
    <group position={[PASSAGE_MOUNT.x, 0, PASSAGE_MOUNT.z]} rotation-y={PASSAGE_MOUNT.rot}>
      <ServiceDoor interactive={full} />
      {full && (
        <group
          position={side === 1 ? [2 * MID.x, 0, 2 * MID.z] : [0, 0, 0]}
          rotation-y={side === 1 ? Math.PI : 0}
        >
          <Interior nearSide={side} exhibits={exhibits} />
        </group>
      )}
    </group>
  );
}

const noRaycast = () => null;
/** Brick tint: dim and sooty — the fog and the bulbs' pools do the rest. */
const BRICK = "#57463c";
const FLIP = { position: [2 * MID.x, 0, 2 * MID.z] as [number, number, number], rotY: Math.PI };
const LOW = -PASSAGE_DEPTH;

// --- the door ------------------------------------------------------------------

/** A rusted steel door, stencilled STAFF ONLY; it swings into the passage as
 *  the visitor comes near (only in the frame the passage is walked in). */
function ServiceDoor({ interactive }: { interactive: boolean }) {
  const camera = useThree((s) => s.camera);
  const hinge = useRef<Group>(null);
  const tmp = useMemo(() => new Vector3(), []);
  const angle = useRef(0);
  const tex = passageTextures();

  useFrame((_, dt) => {
    const g = hinge.current;
    if (!g) return;
    let target = 0;
    if (interactive) {
      g.getWorldPosition(tmp);
      const near = Math.hypot(camera.position.x - tmp.x, camera.position.z - tmp.z) < 3.4;
      target = near || useMuseumStore.getState().passage ? 1.7 : 0;
    }
    angle.current += (target - angle.current) * Math.min(1, dt * 3);
    // Positive yaw swings the free edge toward −Z: into the passage.
    g.rotation.y = angle.current;
  });

  const w = PDOOR_W;
  const h = PDOOR_H;
  return (
    <group raycast={noRaycast}>
      {/* steel jamb around the opening, on the hallway face */}
      {[
        { x: -w / 2 - 0.05, y: h / 2, sx: 0.1, sy: h + 0.1 },
        { x: w / 2 + 0.05, y: h / 2, sx: 0.1, sy: h + 0.1 },
        { x: 0, y: h + 0.05, sx: w + 0.2, sy: 0.1 },
      ].map((p, i) => (
        <mesh key={i} position={[p.x, p.y, 0.03]} raycast={noRaycast}>
          <boxGeometry args={[p.sx, p.sy, 0.08]} />
          <meshBasicMaterial color="#2e2924" />
        </mesh>
      ))}
      {/* the leaf, hinged on its left edge, swinging into the passage */}
      <group ref={hinge} position={[-w / 2, 0, 0]}>
        <mesh position={[w / 2, h / 2, 0]} raycast={noRaycast}>
          <boxGeometry args={[w - 0.02, h - 0.02, 0.05]} />
          <meshBasicMaterial attach="material-0" color="#3e352d" />
          <meshBasicMaterial attach="material-1" color="#3e352d" />
          <meshBasicMaterial attach="material-2" color="#3e352d" />
          <meshBasicMaterial attach="material-3" color="#3e352d" />
          <meshBasicMaterial attach="material-4" map={tex.doorSign} />
          <meshBasicMaterial attach="material-5" color="#3a312a" />
        </mesh>
        {/* push plate + handle */}
        <mesh position={[w - 0.14, 1.05, 0.04]} raycast={noRaycast}>
          <boxGeometry args={[0.06, 0.24, 0.05]} />
          <meshBasicMaterial color="#8a7a5e" />
        </mesh>
      </group>
    </group>
  );
}

// --- geometry helpers ------------------------------------------------------------

/** A vertical wall quad from a→b whose bottom/top may differ at each end
 *  (the stair walls). UVs in metres/2 across, metres up — 2 m × 1 m bricks. */
function wallGeometry(a: Local, b: Local, y0a: number, y1a: number, y0b: number, y1b: number) {
  const len = Math.hypot(b.x - a.x, b.z - a.z);
  const g = new BufferGeometry();
  g.setAttribute(
    "position",
    new Float32BufferAttribute([a.x, y0a, a.z, b.x, y0b, b.z, b.x, y1b, b.z, a.x, y1a, a.z], 3),
  );
  g.setAttribute("uv", new Float32BufferAttribute([0, y0a, len / 2, y0b, len / 2, y1b, 0, y1a], 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
}

/** A horizontal polygon (passage-local points) at height y. */
function flatGeometry(points: Local[]) {
  const s = new Shape();
  points.forEach((p, i) => (i === 0 ? s.moveTo(p.x, -p.z) : s.lineTo(p.x, -p.z)));
  s.closePath();
  return new ShapeGeometry(s);
}

const boxPoints = (b: { x0: number; x1: number; z0: number; z1: number }): Local[] => [
  { x: b.x0, z: b.z1 },
  { x: b.x1, z: b.z1 },
  { x: b.x1, z: b.z0 },
  { x: b.x0, z: b.z0 },
];

/** The lower corridors' floor outlines (side A) either side of the twist: stair
 *  foot to the twist, and the twist to the room door. */
const NETWORK: Local[][] = [
  [
    { x: STAIR.x0, z: FOOT.z1 },
    { x: FOOT.x0, z: FOOT.z1 },
    { x: LONG.x0, z: LONG.z0 },
    { x: TWIST.x0, z: LONG.z0 },
    { x: TWIST.x0, z: LONG.z1 },
    { x: FOOT.x1, z: LONG.z1 },
    { x: FOOT.x1, z: FOOT.z1 },
    { x: STAIR.x1, z: FOOT.z1 },
  ],
  [
    { x: TWIST.x1, z: LONG.z0 },
    { x: APPROACH.x0, z: LONG.z0 },
    { x: APPROACH.x0, z: ROOM.z1 },
    { x: APPROACH.x1, z: ROOM.z1 },
    { x: LONG.x1, z: LONG.z1 },
    { x: TWIST.x1, z: LONG.z1 },
  ],
];

let built: {
  walls: BufferGeometry[];
  network: ShapeGeometry[];
  room: ShapeGeometry;
  stairWalls: BufferGeometry[];
  stairCeiling: BufferGeometry;
  landing: ShapeGeometry;
} | null = null;

function geometry() {
  if (built) return built;
  const walls = PASSAGE_WALLS.map((w) => wallGeometry(w.a, w.b, w.y0, w.y1, w.y0, w.y1));
  const top = CORRIDOR_H; // landing ceiling
  const stairWalls = [STAIR.x0, STAIR.x1].flatMap((x) => [
    wallGeometry({ x, z: LANDING.z1 }, { x, z: LANDING.z0 }, 0, top, 0, top),
    wallGeometry({ x, z: STAIR.z1 }, { x, z: STAIR.z0 }, 0, top, LOW, LOW + CORRIDOR_H),
  ]);
  const sc = new BufferGeometry();
  sc.setAttribute(
    "position",
    new Float32BufferAttribute(
      [
        STAIR.x0,
        top,
        STAIR.z1,
        STAIR.x1,
        top,
        STAIR.z1,
        STAIR.x1,
        LOW + CORRIDOR_H,
        STAIR.z0,
        STAIR.x0,
        LOW + CORRIDOR_H,
        STAIR.z0,
      ],
      3,
    ),
  );
  sc.setAttribute("uv", new Float32BufferAttribute([0, 0, 1.6, 0, 1.6, 7.5, 0, 7.5], 2));
  sc.setIndex([0, 1, 2, 0, 2, 3]);
  built = {
    walls,
    network: NETWORK.map(flatGeometry),
    room: flatGeometry(boxPoints(ROOM)),
    stairWalls,
    stairCeiling: sc,
    landing: flatGeometry(boxPoints(LANDING)),
  };
  return built;
}

// --- the interior ------------------------------------------------------------------

function Interior({ nearSide, exhibits }: { nearSide: 0 | 1; exhibits: Artwork[] }) {
  const g = geometry();
  const tex = passageTextures();
  const bySlot = useMemo(() => {
    const m = new Map<number, Artwork>();
    for (const a of exhibits) {
      const n = occultSlotNumber(a.id);
      if (n !== null) m.set(n, a);
    }
    return m;
  }, [exhibits]);

  const floorMat = <meshBasicMaterial map={tex.floor} color="#8a8278" side={DoubleSide} />;
  const ceilMat = <meshBasicMaterial map={tex.ceiling} color="#77706a" side={DoubleSide} />;

  // Side A's corridors, and (inside the flip group) side B's.
  const corridors = (
    <>
      {g.network.map((geo, i) => (
        <group key={i}>
          <mesh geometry={geo} rotation-x={-Math.PI / 2} position-y={LOW} raycast={noRaycast}>
            {floorMat}
          </mesh>
          <mesh
            geometry={geo}
            rotation-x={-Math.PI / 2}
            position-y={LOW + CORRIDOR_H}
            raycast={noRaycast}
          >
            {ceilMat}
          </mesh>
        </group>
      ))}
      <CorridorPipes />
      <TwistedStretch floorMat={floorMat} ceilMat={ceilMat} />
    </>
  );

  return (
    <group>
      {/* walls: both sides' corridors and the boiler room */}
      {g.walls.map((geo, i) => (
        <mesh key={i} geometry={geo}>
          <meshBasicMaterial map={tex.brick} color={BRICK} side={DoubleSide} />
        </mesh>
      ))}
      {corridors}
      <group position={FLIP.position} rotation-y={FLIP.rotY}>
        {corridors}
      </group>

      {/* the near stair only — the far one is out of sight round two bends */}
      {nearSide === 0 ? (
        <Stair />
      ) : (
        <group position={FLIP.position} rotation-y={FLIP.rotY}>
          <Stair />
        </group>
      )}

      {/* the boiler room */}
      <mesh geometry={g.room} rotation-x={-Math.PI / 2} position-y={LOW} raycast={noRaycast}>
        {floorMat}
      </mesh>
      <mesh geometry={g.room} rotation-x={-Math.PI / 2} position-y={ROOM_CEIL} raycast={noRaycast}>
        {ceilMat}
      </mesh>
      <Boiler />
      <Lever />
      <RoomPipes />
      <Workbench />
      <ChalkCircle />
      <Coal />
      <Bulbs nearSide={nearSide} />

      {OCCULT_SLOTS.map((slot) => {
        const art = bySlot.get(slot.item);
        return art ? <OccultObject key={slot.item} slot={slot} artwork={art} /> : null;
      })}
    </group>
  );
}

/** The iron stair down from the landing, with a handrail. */
function Stair() {
  const g = geometry();
  const tex = passageTextures();
  const steps = useRef<InstancedMesh>(null);
  const run = (STAIR.z1 - STAIR.z0) / STEPS;
  const rise = PASSAGE_DEPTH / STEPS;

  useLayoutEffect(() => {
    const m = steps.current;
    if (!m) return;
    const mat = new Matrix4();
    for (let i = 0; i < STEPS; i++) {
      const top = -(i + 1) * rise;
      mat.makeTranslation(0, top - 0.2, STAIR.z1 - (i + 0.5) * run);
      m.setMatrixAt(i, mat);
    }
    m.instanceMatrix.needsUpdate = true;
  }, [rise, run]);

  const stepGeo = useMemo(() => new BoxGeometry(STAIR.x1 - STAIR.x0, 0.4, run + 0.01), [run]);
  const railA = new Vector3(STAIR.x1 - 0.12, 0.95, STAIR.z1);
  const railB = new Vector3(STAIR.x1 - 0.12, LOW + 0.95, STAIR.z0);

  return (
    <group>
      <mesh geometry={g.landing} rotation-x={-Math.PI / 2} position-y={0.002} raycast={noRaycast}>
        <meshBasicMaterial map={tex.floor} color="#6d665d" />
      </mesh>
      <mesh
        geometry={g.landing}
        rotation-x={-Math.PI / 2}
        position-y={CORRIDOR_H}
        raycast={noRaycast}
      >
        <meshBasicMaterial map={tex.ceiling} color="#77706a" side={DoubleSide} />
      </mesh>
      <mesh geometry={g.stairCeiling} raycast={noRaycast}>
        <meshBasicMaterial map={tex.ceiling} color="#77706a" side={DoubleSide} />
      </mesh>
      {g.stairWalls.map((geo, i) => (
        <mesh key={i} geometry={geo}>
          <meshBasicMaterial map={tex.brick} color={BRICK} side={DoubleSide} />
        </mesh>
      ))}
      <instancedMesh ref={steps} args={[stepGeo, undefined, STEPS]} raycast={noRaycast}>
        <meshBasicMaterial color="#3b3631" />
      </instancedMesh>
      <Pipe a={railA} b={railB} r={0.025} color="#5a4a3a" />
    </group>
  );
}

// --- props --------------------------------------------------------------------------

const UP = new Vector3(0, 1, 0);

/** A straight pipe (cylinder) between two points. */
function Pipe({ a, b, r, color }: { a: Vector3; b: Vector3; r: number; color: string }) {
  const { mid, len, quat } = useMemo(() => {
    const dir = b.clone().sub(a);
    return {
      mid: a.clone().add(b).multiplyScalar(0.5),
      len: dir.length(),
      quat: new Quaternion().setFromUnitVectors(UP, dir.clone().normalize()),
    };
  }, [a, b]);
  return (
    <mesh position={mid} quaternion={quat} raycast={noRaycast}>
      <cylinderGeometry args={[r, r, len, 10]} />
      <meshBasicMaterial color={color} />
    </mesh>
  );
}

const v = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** The two pipe runs along the corridors' ceilings, hugging the north (z =
 *  LONG.z1) wall: height and inset from that wall, radius, colour. */
const PIPE_RUNS = [
  { y: LOW + CORRIDOR_H - 0.22, inset: 0.28, r: 0.09, color: "#5c4b3c" },
  { y: LOW + CORRIDOR_H - 0.45, inset: 0.45, r: 0.05, color: "#3d4a44" },
];

/** Steam and water pipes along the corridors' ceilings (side A's route), either
 *  side of the twisted stretch (which carries its own). */
function CorridorPipes() {
  const runs = useMemo(
    () =>
      PIPE_RUNS.map(({ y, inset, r, color }) => {
        const zn = LONG.z1 - inset;
        const xw = FOOT.x1 - inset;
        const xe = APPROACH.x1 - inset;
        return {
          r,
          color,
          pts: [
            [v(xw, y, FOOT.z1), v(xw, y, zn), v(TWIST.x0, y, zn)],
            [v(TWIST.x1, y, zn), v(xe, y, zn), v(xe, y, ROOM.z1)],
          ],
        };
      }),
    [],
  );
  return (
    <>
      {runs.flatMap(({ r, color, pts }, k) =>
        pts.flatMap((run, j) =>
          run
            .slice(1)
            .map((p, i) => <Pipe key={`${k}-${j}-${i}`} a={run[i]} b={p} r={r} color={color} />),
        ),
      )}
    </>
  );
}

/**
 * The twisted stretch of the long corridor (§2.8): its four faces, its pipes
 * and its bulbs, all turned with it. Drawn as part of each side's corridors.
 */
function TwistedStretch({ floorMat, ceilMat }: { floorMat: ReactElement; ceilMat: ReactElement }) {
  const tex = passageTextures();
  const faces = useMemo(
    () => ({
      floor: twistFaceGeometry("floor"),
      ceiling: twistFaceGeometry("ceiling"),
      north: twistFaceGeometry("north"),
      south: twistFaceGeometry("south"),
    }),
    [],
  );
  const pipes = useMemo(
    () =>
      PIPE_RUNS.map(({ y, inset, r, color }) => ({
        geo: twistPipeGeometry(y - TWIST.y, LONG.z1 - inset - TWIST.z, r),
        color,
      })),
    [],
  );
  return (
    <group>
      <mesh geometry={faces.floor} raycast={noRaycast}>
        {floorMat}
      </mesh>
      <mesh geometry={faces.ceiling} raycast={noRaycast}>
        {ceilMat}
      </mesh>
      {[faces.north, faces.south].map((geo, i) => (
        <mesh key={i} geometry={geo}>
          <meshBasicMaterial map={tex.brick} color={BRICK} side={DoubleSide} />
        </mesh>
      ))}
      {pipes.map((p, i) => (
        <mesh key={i} geometry={p.geo} raycast={noRaycast}>
          <meshBasicMaterial color={p.color} />
        </mesh>
      ))}
      <BulbSet bulbs={TWIST_BULBS} twisted />
    </group>
  );
}

/** Pipes along the boiler room walls and up from the boiler. */
function RoomPipes() {
  const top = ROOM_CEIL - 0.25;
  const runs = useMemo(
    () => [
      [v(ROOM.x0 + 0.25, top, ROOM.z1), v(ROOM.x0 + 0.25, top, ROOM.z0)],
      [v(ROOM.x1 - 0.25, top, ROOM.z1), v(ROOM.x1 - 0.25, top, ROOM.z0)],
      [v(BOILER.x, BOILER.axisY + BOILER.radius, BOILER.z - 1.5), v(BOILER.x, top, BOILER.z - 1.5)],
      [
        v(BOILER.x - 0.6, BOILER.axisY + BOILER.radius * 0.8, BOILER.z + 2.2),
        v(BOILER.x - 0.6, top - 0.3, BOILER.z + 2.2),
      ],
      [v(BOILER.x - 0.6, top - 0.3, BOILER.z + 2.2), v(ROOM.x0 + 0.25, top - 0.3, BOILER.z + 2.2)],
    ],
    [top],
  );
  return (
    <>
      {runs.map(([a, b], i) => (
        <Pipe
          key={i}
          a={a}
          b={b}
          r={i === 2 ? 0.34 : 0.1}
          color={i === 2 ? "#2a2420" : "#5c4b3c"}
        />
      ))}
    </>
  );
}

/** The boiler: a riveted drum on a brick firebox, gauges, a brass maker's plate,
 *  and the glow of its fire, breathing. */
function Boiler() {
  const tex = passageTextures();
  const shared = sharedTextures();
  const glow = useRef<MeshBasicMaterial>(null);
  const grate = useRef<MeshBasicMaterial>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const k = 0.75 + 0.15 * Math.sin(t * 1.7) + 0.1 * Math.sin(t * 5.3 + 1) * Math.sin(t * 0.7);
    if (glow.current) glow.current.opacity = 0.42 * k;
    if (grate.current) grate.current.color.setRGB(1, 0.35 + 0.15 * k, 0.08);
  });
  const R = BOILER.radius;
  const L = BOILER.length;
  const front = BOILER.x - R; // west face of the drum
  return (
    <group>
      <group position={[BOILER.x, BOILER.axisY, BOILER.z]}>
        <mesh rotation-x={Math.PI / 2} raycast={noRaycast}>
          <cylinderGeometry args={[R, R, L, 28, 1, true]} />
          <meshBasicMaterial color="#3a332d" side={DoubleSide} />
        </mesh>
        {[-L / 2, L / 2].map((z) => (
          <mesh key={z} position-z={z} rotation-y={z < 0 ? Math.PI : 0} raycast={noRaycast}>
            <circleGeometry args={[R, 28]} />
            <meshBasicMaterial color="#2f2924" side={DoubleSide} />
          </mesh>
        ))}
        {[-2.6, -1.3, 0, 1.3, 2.6].map((z) => (
          <mesh key={z} position-z={z} raycast={noRaycast}>
            <torusGeometry args={[R + 0.01, 0.045, 6, 28]} />
            <meshBasicMaterial color="#4c4238" />
          </mesh>
        ))}
        {/* gauges + maker's plate on the west face */}
        {[-1, 1].map((s) => (
          <mesh
            key={s}
            position={[-R - 0.02, 0.75, s * 0.7]}
            rotation-y={-Math.PI / 2}
            raycast={noRaycast}
          >
            <circleGeometry args={[0.24, 24]} />
            <meshBasicMaterial map={tex.gauge} />
          </mesh>
        ))}
        <group position={[-R - 0.02, 0.05, 0]} rotation-y={-Math.PI / 2}>
          <TextPlane
            width={1.4}
            height={0.36}
            style={{ background: "#6b5428", border: "rgba(30,20,8,0.8)" }}
            lines={[
              { text: "BABEL STEAM BOILER CO.", size: 0.22, bold: true, color: "#1e160a" },
              { text: "No. 7  ·  1888  ·  DO NOT EXCEED 140 LBS", size: 0.16, color: "#1e160a" },
            ]}
          />
        </group>
      </group>

      {/* the brick firebox beneath, its iron door facing the room */}
      <mesh position={[front - 0.2, LOW + 0.75, BOILER.z]} raycast={noRaycast}>
        <boxGeometry args={[1.3, 1.5, 3]} />
        <meshBasicMaterial map={tex.brick} color="#7a6458" />
      </mesh>
      <mesh
        position={[front - 0.86, LOW + 0.7, BOILER.z]}
        rotation-y={-Math.PI / 2}
        raycast={noRaycast}
      >
        <planeGeometry args={[0.95, 0.7]} />
        <meshBasicMaterial color="#1c1916" />
      </mesh>
      <mesh
        position={[front - 0.87, LOW + 0.52, BOILER.z]}
        rotation-y={-Math.PI / 2}
        raycast={noRaycast}
      >
        <planeGeometry args={[0.8, 0.14]} />
        <meshBasicMaterial ref={grate} color="#ff6a1a" toneMapped={false} />
      </mesh>
      {/* firelight on the floor in front */}
      <mesh
        position={[front - 2.2, LOW + 0.012, BOILER.z]}
        rotation-x={-Math.PI / 2}
        raycast={noRaycast}
      >
        <planeGeometry args={[4.4, 5.6]} />
        <meshBasicMaterial
          ref={glow}
          map={shared.glow}
          color="#ff7a2a"
          transparent
          opacity={0.4}
          blending={AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      {/* saddles */}
      {[-2, 2].map((dz) => (
        <mesh key={dz} position={[BOILER.x, LOW + 0.5, BOILER.z + dz]} raycast={noRaycast}>
          <boxGeometry args={[2.2, 1, 0.35]} />
          <meshBasicMaterial color="#4a4540" />
        </mesh>
      ))}
      {/* a valve wheel on the riser */}
      <mesh position={[BOILER.x, ROOM_CEIL - 2.4, BOILER.z - 1.5 - 0.36]} raycast={noRaycast}>
        <torusGeometry args={[0.26, 0.03, 6, 18]} />
        <meshBasicMaterial color="#8c2a1e" />
      </mesh>
    </group>
  );
}

/** The lever's arm: leaning away at rest, pulled toward the visitor. */
const LEVER_REST = -0.55;
const LEVER_PULLED = 0.55;
const LEVER_ARM = 0.85;
const LEVER_PIVOT = 0.95;

/** Where the arm is, `since` seconds after a pull: thrown over, held while the
 *  floor shakes, then easing back up of its own accord. */
function leverAngle(since: number): number {
  const ease = (t: number) => {
    const s = Math.max(0, Math.min(1, t));
    return s * s * (3 - 2 * s);
  };
  if (since < 0.3) return LEVER_REST + (LEVER_PULLED - LEVER_REST) * ease(since / 0.3);
  if (since < 2.5) return LEVER_PULLED;
  if (since < 4) return LEVER_PULLED + (LEVER_REST - LEVER_PULLED) * ease((since - 2.5) / 1.5);
  return LEVER_REST;
}

/**
 * The lever by the boiler (§2.8): a red iron arm in a cast housing, stencilled
 * DIVERTER. Pulling it (click) shakes the room and moves both of the passage's
 * doors to other hallways (store `pullLever`; App picks the new route).
 */
function Lever() {
  const arm = useRef<Group>(null);
  const data = useMemo(
    () => interactable({ kind: "lever", id: "passage:lever", label: "Pull the lever" }),
    [],
  );
  useFrame(() => {
    if (!arm.current) return;
    const since = (performance.now() - useMuseumStore.getState().lastLever) / 1000;
    arm.current.rotation.x = leverAngle(since);
  });
  return (
    <group position={[LEVER.x, LOW, LEVER.z]} rotation-y={LEVER.rot}>
      {/* the housing, and a quadrant plate the arm swings across */}
      <mesh position-y={LEVER_PIVOT / 2} raycast={noRaycast}>
        <boxGeometry args={[0.34, LEVER_PIVOT, 0.3]} />
        <meshBasicMaterial color="#2b2723" />
      </mesh>
      <mesh position={[0.175, LEVER_PIVOT, 0]} rotation-y={Math.PI / 2} raycast={noRaycast}>
        <circleGeometry args={[0.3, 20, 0, Math.PI]} />
        <meshBasicMaterial color="#4a4036" side={DoubleSide} />
      </mesh>
      <group position={[0, LEVER_PIVOT * 0.58, 0.152]}>
        <TextPlane
          width={0.3}
          height={0.17}
          style={{ background: "#6b5428", border: "rgba(30,20,8,0.8)" }}
          lines={[
            { text: "DIVERTER", size: 0.2, bold: true, color: "#1e160a" },
            { text: "do not operate", size: 0.13, italic: true, color: "#1e160a" },
          ]}
        />
      </group>
      {/* the arm, pivoting at the top of the housing */}
      <group ref={arm} position={[0.22, LEVER_PIVOT, 0]} rotation-x={LEVER_REST}>
        <mesh rotation-z={Math.PI / 2} raycast={noRaycast}>
          <cylinderGeometry args={[0.045, 0.045, 0.1, 12]} />
          <meshBasicMaterial color="#1c1916" />
        </mesh>
        <mesh position-y={LEVER_ARM / 2} raycast={noRaycast}>
          <cylinderGeometry args={[0.024, 0.03, LEVER_ARM, 10]} />
          <meshBasicMaterial color="#8c2a1e" />
        </mesh>
        <mesh position-y={LEVER_ARM} raycast={noRaycast}>
          <sphereGeometry args={[0.055, 12, 10]} />
          <meshBasicMaterial color="#141210" />
        </mesh>
      </group>
      {/* what the reticle finds: an invisible block around housing and arm */}
      <mesh position={[0.1, 0.95, 0]} userData={data}>
        <boxGeometry args={[0.6, 1.9, 1.3]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

/** A coal heap in the corner by the boiler. */
function Coal() {
  return (
    <mesh position={[MID.x + 1.4, LOW + 0.45, ROOM.z0 + 1.6]} raycast={noRaycast}>
      <coneGeometry args={[1.4, 0.9, 9]} />
      <meshBasicMaterial color="#141210" />
    </mesh>
  );
}

/** The workbench along the west wall, under the pinned papers. */
function Workbench() {
  const top = LOW + 1;
  return (
    <group>
      <mesh position={[MID.x - 5.15, top - 0.04, MID.z + 0.4]} raycast={noRaycast}>
        <boxGeometry args={[1.2, 0.08, 4.8]} />
        <meshBasicMaterial color="#3a2a1c" />
      </mesh>
      {[MID.z - 1.8, MID.z + 2.6].flatMap((z) =>
        [MID.x - 5.6, MID.x - 4.7].map((x) => (
          <mesh key={`${x}${z}`} position={[x, LOW + 0.48, z]} raycast={noRaycast}>
            <boxGeometry args={[0.08, 0.96, 0.08]} />
            <meshBasicMaterial color="#2a1e14" />
          </mesh>
        )),
      )}
    </group>
  );
}

/** A chalk circle on the floor, ringed by guttering candles. */
function ChalkCircle() {
  const tex = passageTextures();
  const flames = useRef<(MeshBasicMaterial | null)[]>([]);
  const c = { x: MID.x - 1.6, z: MID.z };
  const n = 7;
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    flames.current.forEach((m, i) => {
      if (m) m.opacity = 0.55 + 0.3 * Math.sin(t * (7 + i) + i * 1.7) * Math.sin(t * 2.3 + i);
    });
  });
  return (
    <group position={[c.x, LOW, c.z]}>
      <mesh position-y={0.01} rotation-x={-Math.PI / 2} raycast={noRaycast}>
        <planeGeometry args={[3.4, 3.4]} />
        <meshBasicMaterial map={tex.circle} transparent opacity={0.6} depthWrite={false} />
      </mesh>
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2 - Math.PI / 2;
        const x = Math.cos(a) * 1.78;
        const z = Math.sin(a) * 1.78;
        const h = 0.12 + ((i * 37) % 5) * 0.03;
        return (
          <group key={i} position={[x, 0, z]}>
            <mesh position-y={h / 2} raycast={noRaycast}>
              <cylinderGeometry args={[0.035, 0.04, h, 8]} />
              <meshBasicMaterial color="#d9cfb8" />
            </mesh>
            <Billboard position-y={h + 0.06}>
              <mesh raycast={noRaycast}>
                <planeGeometry args={[0.12, 0.2]} />
                <meshBasicMaterial
                  ref={(m) => {
                    flames.current[i] = m;
                  }}
                  map={sharedTextures().glow}
                  color="#ffb45a"
                  transparent
                  blending={AdditiveBlending}
                  depthWrite={false}
                  toneMapped={false}
                />
              </mesh>
            </Billboard>
          </group>
        );
      })}
    </group>
  );
}

/** The passage's caged bulbs, skipping the far stair's (it isn't drawn). */
function Bulbs({ nearSide }: { nearSide: 0 | 1 }) {
  const bulbs = useMemo(
    () =>
      BULBS.filter((b) => {
        const farStair = (p: Local) => inBox(LANDING, p) || inBox(STAIR, p);
        const mirrored = { x: 2 * MID.x - b.x, z: 2 * MID.z - b.z };
        return nearSide === 0 ? !farStair(mirrored) : !farStair(b);
      }),
    [nearSide],
  );
  return <BulbSet bulbs={bulbs} />;
}

/** Caged bulbs and the pools of light beneath them; some flicker and cut out.
 *  `twisted`: each is carried round with the twisted stretch at its x. */
function BulbSet({ bulbs, twisted = false }: { bulbs: Bulb[]; twisted?: boolean }) {
  const shared = sharedTextures();
  const mats = useRef<(MeshBasicMaterial | null)[]>([]);
  const pools = useRef<(MeshBasicMaterial | null)[]>([]);
  const state = useRef<{ off: number }[]>([]);

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    bulbs.forEach((b, i) => {
      const s = (state.current[i] ??= { off: 0 });
      let k = 1;
      if (b.flicker) {
        if (s.off > 0) s.off -= dt;
        else if (Math.random() < dt * 0.35) s.off = 0.05 + Math.random() * 0.25;
        k = s.off > 0 ? 0.08 : 0.85 + 0.15 * Math.sin(t * 31 + i * 3) * Math.sin(t * 7 + i);
      }
      const m = mats.current[i];
      const p = pools.current[i];
      if (m) m.color.setRGB(k, 0.86 * k, 0.6 * k);
      if (p) p.opacity = 0.3 * k;
    });
  });

  // On the twisted stretch a pool is a strip of the floor itself (a flat plane
  // would cut through the helical floor).
  const twistedPools = useMemo(
    () => (twisted ? bulbs.map((b) => twistPoolGeometry(b.x, 3.4)) : null),
    [bulbs, twisted],
  );

  return (
    <>
      {bulbs.map((b, i) => {
        const poolMat = (
          <meshBasicMaterial
            ref={(m) => {
              pools.current[i] = m;
            }}
            map={shared.glow}
            color="#ffd29a"
            transparent
            opacity={0.3}
            blending={AdditiveBlending}
            depthWrite={false}
            side={DoubleSide}
          />
        );
        const lamp = (
          <group position={[b.x, 0, b.z]}>
            <mesh position-y={b.y} raycast={noRaycast}>
              <sphereGeometry args={[0.07, 10, 8]} />
              <meshBasicMaterial
                ref={(m) => {
                  mats.current[i] = m;
                }}
                color="#ffdca0"
                toneMapped={false}
              />
            </mesh>
            <mesh position-y={b.y + 0.02} raycast={noRaycast}>
              <torusGeometry args={[0.1, 0.008, 4, 12]} />
              <meshBasicMaterial color="#222" />
            </mesh>
            {!twistedPools && (
              <mesh position-y={floorYAt(b) + 0.014} rotation-x={-Math.PI / 2} raycast={noRaycast}>
                <planeGeometry args={[3.4, 3.4]} />
                {poolMat}
              </mesh>
            )}
          </group>
        );
        if (!twistedPools) return <group key={i}>{lamp}</group>;
        const turn = twistAbout(b.x);
        return (
          <group key={i}>
            <group position={turn.position} rotation-x={turn.rotationX}>
              <group position={turn.inner}>{lamp}</group>
            </group>
            <mesh geometry={twistedPools[i]} raycast={noRaycast}>
              {poolMat}
            </mesh>
          </group>
        );
      })}
    </>
  );
}

// --- the occult objects ----------------------------------------------------------------

function OccultObject({ slot, artwork }: { slot: OccultSlot; artwork: Artwork }) {
  const data = useMemo(
    () => interactable({ kind: "specimen", id: artwork.id, label: artwork.title, artwork }),
    [artwork],
  );
  const floor = floorYAt(slot);
  const image = (w: number, h: number) => (
    <Suspense
      fallback={
        <mesh userData={data}>
          <planeGeometry args={[w, h]} />
          <meshBasicMaterial color="#5a5040" />
        </mesh>
      }
    >
      <ArtImage url={artwork.thumbUrl} width={w} height={h} userData={data} />
    </Suspense>
  );

  if (slot.kind === "plate") {
    // A sheet tacked to the brick, a little askew.
    return (
      <group position={[slot.x, floor + slot.y, slot.z]} rotation-y={slot.rot}>
        <group rotation-z={slot.tilt ?? 0}>
          <mesh position-z={0.004} raycast={noRaycast}>
            <planeGeometry args={[0.86, 1.08]} />
            <meshBasicMaterial color="#cdbf9e" />
          </mesh>
          <group position-z={0.01}>{image(0.76, 0.96)}</group>
          <mesh position={[0, 0.5, 0.016]} raycast={noRaycast}>
            <circleGeometry args={[0.018, 8]} />
            <meshBasicMaterial color="#1a1a1a" />
          </mesh>
        </group>
        <ArtLabel
          artwork={artwork}
          width={0.42}
          height={0.26}
          faces={[{ position: [0.68, -0.42, 0.006], rotationY: 0 }]}
        />
      </group>
    );
  }

  if (slot.kind === "bench") {
    return (
      <group position={[slot.x, floor, slot.z]} rotation-y={slot.rot}>
        <Billboard position-y={slot.y} lockX lockZ>
          {image(0.5, 0.42)}
        </Billboard>
        <ArtLabel
          artwork={artwork}
          width={0.34}
          height={0.21}
          faces={[{ position: [0, 0.86, 0.62], rotationY: 0 }]}
        />
      </group>
    );
  }

  if (slot.kind === "case") {
    return (
      <group position={[slot.x, floor, slot.z]} rotation-y={slot.rot}>
        <Vitrine width={0.7} depth={0.7} plinthHeight={1} glassHeight={0.6} plinthColor="#241a12">
          <Billboard lockX lockZ>
            {image(0.56, 0.46)}
          </Billboard>
        </Vitrine>
        <ArtLabel
          artwork={artwork}
          width={0.5}
          height={0.3}
          faces={[{ position: [0, 0.62, 0.353], rotationY: 0 }]}
        />
      </group>
    );
  }

  // lectern: a slanted board on a post, the book open on it
  return (
    <group position={[slot.x, floor, slot.z]} rotation-y={slot.rot}>
      <mesh position-y={0.5} raycast={noRaycast}>
        <boxGeometry args={[0.12, 1, 0.12]} />
        <meshBasicMaterial color="#2a1e14" />
      </mesh>
      <group position-y={1.1} rotation-x={-0.6}>
        <mesh raycast={noRaycast}>
          <boxGeometry args={[0.8, 0.62, 0.04]} />
          <meshBasicMaterial color="#3a2a1c" />
        </mesh>
        <group position-z={0.025}>{image(0.74, 0.56)}</group>
      </group>
      <ArtLabel
        artwork={artwork}
        width={0.36}
        height={0.22}
        faces={[{ position: [0, 0.62, 0.07], rotationY: 0 }]}
      />
    </group>
  );
}
