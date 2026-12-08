import { create } from "zustand";
import type { Artwork, BookRef } from "../model/types";
import type { InteractKind } from "../interaction/types";
import type { NowPlaying } from "../audio/AudioEngine";
import { ENTRANCE_ID } from "../model/labels";

/** Which 2D overlay is open over the canvas (§7). Movement locks while open. */
export type OverlayKind = "none" | "art" | "reader" | "credits";

export interface Hovered {
  id: string;
  label: string;
  kind: InteractKind;
}

/**
 * How the camera got into the current room — the CameraRig uses it to place the
 * camera when the room changes:
 *  - spawn / fade: stand just inside the doorway we came from (§2.4)
 *  - hallway: re-express the pose in the new room's frame (§2.7), seamlessly
 *  - lift: re-base after a ride by shifting down/up by the distance ridden (§2.6)
 *  - settled: already applied (so a remount never applies it twice)
 */
export type Arrival =
  | { kind: "spawn" }
  | { kind: "fade" }
  | { kind: "hallway"; fromWall: number; toWall: number }
  | { kind: "lift"; dy: number }
  | {
      kind: "passage";
      fromWall: number;
      toWall: number;
      /** true: crossed the boiler room's middle to the far end (§2.8); false:
       *  the lever moved this end's door — same side, another hallway. */
      flip: boolean;
    }
  | { kind: "settled" };

/** How long the lever needs before it can be pulled again (ms). */
export const LEVER_COOLDOWN_MS = 4000;

/** Walking the service passage (§2.8): how far in (0 at this side's door → 1
 *  at the middle of the boiler room) and whether we're in the boiler room. */
export interface PassagePosition {
  t: number;
  room: boolean;
}

/** The hallway the visitor is walking in, and how far along it (0 at the current
 *  room's door → 1 at the far room's door). Drives the HUD + the audio blend. */
export interface HallwayPosition {
  id: string;
  otherRoomId: string;
  t: number;
}

/** A ride on the lift (§2.6): from one stop to another, by level. */
export interface Ride {
  toRoomId: string;
  from: number;
  to: number;
}

interface MuseumState {
  // --- Navigation (§2.2 / §2.4 / §2.7) ---
  /** Active room id — drives which scene renders. */
  currentRoomId: string;
  /** Room we arrived from, so the camera enters at the right doorway. */
  entryFromRoomId: string | null;
  arrival: Arrival;
  /** Target during a fade (R → atrium), applied at the fade midpoint. */
  pendingTravel: string | null;
  isTraveling: boolean;
  hallway: HallwayPosition | null;
  passage: PassagePosition | null;
  /** Where the lever has moved the passage's doors (hallway ids, side 0 then
   *  side 1); null until it's first pulled — then the configured pair holds. */
  passageRoute: [string, string] | null;
  /** Times the lever has been pulled, and when last (performance.now() ms). */
  leverPulls: number;
  lastLever: number;
  /** A line shown briefly mid-screen ("Something moved."). */
  notice: { text: string; at: number } | null;
  ride: Ride | null;
  /** Standing on the lift's platform (§2.6) — the HUD says how to ride. */
  onLift: boolean;

  // --- Overlays (§7) ---
  overlay: OverlayKind;
  activeArtwork: Artwork | null;
  activeBook: BookRef | null;

  audioEnabled: boolean;
  /** Ambient audio mute toggle (§6.6). */
  muted: boolean;
  /** The recorded track currently audible, if any (§6.6) — shown in the HUD. */
  nowPlaying: NowPlaying | null;
  isLocked: boolean;
  hovered: Hovered | null;
  readingPositions: Record<string, number>;

  /** Begin a faded jump to another room (R → atrium; ignored mid-move). */
  requestTravel: (toRoomId: string) => void;
  /** Swap the active room (called while the screen is faded to black). */
  commitTravel: () => void;
  /** End the fade. */
  endTravel: () => void;
  /** Walked past a hallway's midpoint: hand over to the far room (§2.7). */
  traverseHallway: (toRoomId: string, fromWall: number, toWall: number) => void;
  setHallway: (h: HallwayPosition | null) => void;
  /** Crossed the middle of the boiler room: hand over to the far floor (§2.8). */
  traversePassage: (toRoomId: string, fromWall: number, toWall: number) => void;
  setPassage: (p: PassagePosition | null) => void;
  /** The lever by the boiler was pulled (§2.8): shake, say so, and let App pick
   *  where the doors go. Ignored while it's still swinging back. */
  pullLever: () => void;
  /** Hang the passage off other hallways; `rebase` re-expresses the visitor
   *  (standing inside it) in the frame of their side's new room. */
  movePassage: (
    route: [string, string],
    rebase: { toRoomId: string; fromWall: number; toWall: number } | null,
  ) => void;
  /** Ride the lift to another stop (§2.6); the visitor must be on it. */
  startRide: (toRoomId: string, from: number, to: number) => void;
  /** The platform reached the stop: re-base into it (`dy` = metres ridden). */
  finishRide: (dy: number) => void;
  setOnLift: (v: boolean) => void;
  /** Show a line briefly mid-screen. */
  say: (text: string) => void;

  openArt: (artwork: Artwork) => void;
  openReader: (book: BookRef) => void;
  openCredits: () => void;
  closeOverlay: () => void;
  enableAudio: () => void;
  toggleMute: () => void;
  setNowPlaying: (np: NowPlaying | null) => void;
  setLocked: (v: boolean) => void;
  setHovered: (h: Hovered | null) => void;
  setReadingPosition: (bookId: string, scrollTop: number) => void;
}

const busy = (s: MuseumState) => s.isTraveling || s.ride !== null;

// Stateless across sessions (§5, Q8): in-memory only, resets on refresh.
export const useMuseumStore = create<MuseumState>((set) => ({
  // A visit starts at the doors of the entrance hall (§3.3).
  currentRoomId: ENTRANCE_ID,
  entryFromRoomId: null,
  arrival: { kind: "spawn" },
  pendingTravel: null,
  isTraveling: false,
  hallway: null,
  passage: null,
  passageRoute: null,
  leverPulls: 0,
  lastLever: -Infinity,
  notice: null,
  ride: null,
  onLift: false,

  overlay: "none",
  activeArtwork: null,
  activeBook: null,
  audioEnabled: false,
  muted: false,
  nowPlaying: null,
  isLocked: false,
  hovered: null,
  readingPositions: {},

  requestTravel: (toRoomId) =>
    set((s) =>
      busy(s) || toRoomId === s.currentRoomId ? {} : { pendingTravel: toRoomId, isTraveling: true },
    ),
  commitTravel: () =>
    set((s) => ({
      currentRoomId: s.pendingTravel ?? s.currentRoomId,
      entryFromRoomId: s.currentRoomId,
      arrival: { kind: "fade" },
      hallway: null,
      passage: null,
    })),
  endTravel: () => set({ isTraveling: false, pendingTravel: null }),

  traverseHallway: (toRoomId, fromWall, toWall) =>
    set((s) =>
      busy(s) || toRoomId === s.currentRoomId
        ? {}
        : {
            currentRoomId: toRoomId,
            entryFromRoomId: s.currentRoomId,
            arrival: { kind: "hallway", fromWall, toWall },
            // Same spot, seen from the other end — keeps the audio blend continuous.
            hallway: s.hallway
              ? {
                  id: s.hallway.id,
                  otherRoomId: s.currentRoomId,
                  t: Math.round((1 - s.hallway.t) * 100) / 100,
                }
              : null,
          },
    ),
  setHallway: (hallway) => set({ hallway }),
  traversePassage: (toRoomId, fromWall, toWall) =>
    set((s) =>
      busy(s) || toRoomId === s.currentRoomId
        ? {}
        : {
            currentRoomId: toRoomId,
            entryFromRoomId: s.currentRoomId,
            arrival: { kind: "passage", fromWall, toWall, flip: true },
            hallway: null,
            // The same spot from the other side: still at the middle of the room.
            passage: s.passage ? { ...s.passage, t: 1 } : null,
          },
    ),
  setPassage: (passage) => set({ passage }),
  pullLever: () =>
    set((s) => {
      const now = performance.now();
      if (busy(s) || now - s.lastLever < LEVER_COOLDOWN_MS) return {};
      return {
        leverPulls: s.leverPulls + 1,
        lastLever: now,
        notice: { text: "Something moved.", at: now },
      };
    }),
  movePassage: (route, rebase) =>
    set((s) =>
      !rebase || rebase.toRoomId === s.currentRoomId
        ? { passageRoute: route }
        : {
            passageRoute: route,
            currentRoomId: rebase.toRoomId,
            entryFromRoomId: s.currentRoomId,
            arrival: {
              kind: "passage",
              fromWall: rebase.fromWall,
              toWall: rebase.toWall,
              flip: false,
            },
            hallway: null,
          },
    ),

  startRide: (toRoomId, from, to) =>
    set((s) =>
      busy(s) || from === to ? {} : { ride: { toRoomId, from, to }, hovered: null },
    ),
  finishRide: (dy) =>
    set((s) =>
      s.ride
        ? {
            currentRoomId: s.ride.toRoomId,
            entryFromRoomId: s.currentRoomId,
            arrival: { kind: "lift", dy },
            ride: null,
          }
        : {},
    ),
  setOnLift: (onLift) => set({ onLift }),
  say: (text) => set({ notice: { text, at: performance.now() } }),

  openArt: (artwork) => set({ overlay: "art", activeArtwork: artwork }),
  openReader: (book) => set({ overlay: "reader", activeBook: book }),
  openCredits: () => set({ overlay: "credits" }),
  closeOverlay: () => set({ overlay: "none" }),
  enableAudio: () => set({ audioEnabled: true }),
  toggleMute: () => set((s) => ({ muted: !s.muted })),
  setNowPlaying: (nowPlaying) => set({ nowPlaying }),
  setLocked: (v) => set({ isLocked: v }),
  setHovered: (h) => set({ hovered: h }),
  setReadingPosition: (bookId, scrollTop) =>
    set((s) => ({ readingPositions: { ...s.readingPositions, [bookId]: scrollTop } })),
}));
