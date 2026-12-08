import { useLayoutEffect, useMemo, useRef } from "react";
import type { Group } from "three";
import type { Hallway, Passage, Room as RoomModel } from "../model/types";
import { hallwayEndIndex } from "../model/deriveMuseum";
import { passageFromRoom, passageSideOf } from "../model/passage";
import { doorFrame } from "../geometry/hallway";
import { stopHeight } from "../geometry/lift";
import { activeWalkArea, roomWalkArea } from "../navigation/walkable";
import { useMuseumStore } from "../state/store";
import { Room } from "./Room";
import { Atrium } from "./Atrium";
import { CameraRig } from "./CameraRig";
import { NavTriggers } from "./NavTriggers";
import { Interaction } from "./Interaction";
import { Lift } from "./lift/Lift";
import { LiftRide } from "./lift/LiftRide";
import { EntranceHall } from "./entrance/EntranceHall";
import { Atmosphere } from "./Atmosphere";
import { HallwayView } from "./hallway/HallwayView";
import { PassageWarp } from "./passage/PassageWarp";

/**
 * The active room scene (§2.4): the room itself plus the hallways beyond its
 * doorways (§2.7), all in the room's own frame — no two rooms ever share a
 * coordinate space. Hallways are keyed by id, so the one being walked survives
 * the hand-over to the far room and just re-anchors to that room's doorway.
 *
 * The atria and the entrance hall are the lift's stops (§2.6, §3.3). Its
 * platform is drawn wherever the visitor is; during a ride every stop it passes
 * is drawn too, stacked at its height in the shaft — the shaft is real,
 * Euclidean geometry, so the stops genuinely coexist until the re-base on
 * arrival.
 *
 * Two hallways hold the doors of the service passage (§2.8); it's drawn off the
 * door in the frame of the room it's walked from, and hands over at the middle
 * of its boiler room just as a hallway does at its bend. Which two hallways is
 * up to the lever in its boiler room (App holds the current pair). In its
 * twisted corridor, and when the lever is pulled, PassageWarp turns the whole
 * drawn world about the visitor.
 */
export function Scene({
  room,
  rooms,
  hallways,
  passage,
  stops,
  floorTitles,
}: {
  room: RoomModel;
  rooms: Map<string, RoomModel>;
  hallways: Map<string, Hallway>;
  passage?: Passage;
  /** The lift's stops, bottom to top. */
  stops: RoomModel[];
  floorTitles: Map<number, string>;
}) {
  const ride = useMuseumStore((s) => s.ride);
  const world = useRef<Group>(null);
  const titleOf = (r: RoomModel) => floorTitles.get(r.floorLevel) ?? `Floor ${r.floorLevel + 1}`;
  const isStop = room.kind === "atrium" || room.kind === "entrance";
  // Every other stop the ride passes, or arrives at.
  const passing = ride
    ? stops.filter(
        (s) =>
          s.id !== room.id &&
          s.floorLevel >= Math.min(ride.from, ride.to) &&
          s.floorLevel <= Math.max(ride.from, ride.to),
      )
    : [];
  const passageHere = useMemo(
    () => passageFromRoom(passage, hallways, room.id)?.here,
    [passage, hallways, room.id],
  );

  // Swap the walkable area in the same commit as the geometry.
  useLayoutEffect(() => {
    activeWalkArea.current = roomWalkArea(
      room,
      passageHere ? { wall: passageHere.wall, side: passageHere.side } : undefined,
    );
  }, [room, passageHere]);

  return (
    <>
      {/* Everything drawn, in one group the service passage can turn (§2.8). */}
      <group ref={world} matrixAutoUpdate={false}>
        {isStop ? (
          <Stop key={room.id} room={room} rooms={rooms} stops={stops} titleOf={titleOf} />
        ) : (
          <Room key={room.id} room={room} floorTitle={titleOf(room)} />
        )}
        <RoomHallways room={room} hallways={hallways} passage={passage} />
        {isStop && <Lift here={room} stops={stops} />}

        {passing.map((s) => (
          <group key={s.id} position-y={stopHeight(s.floorLevel) - stopHeight(room.floorLevel)}>
            <Stop room={s} rooms={rooms} stops={stops} titleOf={titleOf} />
            <RoomHallways room={s} hallways={hallways} passage={passage} />
          </group>
        ))}
      </group>

      <PassageWarp world={world} hallDoor={passageHere ? doorFrame(passageHere.wall) : null} />
      <CameraRig room={room} />
      <NavTriggers room={room} hallways={hallways} passage={passage} />
      <LiftRide room={room} stops={stops} />
      <Atmosphere room={room} rooms={rooms} />
      <Interaction />
    </>
  );
}

/** One of the lift's stops: an atrium, or the entrance hall. */
function Stop({
  room,
  rooms,
  stops,
  titleOf,
}: {
  room: RoomModel;
  rooms: Map<string, RoomModel>;
  stops: RoomModel[];
  titleOf: (r: RoomModel) => string;
}) {
  const i = stops.findIndex((s) => s.id === room.id);
  const lift = { below: i > 0, above: i >= 0 && i < stops.length - 1 ? stops[i + 1].floorLevel : null };
  if (room.kind === "entrance") return <EntranceHall room={room} lift={lift} />;
  return <Atrium room={room} rooms={rooms} floorTitle={titleOf(room)} lift={lift} />;
}

/** The hallways opening off a room's doorways, each anchored at its doorway. */
function RoomHallways({
  room,
  hallways,
  passage,
}: {
  room: RoomModel;
  hallways: Map<string, Hallway>;
  passage?: Passage;
}) {
  return (
    <>
      {room.exits.map((exit) => {
        if (exit.wallIndex === undefined || !exit.hallwayId) return null;
        const hallway = hallways.get(exit.hallwayId);
        if (!hallway) return null;
        const end = hallwayEndIndex(hallway, room.id);
        if (end === -1) return null;
        const side = passageSideOf(passage, hallway.id);
        return (
          <HallwayView
            key={hallway.id}
            hallway={hallway}
            frame={doorFrame(exit.wallIndex)}
            end={end}
            passage={
              side === null || !passage
                ? undefined
                : // The passage is walked in the frame of the hallway's ends[0]
                  // room; from the far end only its (closed) door shows.
                  { side, full: end === 0, exhibits: passage.exhibits }
            }
          />
        );
      })}
    </>
  );
}
