import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  AdditiveBlending,
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Object3D,
  type DirectionalLight,
} from "three";
import { lightWeight } from "../navigation/rideState";
import { SUN, SUN_COLOR } from "../geometry/sun";

/** The sun as a light, weighted like the stop's other lights during a ride. With
 *  `shadows`, it casts them over a box `extent` metres across, centred on `at`. */
export function Sunlight({
  level,
  intensity,
  shadows,
  at = [0, 0, 0],
  extent = 30,
}: {
  level: number;
  intensity: number;
  shadows?: boolean;
  at?: [number, number, number];
  extent?: number;
}) {
  const light = useRef<DirectionalLight>(null);
  const target = useMemo(() => new Object3D(), []);
  useEffect(() => {
    target.position.set(...at);
    target.updateMatrixWorld();
    if (light.current) light.current.target = target;
  }, [target, at]);
  useFrame(() => {
    if (light.current) light.current.intensity = intensity * lightWeight(level);
  });
  const d = 40;
  const half = extent / 2;
  return (
    <>
      <primitive object={target} />
      <directionalLight
        ref={light}
        color={SUN_COLOR}
        intensity={intensity * lightWeight(level)}
        position={[at[0] + SUN.x * d, at[1] + SUN.y * d, at[2] + SUN.z * d]}
        castShadow={shadows}
        shadow-mapSize-width={shadows ? 2048 : 512}
        shadow-mapSize-height={shadows ? 2048 : 512}
        shadow-camera-left={-half}
        shadow-camera-right={half}
        shadow-camera-top={half}
        shadow-camera-bottom={-half}
        shadow-camera-near={1}
        shadow-camera-far={d * 2}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />
    </>
  );
}

/**
 * A shaft of sunlight through a window: the window's outline (world points, in
 * order) swept away from the sun until it nears the floor, glowing faintly where
 * it enters and fading to nothing as it falls. Additive and depth-test only, so
 * it reads as lit dust in the air rather than as a solid.
 */
export function SunBeam({ outline, strength = 1 }: { outline: [number, number, number][]; strength?: number }) {
  const geo = useMemo(() => beamGeometry(outline, strength), [outline, strength]);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <mesh geometry={geo} raycast={() => null} renderOrder={2}>
      <meshBasicMaterial
        vertexColors
        transparent
        blending={AdditiveBlending}
        depthWrite={false}
        side={DoubleSide}
        toneMapped={false}
      />
    </mesh>
  );
}

function beamGeometry(outline: [number, number, number][], strength: number): BufferGeometry {
  const pos: number[] = [];
  const col: number[] = [];
  const warm = [1, 0.93, 0.8];
  const end = (p: [number, number, number]): [number, number, number] => {
    const len = Math.max(0.5, (p[1] - 0.15) / SUN.y);
    return [p[0] - SUN.x * len, p[1] - SUN.y * len, p[2] - SUN.z * len];
  };
  const a0 = 0.12 * strength;
  const push = (p: [number, number, number], alpha: number) => {
    pos.push(...p);
    col.push(warm[0], warm[1], warm[2], alpha);
  };
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i];
    const b = outline[(i + 1) % outline.length];
    const ea = end(a);
    const eb = end(b);
    push(a, a0);
    push(b, a0);
    push(eb, 0);
    push(a, a0);
    push(eb, 0);
    push(ea, 0);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new Float32BufferAttribute(col, 4));
  return g;
}
