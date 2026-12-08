import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { AdditiveBlending, BackSide, DoubleSide, type Group } from "three";
import { WELL_RADIUS, hatchesFor, stopCeiling, stopHeight } from "../../geometry/lift";
import { rideState } from "../../navigation/rideState";
import { useMuseumStore } from "../../state/store";
import { hatchTexture } from "./liftTextures";

const noRaycast = () => null;
const SHAFT_STONE = "#cfc7b8";

/**
 * One stop's share of the lift's shaft (§2.6), in that stop's frame: a gilded rim
 * round the hole in its floor (or, at the bottom, a shallow pit), and overhead
 * either a bronze hatch that parts for a ride plus the short shaft up to the next
 * stop's floor — or, at the top, a glazed lantern full of daylight.
 */
export function LiftShaft({
  level,
  below,
  above,
}: {
  level: number;
  /** Is there a stop under this one? Else a pit. */
  below: boolean;
  /** The next stop up, if any. Else a skylight. */
  above: number | null;
}) {
  const ceiling = stopCeiling(level);
  return (
    <group>
      {/* the rim of the well, flush with the floor */}
      <mesh rotation-x={-Math.PI / 2} position-y={0.004} raycast={noRaycast} receiveShadow>
        <ringGeometry args={[WELL_RADIUS, WELL_RADIUS + 0.16, 72]} />
        <meshStandardMaterial color="#b8924a" metalness={0.7} roughness={0.35} />
      </mesh>
      {!below && <Pit />}
      {/* a moulded ring round the opening overhead */}
      <mesh rotation-x={Math.PI / 2} position-y={ceiling - 0.005} raycast={noRaycast}>
        <ringGeometry args={[WELL_RADIUS, WELL_RADIUS + 0.3, 72]} />
        <meshStandardMaterial color="#d8c08a" metalness={0.4} roughness={0.5} side={DoubleSide} />
      </mesh>
      {above === null ? (
        <Skylight ceiling={ceiling} />
      ) : (
        <>
          <Hatch level={level} ceiling={ceiling} />
          {/* the short shaft through the slab to the next stop's floor */}
          <mesh
            position-y={(ceiling + stopHeight(above) - stopHeight(level)) / 2}
            raycast={noRaycast}
          >
            <cylinderGeometry
              args={[
                WELL_RADIUS,
                WELL_RADIUS,
                stopHeight(above) - stopHeight(level) - ceiling,
                48,
                1,
                true,
              ]}
            />
            <meshStandardMaterial color={SHAFT_STONE} roughness={0.9} side={BackSide} />
          </mesh>
        </>
      )}
    </group>
  );
}

/** The bottom of the shaft: where the platform rests when it's at the lowest stop. */
function Pit() {
  const depth = 0.9;
  return (
    <group>
      <mesh position-y={-depth / 2} raycast={noRaycast}>
        <cylinderGeometry args={[WELL_RADIUS, WELL_RADIUS, depth, 48, 1, true]} />
        <meshStandardMaterial color="#3a3630" roughness={0.9} side={BackSide} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={-depth} raycast={noRaycast}>
        <circleGeometry args={[WELL_RADIUS, 48]} />
        <meshStandardMaterial color="#2a2722" roughness={1} />
      </mesh>
    </group>
  );
}

/** Two bronze half-discs that slide apart into the slab when a ride passes
 *  through this ceiling (rideState.hatch), and close behind it. */
function Hatch({ level, ceiling }: { level: number; ceiling: number }) {
  const left = useRef<Group>(null);
  const right = useRef<Group>(null);
  const map = hatchTexture();
  useFrame(() => {
    const ride = useMuseumStore.getState().ride;
    const opens = ride !== null && hatchesFor(ride.from, ride.to).includes(level);
    const k = opens ? rideState.hatch : 0;
    const d = k * (WELL_RADIUS + 0.1);
    if (left.current) left.current.position.x = -d;
    if (right.current) right.current.position.x = d;
  });
  const leaf = (start: number) => (
    <mesh rotation-x={Math.PI / 2} raycast={noRaycast}>
      <circleGeometry args={[WELL_RADIUS + 0.04, 40, start, Math.PI]} />
      <meshStandardMaterial map={map} metalness={0.6} roughness={0.4} side={DoubleSide} />
    </mesh>
  );
  // In the xz-plane (after the leaf's rotation), angles π/2…3π/2 are the −x half.
  return (
    <group position-y={ceiling + 0.03}>
      <group ref={left}>{leaf(Math.PI / 2)}</group>
      <group ref={right}>{leaf(-Math.PI / 2)}</group>
    </group>
  );
}

/** The top floor's ceiling opens into a glazed lantern: daylight pours down the
 *  shaft onto the platform. */
function Skylight({ ceiling }: { ceiling: number }) {
  const h = 1.7;
  const mullions = 12;
  return (
    <group position-y={ceiling}>
      <mesh position-y={h / 2} raycast={noRaycast}>
        <cylinderGeometry args={[WELL_RADIUS, WELL_RADIUS, h, 48, 1, true]} />
        <meshBasicMaterial color="#eef5fb" side={BackSide} toneMapped={false} />
      </mesh>
      <mesh position-y={h} raycast={noRaycast}>
        <sphereGeometry args={[WELL_RADIUS, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2.4]} />
        <meshBasicMaterial color="#fbfdff" side={BackSide} toneMapped={false} />
      </mesh>
      {Array.from({ length: mullions }, (_, i) => {
        const a = (i / mullions) * Math.PI * 2;
        return (
          <mesh
            key={i}
            position={[(WELL_RADIUS - 0.03) * Math.cos(a), h / 2, (WELL_RADIUS - 0.03) * Math.sin(a)]}
            raycast={noRaycast}
          >
            <boxGeometry args={[0.06, h, 0.06]} />
            <meshStandardMaterial color="#5a4a30" metalness={0.5} roughness={0.5} />
          </mesh>
        );
      })}
      <mesh position-y={h} rotation-x={Math.PI / 2} raycast={noRaycast}>
        <torusGeometry args={[WELL_RADIUS - 0.03, 0.03, 8, 48]} />
        <meshStandardMaterial color="#5a4a30" metalness={0.5} roughness={0.5} />
      </mesh>
      {/* a soft shaft of light down onto the platform */}
      <mesh position-y={-ceiling / 2 + 0.3} raycast={noRaycast}>
        <cylinderGeometry args={[WELL_RADIUS * 0.92, WELL_RADIUS * 0.98, ceiling - 0.6, 40, 1, true]} />
        <meshBasicMaterial
          color="#fff2d6"
          transparent
          opacity={0.022}
          blending={AdditiveBlending}
          depthWrite={false}
          side={DoubleSide}
        />
      </mesh>
    </group>
  );
}
