import type {
  ArtWall,
  Artwork,
  CultureId,
  Exhibit,
  ExhibitCategoryId,
  Exit,
  Floor,
  Hallway,
  Museum,
  Passage,
  Room,
  RoomTheme,
} from "./types";
import type { FloorConfig } from "../config/layout";
import { FLOORS } from "../config/layout";
import { HALLWAY_EXHIBITS } from "../config/hallways";
import { PASSAGE_HALLWAYS } from "../config/passage";
import { EXHIBIT_CATEGORIES, EXHIBIT_CATEGORY_IDS, arrangeExhibits } from "../data/exhibits";
import { ENTRANCE_ID, cultureTitle } from "./labels";
import { ENTRANCE_THEME } from "../data/themes";
import { ENTRANCE_LEVEL } from "../geometry/lift";

/** Art content for one themed room. `wallIndex` is assigned by deriveMuseum. */
export interface RoomContent {
  artWalls: Omit<ArtWall, "wallIndex">[]; // 3 walls; placed on {0,2,4}
  centerpiece?: Artwork; // large center sculpture
}

/**
 * Pluggable content source. Phase 0 ships a hard-coded placeholder
 * implementation (data/placeholder.ts); the Phase 4 sourcing layer (§8) will
 * implement this same interface against the museum / literature APIs.
 */
export interface ContentProvider {
  themeFor(culture: CultureId): RoomTheme;
  atriumTheme(floor: FloorConfig): RoomTheme;
  /** The entrance hall's theme (§3.3). Optional: absent → ENTRANCE_THEME. */
  entranceTheme?(): RoomTheme;
  contentFor(floor: FloorConfig, culture: CultureId): RoomContent;
  /** One hallway's 8 exhibits in slot order (§9.1). Optional: providers that
   *  don't supply exhibits get placeholders. */
  exhibitsFor?(floor: FloorConfig, hallwayId: string, category: ExhibitCategoryId): Exhibit[];
  /** The boiler room's occult objects (§2.8). Optional: none → placeholders. */
  passageExhibits?(): Artwork[];
}

// Wall-index conventions (§3.1): art on even walls, exits on odd walls.
const ART_WALLS = [0, 2, 4] as const;
const EXIT_WALLS = { atrium: 1, next: 3, prev: 5 } as const;

const atriumId = (floor: FloorConfig) => `${floor.id}:atrium`;
const themedId = (floor: FloorConfig, culture: CultureId) => `${floor.id}:${culture}`;
const spokeId = (floor: FloorConfig, culture: CultureId) => `${floor.id}:hall:atrium~${culture}`;
const rimId = (floor: FloorConfig, a: CultureId, b: CultureId) => `${floor.id}:hall:${a}~${b}`;

/** The category hung in a floor's i-th spoke / rim hallway (config/hallways.ts),
 *  falling back to cycling the category list for unconfigured floors. */
function hallwayCategory(floor: FloorConfig, kind: "spokes" | "rim", i: number): ExhibitCategoryId {
  const authored = HALLWAY_EXHIBITS[floor.id]?.[kind][i];
  if (authored) return authored;
  const n = EXHIBIT_CATEGORY_IDS.length;
  return EXHIBIT_CATEGORY_IDS[(floor.level * 12 + (kind === "rim" ? 6 : 0) + i) % n];
}

/**
 * Build the full museum graph from the FLOORS config (§2.5).
 * The per-floor wheel graph (§2.2) and the lift's vertical edges (§2.6) are
 * DERIVED here — adjacency is never hand-authored. The lift stops at every
 * atrium and, below the ground floor, at the entrance hall (§3.3); each stop has
 * a "lift" exit to every other.
 */
export function deriveMuseum(
  floors: readonly FloorConfig[] = FLOORS,
  content: ContentProvider,
): Museum {
  const ordered = [...floors].sort((a, b) => a.level - b.level);

  const builtFloors: Floor[] = ordered.map((floor) => {
    const ring = floor.ring;
    const n = ring.length;

    // --- Themed rooms (the rim) ---
    const themedRooms: Room[] = ring.map((culture, i) => {
      const next = ring[(i + 1) % n];
      const prev = ring[(i - 1 + n) % n];
      const { artWalls: rawWalls, centerpiece } = content.contentFor(floor, culture);

      // Place the 3 art walls on {0,2,4} regardless of source ordering.
      const artWalls: ArtWall[] = rawWalls
        .slice(0, ART_WALLS.length)
        .map((wall, k) => ({ ...wall, wallIndex: ART_WALLS[k] }));

      // 3 exits on alternating walls {1,3,5}: atrium, next-room, prev-room (§2.2),
      // each opening onto its hallway (§2.7).
      const exits: Exit[] = [
        {
          kind: "doorway",
          wallIndex: EXIT_WALLS.atrium,
          toRoomId: atriumId(floor),
          hallwayId: spokeId(floor, culture),
        },
        {
          kind: "doorway",
          wallIndex: EXIT_WALLS.next,
          toRoomId: themedId(floor, next),
          hallwayId: rimId(floor, culture, next),
        },
        {
          kind: "doorway",
          wallIndex: EXIT_WALLS.prev,
          toRoomId: themedId(floor, prev),
          hallwayId: rimId(floor, prev, culture),
        },
      ];

      return {
        id: themedId(floor, culture),
        kind: "themed",
        culture,
        title: cultureTitle(culture),
        artWalls,
        exits,
        centerpiece,
        theme: content.themeFor(culture),
        floorLevel: floor.level,
      };
    });

    // --- Atrium (the hub): all 6 walls are exits (§3.2) ---
    const atriumExits: Exit[] = ring.map((culture, i) => ({
      kind: "doorway",
      wallIndex: i,
      toRoomId: themedId(floor, culture),
      hallwayId: spokeId(floor, culture),
    }));

    const atrium: Room = {
      id: atriumId(floor),
      kind: "atrium",
      title: floor.title,
      artWalls: [],
      exits: atriumExits,
      theme: content.atriumTheme(floor),
      floorLevel: floor.level,
    };

    // --- Hallways (§2.7): one per doorway edge — 6 spokes + 6 rim ---
    const makeHallway = (
      id: string,
      ends: Hallway["ends"],
      category: ExhibitCategoryId,
    ): Hallway => ({
      id,
      floorLevel: floor.level,
      ends,
      category,
      title: EXHIBIT_CATEGORIES[category].title,
      subtitle: EXHIBIT_CATEGORIES[category].subtitle,
      exhibits: content.exhibitsFor?.(floor, id, category) ?? arrangeExhibits(id, category, [], []),
    });

    const hallways: Hallway[] = [
      ...ring.map((culture, i) =>
        makeHallway(
          spokeId(floor, culture),
          [
            { roomId: atriumId(floor), wallIndex: i },
            { roomId: themedId(floor, culture), wallIndex: EXIT_WALLS.atrium },
          ],
          hallwayCategory(floor, "spokes", i),
        ),
      ),
      ...ring.map((culture, i) => {
        const next = ring[(i + 1) % n];
        return makeHallway(
          rimId(floor, culture, next),
          [
            { roomId: themedId(floor, culture), wallIndex: EXIT_WALLS.next },
            { roomId: themedId(floor, next), wallIndex: EXIT_WALLS.prev },
          ],
          hallwayCategory(floor, "rim", i),
        );
      }),
    ];

    return {
      id: floor.id,
      level: floor.level,
      title: floor.title,
      ring: [...ring],
      rooms: [atrium, ...themedRooms],
      hallways,
    };
  });

  // The entrance hall opens onto the ground floor (level 0) by the lift (§3.3).
  const entrance: Room | undefined = builtFloors.some((f) => f.level === 0)
    ? {
        id: ENTRANCE_ID,
        kind: "entrance",
        title: "The Entrance Hall",
        artWalls: [],
        exits: [],
        theme: content.entranceTheme?.() ?? ENTRANCE_THEME,
        floorLevel: ENTRANCE_LEVEL,
      }
    : undefined;

  // The lift (§2.6): every stop reaches every other, bottom to top.
  const stops: Room[] = [
    ...(entrance ? [entrance] : []),
    ...builtFloors.map((f) => f.rooms.find((r) => r.kind === "atrium")!),
  ];
  for (const stop of stops) {
    for (const other of stops) {
      if (other !== stop) stop.exits.push({ kind: "lift", toRoomId: other.id });
    }
  }

  return { floors: builtFloors, entrance, passage: derivePassage(builtFloors, content) };
}

/** The lift's stops, bottom to top: the entrance hall, then each floor's atrium. */
export function liftStops(museum: Museum): Room[] {
  const atria = [...museum.floors]
    .sort((a, b) => a.level - b.level)
    .map((f) => f.rooms.find((r) => r.kind === "atrium")!);
  return museum.entrance ? [museum.entrance, ...atria] : atria;
}

/** The service passage (§2.8), if both of its configured hallways exist. */
function derivePassage(floors: Floor[], content: ContentProvider): Passage | undefined {
  const all = floors.flatMap((f) => f.hallways);
  const [a, b] = PASSAGE_HALLWAYS.map((c) => all.find((h) => h.category === c));
  if (!a || !b || a.floorLevel === b.floorLevel) return undefined;
  return {
    id: "passage:boiler-room",
    hallways: [a.id, b.id],
    exhibits: content.passageExhibits?.() ?? [],
  };
}

/** Flat id → Hallway lookup across the whole tower. */
export function hallwaysById(museum: Museum): Map<string, Hallway> {
  const map = new Map<string, Hallway>();
  for (const floor of museum.floors) {
    for (const h of floor.hallways) map.set(h.id, h);
  }
  return map;
}

/** The end of `hallway` that opens into `roomId` (0 or 1), or -1. */
export function hallwayEndIndex(hallway: Hallway, roomId: string): 0 | 1 | -1 {
  if (hallway.ends[0].roomId === roomId) return 0;
  if (hallway.ends[1].roomId === roomId) return 1;
  return -1;
}

/** Flat id → Room lookup across the whole tower (navigation convenience). */
export function roomsById(museum: Museum): Map<string, Room> {
  const map = new Map<string, Room>();
  if (museum.entrance) map.set(museum.entrance.id, museum.entrance);
  for (const floor of museum.floors) {
    for (const room of floor.rooms) map.set(room.id, room);
  }
  return map;
}
