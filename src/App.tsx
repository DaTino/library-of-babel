import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { ActiveControls } from "./controls";
import { Scene } from "./scene/Scene";
import { Hud } from "./ui/Hud";
import { Overlays } from "./ui/Overlays";
import { Transition } from "./ui/Transition";
import { useAudio } from "./audio/useAudio";
import { placeholderContent } from "./data/placeholder";
import { deriveMuseum, hallwaysById, liftStops, roomsById } from "./model/deriveMuseum";
import { floorArtUrls } from "./model/assets";
import { releaseTexturesExcept } from "./scene/textureBudget";
import { FLOORS } from "./config/layout";
import { loadCachedContent, loadSoundtrack } from "./content/load";
import { applyCuration, type CurationManifest } from "./content/curation";
import { applySoundtrack } from "./content/soundtrack";
import { nextPassageRoute, passageFromRoom, passageRebase } from "./model/passage";
import { audioEngine } from "./audio/AudioEngine";
import type { MusicManifest } from "./content/types";
import { loadCuration, onCurationChange } from "./content/loadCuration";
import { EYE_HEIGHT } from "./geometry/hexagon";
import { ENTRANCE_LEVEL } from "./geometry/lift";
import { SPAWN } from "./geometry/entrance";
import { ENTRANCE_ID } from "./model/labels";
import type { Museum } from "./model/types";
import { useMuseumStore } from "./state/store";

export default function App() {
  const currentRoomId = useMuseumStore((s) => s.currentRoomId);
  const setLocked = useMuseumStore((s) => s.setLocked);

  // Start with placeholder content; swap in the build-time cache when present (§8),
  // add the downloaded soundtrack (§8.7), then pin the owner's curated images and
  // music on top (§8.6).
  const [downloaded, setDownloaded] = useState<Museum>(() =>
    deriveMuseum(FLOORS, placeholderContent),
  );
  const [soundtrack, setSoundtrack] = useState<MusicManifest | null>(null);
  const [curation, setCuration] = useState<CurationManifest | null>(null);
  const museum = useMemo(
    () =>
      applyCuration(applySoundtrack(downloaded, soundtrack), curation, import.meta.env.BASE_URL),
    [downloaded, soundtrack, curation],
  );
  const rooms = useMemo(() => roomsById(museum), [museum]);
  const hallways = useMemo(() => hallwaysById(museum), [museum]);
  const stops = useMemo(() => liftStops(museum), [museum]);
  const floorTitles = useMemo(
    () =>
      new Map([
        [ENTRANCE_LEVEL, "Entrance Hall"],
        ...museum.floors.map((f): [number, string] => [f.level, f.title ?? `Floor ${f.level + 1}`]),
      ]),
    [museum],
  );
  const room = rooms.get(currentRoomId) ?? rooms.get(ENTRANCE_ID) ?? rooms.get("floor-1:atrium")!;
  const floorTitle = floorTitles.get(room.floorLevel) ?? `Floor ${room.floorLevel}`;

  // The service passage (§2.8): opening off its configured hallways until the
  // lever in its boiler room moves it.
  const passageRoute = useMuseumStore((s) => s.passageRoute);
  const passage = useMemo(
    () =>
      museum.passage && passageRoute
        ? { ...museum.passage, hallways: passageRoute }
        : museum.passage,
    [museum.passage, passageRoute],
  );
  const passageHere = useMemo(
    () => passageFromRoom(passage, hallways, room.id)?.here,
    [passage, hallways, room.id],
  );
  useAudio(room, rooms, museum.houseMusic, passageHere?.hallway.ends[1].roomId);

  // The lever: pick two other hallways (on different floors) and move the doors
  // there, re-basing the visitor — who is standing in the boiler room — into
  // their side's new room in the same commit. Nothing in view changes.
  const leverPulls = useMuseumStore((s) => s.leverPulls);
  const handledPulls = useRef(0);
  useEffect(() => {
    if (leverPulls === handledPulls.current || !passage) return;
    handledPulls.current = leverPulls;
    audioEngine.rumble();
    const route = nextPassageRoute(passage.hallways, hallways, rooms);
    if (!route) return;
    useMuseumStore.getState().movePassage(route, passageRebase(passage, route, hallways, room.id));
  }, [leverPulls, passage, hallways, rooms, room.id]);

  useEffect(() => {
    let cancelled = false;
    loadCachedContent().then((provider) => {
      if (provider && !cancelled) setDownloaded(deriveMuseum(FLOORS, provider));
    });
    loadSoundtrack().then((m) => {
      if (m && !cancelled) setSoundtrack(m);
    });
    const refreshCuration = () =>
      loadCuration().then((c) => {
        if (!cancelled) setCuration(c);
      });
    void refreshCuration();
    // While the admin page is open (dev), its saves show up here live.
    const stop = onCurationChange(refreshCuration);
    return () => {
      cancelled = true;
      stop();
    };
  }, []);

  useEffect(() => {
    const onChange = () => setLocked(Boolean(document.pointerLockElement));
    document.addEventListener("pointerlockchange", onChange);
    return () => document.removeEventListener("pointerlockchange", onChange);
  }, [setLocked]);

  // Texture-budget pass (§12): when the visitor changes floors (or content swaps
  // in), drop every cached texture that isn't on the current floor — its rooms
  // and its hallways. Safe because floors only meet in the lift's shaft, whose
  // stops hang no art, and the floor we leave is unmounted in the same commit
  // that changes the level.
  useEffect(() => {
    releaseTexturesExcept(floorArtUrls(museum, room.floorLevel));
  }, [museum, room.floorLevel]);

  return (
    <div className="app">
      <Canvas
        dpr={[1, 2]}
        shadows
        // The entrance hall's rotunda is cut where its arch opens (§3.3).
        onCreated={({ gl }) => {
          gl.localClippingEnabled = true;
        }}
        camera={{ position: [SPAWN.x, EYE_HEIGHT, SPAWN.z], fov: 70, near: 0.1, far: 140 }}
      >
        <color attach="background" args={["#07070a"]} />
        <fog attach="fog" args={["#07070a", 10, 30]} />
        {/* Rooms swap inside the Scene (keyed by room id there); hallways persist
            across the hand-over so the walk is seamless (§2.7). */}
        <Scene
          room={room}
          rooms={rooms}
          hallways={hallways}
          passage={passage}
          stops={stops}
          floorTitles={floorTitles}
        />
        <ActiveControls />
      </Canvas>
      <Hud room={room} rooms={rooms} hallways={hallways} floorTitle={floorTitle} />
      <Overlays room={room} hallways={hallways} houseMusic={museum.houseMusic} passage={passage} />
      <Transition />
    </div>
  );
}
