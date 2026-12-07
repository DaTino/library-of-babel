import { useFrame, useThree } from "@react-three/fiber";
import { Color, Fog } from "three";
import { useMuseumStore } from "../../state/store";
import { STAIR_FOOT_T } from "../../geometry/passage";

const ABOVE = { near: 10, far: 30, color: new Color("#07070a") };
const BELOW = { near: 2.5, far: 17, color: new Color("#0b0706") };
const tmp = new Color();

/**
 * Below the Library (§2.8) the air thickens: as the visitor goes down into the
 * service passage the fog closes in and warms toward soot-brown, and lifts
 * again on the way back up. Fog depends only on distance, so it stays
 * consistent across the frame swap in the boiler room.
 */
export function PassageAtmosphere() {
  const scene = useThree((s) => s.scene);
  useFrame((_, dt) => {
    const fog = scene.fog;
    if (!(fog instanceof Fog)) return;
    const p = useMuseumStore.getState().passage;
    // Fully "below" by the foot of the stair.
    const k = p ? Math.min(1, p.t / STAIR_FOOT_T) : 0;
    const ease = Math.min(1, dt * 2.5);
    fog.near += (ABOVE.near + (BELOW.near - ABOVE.near) * k - fog.near) * ease;
    fog.far += (ABOVE.far + (BELOW.far - ABOVE.far) * k - fog.far) * ease;
    tmp.copy(ABOVE.color).lerp(BELOW.color, k);
    fog.color.lerp(tmp, ease);
  });
  return null;
}
