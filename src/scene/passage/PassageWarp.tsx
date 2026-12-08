import { useMemo, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Euler, Matrix4, type Group } from "three";
import type { Frame } from "../../geometry/hallway";
import { TWIST, passageFrame, toPassageLocal, twistUnder } from "../../geometry/passage";
import { useMuseumStore } from "../../state/store";

/** How long the floor shakes after the lever is pulled (s), and how hard. */
const SHAKE_S = 1.4;
const SHAKE_ROT = 0.03;
const SHAKE_LIFT = 0.04;

/**
 * Turns the whole scene (the `world` group) about the visitor, for two things
 * in the service passage (§2.8). The camera itself never moves for these, so
 * walking, collision and the hand-overs all stay flat and exact.
 *
 *  - The twist: the long corridor's section turns a full revolution along its
 *    middle. Standing in it at x, the world is turned back by the corridor's
 *    turn there, about the corridor's axis — so the stretch underfoot is level
 *    and everything else, the corridor ahead included, turns around you.
 *  - The lever: for a moment after it's pulled, the world jolts about the
 *    visitor's eye — the floor shaking as something, somewhere, moves.
 */
export function PassageWarp({
  world,
  hallDoor,
}: {
  world: RefObject<Group | null>;
  /** The near passage end's hallway door frame, if a passage is walked from
   *  this room. */
  hallDoor: Frame | null;
}) {
  const camera = useThree((s) => s.camera);
  const m = useMemo(
    () => ({
      frame: new Matrix4(),
      inv: new Matrix4(),
      step: new Matrix4(),
      rot: new Matrix4(),
      euler: new Euler(),
      settled: true,
      /** Reduced motion: no shaking (the notice still says what happened). */
      calm: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false,
    }),
    [],
  );

  useFrame(({ clock }) => {
    const g = world.current;
    if (!g) return;
    const st = useMuseumStore.getState();
    const theta =
      hallDoor && st.passage
        ? twistUnder(toPassageLocal(hallDoor, camera.position.x, camera.position.z))
        : 0;
    const since = (performance.now() - st.lastLever) / 1000;
    const shake = since < SHAKE_S && !m.calm ? (1 - since / SHAKE_S) ** 2 : 0;

    if (theta === 0 && shake === 0) {
      if (!m.settled) {
        g.matrix.identity();
        g.matrixWorldNeedsUpdate = true;
        m.settled = true;
      }
      return;
    }
    m.settled = false;
    const out = g.matrix.identity();

    if (theta !== 0 && hallDoor) {
      // frame · T(axis) · Rx(−θ) · T(−axis) · frame⁻¹, in the room's frame
      const pf = passageFrame(hallDoor);
      m.frame.makeRotationY(pf.rot).setPosition(pf.x, 0, pf.z);
      m.inv.copy(m.frame).invert();
      out.multiply(m.frame);
      out.multiply(m.step.makeTranslation(0, TWIST.y, TWIST.z));
      out.multiply(m.rot.makeRotationX(-theta));
      out.multiply(m.step.makeTranslation(0, -TWIST.y, -TWIST.z));
      out.multiply(m.inv);
    }

    if (shake > 0) {
      const t = clock.elapsedTime;
      const n = (a: number, b: number, c: number) => Math.sin(t * a + c) * Math.sin(t * b + 2 * c);
      const k = SHAKE_ROT * shake;
      m.euler.set(k * n(23, 7.1, 0), k * 0.6 * n(19, 5.3, 1), k * n(29, 9.7, 2));
      const p = camera.position;
      // about the eye: T(eye + lift) · R · T(−eye) · (twist)
      m.step.makeTranslation(p.x, p.y + SHAKE_LIFT * shake * n(31, 3.3, 3), p.z);
      m.rot.makeRotationFromEuler(m.euler);
      m.step.multiply(m.rot);
      m.rot.makeTranslation(-p.x, -p.y, -p.z);
      m.step.multiply(m.rot);
      out.premultiply(m.step);
    }
    g.matrixWorldNeedsUpdate = true;
  });

  return null;
}
