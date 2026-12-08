# The Library of Babel — Virtual Museum

### Design Document (living — update as decisions are made)

**Status:** Draft v0.22
**Last updated:** 2026-12-08
**Owner:** (you)
**Build agent:** Claude Code

---

## 0. How to use this document

This is the canonical spec. Claude Code should read it before each work session and **update it in place** whenever a decision is made, an assumption is confirmed/overturned, or scope changes. Anything still undecided lives in §11 (Open Decisions). Every resolved decision should move out of §11 and into the relevant section, with a one-line note in §13 (Changelog).

---

## 1. Vision

A web-based, explorable virtual museum inspired by Borges's _The Library of Babel_. The visitor wanders a small, deliberately disorienting hexagonal complex. Each of six themed rooms is a "wing" devoted to one historical culture; it displays public-domain/open-license **art and artifacts** on its walls and a **bookshelf** of public-domain/open **literature and non-fiction** the visitor can actually open and read. A central atrium connects all six.

The experience goals, in priority order:

1. **Wonder** — the space should feel like a place worth being in, not a database with a 3D skin.
2. **Discovery** — a semi-random, browseable cross-section of the world's writing and art, anchored to a culture but not strictly limited to it.
3. **Disorientation as feature** — the geometry is intentionally not mappable (see §2). The visitor is meant to lose their bearings the way one does in Borges's Library.

Non-goals (for v1): scholarly accuracy of curation, multi-user presence, monetization.

---

## 2. Spatial topology (the important part)

### 2.1 The layout as described

- **7 hexagonal rooms total:** 1 central **atrium** + 6 themed rooms.
- **Atrium:** all 6 walls are exits — one leads to each themed room.
- **Themed room:** walls alternate between **art/literature walls** and **exit walls**. A hexagon has 6 walls, so each themed room has **3 art walls** and **3 exit walls**.
- Each themed room's 3 exits lead to: **the atrium**, and **two other rooms**.

### 2.2 What that graph actually is

The connectivity is a **wheel graph** \(W_6\): the atrium is the hub; the six themed rooms form a ring (rim) where each room is adjacent to its two ring-neighbors.

```
Adjacency (undirected):
  Atrium — Room1, Room2, Room3, Room4, Room5, Room6   (6 spokes)
  Room1 — Room2 — Room3 — Room4 — Room5 — Room6 — Room1 (6 rim edges, cyclic)

Per-room exits (3 each):  { atrium, prev-room, next-room }
Atrium exits (6):         { Room1 … Room6 }
Total doorways (edges):   12
```

This is a clean, well-defined graph. **It is not a clean planar drawing**, and that is the point.

### 2.3 Why it "can't be easily mapped or drawn"

A central hexagon ringed by six hexagons (a honeycomb rosette) _does_ connect the hub to all six and each rim hexagon to its two neighbors — geometrically fine on paper. **But** in that honeycomb, each rim room's three connecting walls (to the atrium + its two neighbors) are **three adjacent walls in a row**. The design instead requires each room's three exits to sit on **alternating (non-adjacent) walls**, with art walls between them.

You cannot satisfy "every room's exits are on alternating walls" _and_ keep a single consistent planar layout. The alternation forces the space into a **non-Euclidean / portal topology** — exactly the unmappable, vertiginous quality Borges evokes. This is a feature.

### 2.4 Engineering consequence (do this)

**Do not place all seven rooms in one global coordinate system.** Model the museum as a **graph of independent room-scenes connected by portals/hallways**:

- Each room is its own self-contained scene with its own local origin.
- Each exit is a **portal** that transitions the camera into the connected room's scene (load/fade, or render-through-doorway for the more ambitious "impossible space" effect — see §11).
- The adjacency graph (§2.2) is the single source of truth for navigation.

This sidesteps the impossibility entirely: no two rooms ever need to coexist in one coordinate space, so contradictory geometry costs nothing.

**Decided (Q2):** transitions are **walkable hallways**, _not_ render-through-portals. We keep the _topological_ impossibility (you can't draw the whole thing) but avoid _perceptual_ disorientation (no jarring non-Euclidean visuals, no spinning the camera). Lost-but-playful, not nauseating.

**Updated (v0.16, Q16):** the hallways are now **real, 25 m, exhibit-lined corridors with no fade at all** — the visitor walks the whole way and the destination room is swapped in **out of sight**, at the middle of a bend where neither end is visible. See §2.7. (The fade survives only for the **R → atrium** jump.)

### 2.5 Floors & ring order (config)

**Decided (Q3):** ring order is **arbitrary for now**, and the museum is a **vertical tower of floors** (§2.6). Both live in **one editable config file**:

```ts
// src/config/layout.ts — single source of truth for floors, rooms, and ring order
export const FLOORS = [
  {
    id: "floor-1",
    level: 0, // 0 = ground; higher = up the tower
    title: "Ground Floor",
    ring: [
      // ordered themed rooms around this floor's ring
      "egypt",
      "mesoamerica",
      "greece",
      "china",
      "renaissance_italy",
      "tudor_england",
    ],
  },
  // To add capacity: append another floor here (its own atrium + 6-room ring).
  // To reorder a floor's ring: reorder its `ring` array.
];
```

The per-floor wheel graph **and** the vertical connections between floors (§2.6) are **derived** from `FLOORS` at load time. Don't hand-author adjacency.

### 2.6 The tower — vertical extensibility (DECIDED)

**Decided:** capacity grows **vertically, not horizontally.** The museum is a **tower of floors**, each floor an identical structure — one hexagonal atrium + a 6-room ring (\(W_6\)). Floors are stacked and connected through the **center of each atrium** — by a spiral staircase until v0.21, and since v0.22 by a **lift**: a round platform that rides one shaft through every atrium (below).

This is the cleaner answer to the many-door problem from v0.2, and it is strongly on-theme: Borges's Library is an indefinite vertical series of hexagonal galleries joined by spiral staircases winding up and down. The tower _is_ the Babel metaphor.

Consequences:

- **Every atrium stays hexagonal forever** — exactly 6 room-exits. No parametric N-gon needed. The atrium's center is no longer a sculpture but the way up and down — the **lift** (v0.22; the stair tower before it).
- **Adding capacity = appending a floor** to `FLOORS` (§2.5): a new atrium, a new 6-room ring, its own themes/art. Literature is global (§8.5), so new floors need art + themes only.
- **Vertical adjacency:** the lift joins every atrium to every other (and, below the ground floor, to the entrance hall, §3.3) — each stop has a `lift` exit to each of the others. **Decided (Q15): the tower is finite** — the shaft visibly ends at both ends: in a shallow pit under the entrance hall's rotunda, and in a glazed lantern over the top floor's atrium. Floors are **fully authored**, not procedural (simplifies the content pipeline — no generated upper floors to source). The "endless tower" idea is parked as a possible future mode, not v1.
- **Floors can be themed sets:** floor 1 = the six cultures here; later floors can be other groupings (e.g., a floor of modern movements, a floor of mythologies). That's a content decision per floor, not an engine change.

**The lift (v0.22).** The enclosed spiral stair tower of v0.16–v0.21 (a walked climb up one continuous helix) gave way to a **lift**: a round platform at the center of every atrium, riding **one vertical shaft through the whole building** — the entrance hall's rotunda, then each floor's atrium. The stops are stacked for real (8 m floor to floor; the entrance hall 14 m below the ground floor), so a ride is a real trip through real geometry, never a fade:

- **The platform** (r 2.3 m) sits flush in a well in the floor: inlaid marble with a compass star in a brass rim, a waist-high brass railing open at two sides, and a small **console** on a pedestal — a sloping brass plate with one lit button per stop, top floor first, the one for where you are glowing. Hovering a row names it (*Ride to the Upper Gallery ↑*, *Ground Floor — you are here*); clicking it rides there — from the platform only (*"Step onto the platform first."*). A HUD hint shows while you stand on it.
- **A ride**: the railing's curved **gates slide shut** and the bronze **hatches** in the ceilings it passes **part**; the platform rises (or sinks) through the shaft, eased from rest to rest (~5 s a floor, under 4.5 m/s at its fastest), and **every stop it passes is drawn**, stacked at its height — you see the atrium you leave drop away and the next one come down to meet you. Height is scripted; **look stays free**, and you keep your spot on the platform. On arrival the gates open and the store **re-bases** by the distance ridden in the same commit that swaps the scene — invisible. A soft electric hum while it moves and a two-note chime on arrival (`AudioEngine.liftStart` / `liftArrive`).
- **Light** is shared out between the stops by how near the platform is to each (`rideState.weights`, summing to 1), so it never dips mid-ride and the stop arrived at is lit exactly as it always is when the re-base happens; the fog blends the same way.
- **It is always where you are.** The lift has no position of its own between rides: it's drawn in whichever stop you're in. However you reach a floor — by the lift, by **R**, or by the service passage, whose lever can carry you to a different floor (§2.8) — the platform is waiting when you walk into that floor's atrium.
- Each stop's shaft parts: a gilded rim round the well; overhead a bronze rosette **hatch** and a short shaft through the slab to the next floor's well — or, over the top floor, a **glass lantern** pouring daylight down onto the platform; and under the entrance hall a shallow pit.
- Geometry + timing: `geometry/lift.ts`; platform, railing, gates and console: `scene/lift/Lift.tsx`; wells, hatches, shaft and skylight: `scene/lift/LiftShaft.tsx`; the ride: `scene/lift/LiftRide.tsx` + `navigation/rideState.ts`.

### 2.7 Hallways — walkable corridors with a seamless hand-over (DECIDED, Q16)

Every doorway (12 per floor, **36 in the tower**) opens onto its own **hallway** — a long, lamp-lit corridor of natural-history exhibits (§9.1) — instead of a short dark stub and a fade.

**Shape.** A **Z**: a 9 m leg straight out from the door, a 7 m jog to the right, and a 9 m leg to the far door — **25 m** along the centerline (~8 s at walking pace), 3.6 m wide and 3.6 m high. The Z is **point-symmetric about its midpoint**, so it looks the same from either end and turns the same way (right, then left) whichever way you walk it.

**Why it can't be seen to "swap."** Rooms still never share a coordinate space (§2.4). A hallway belongs to **both** rooms' frames: in room A's frame it's anchored at A's doorway, in B's at B's. While you're in it, only one room is drawn. The trick is _where_ we switch frames: at the **middle of the jog**, where geometry guarantees neither doorway is visible (a unit test casts sight-lines from the whole hand-over zone to both doors and checks every one hits a wall). Crossing the midpoint (+0.45 m hysteresis so it can't flicker) re-expresses the visitor's pose in the far room's frame — world → door-local A → point-reflect → door-local B → world — in the **same render commit** that swaps the scene. Nothing on screen changes.

Supporting details:

- **Lighting.** Hallway surfaces are **unlit** (painted gradients, glow pools under lamps and around picture lights), so room lights never touch them and the corridor looks identical in either room's frame. Fog is global, so it matches too.
- **Signage is real geometry.** Door signs and hallway plaques are canvas-texture planes (not DOM overlays), so walls hide them.
- **Picking.** The center-screen raycast now stops at the first solid surface, so nothing can be clicked through a wall.
- **Walking.** Movement is clamped to a per-room walkable area: the room floor (a ring around the atrium's tower), each door passage, the three hallway legs (capsules), minus the display cases (`navigation/walkable.ts`). Hallways never overlap one another in a room's frame (tested), because every one turns the same way within its own sector.
- **Audio.** Walking a hallway **blends the two rooms' beds** by how far along you are (equal-power), so the music hands over with your steps (§6.6).
- **HUD.** In a hallway it names the exhibit ("Beetles · Coleoptera · between Ancient Egypt and The Atrium").
- **Doorways** are walked through now; hovering one still names where it leads, but clicking no longer teleports.

Code: geometry + transforms `geometry/hallway.ts` (tested); rendering `scene/hallway/HallwayView.tsx`; hand-over in `scene/NavTriggers.tsx` + `scene/CameraRig.tsx`; which category hangs where in **`config/hallways.ts`** (editable, like `layout.ts`).

### 2.8 The service passage and the boiler room (DECIDED, v0.20)

A bit of weirdness under the Library. In the Ground Floor's **Teeth & Bones** hallway (Tudor England ↔ Egypt — John Dee and Hermes Trismegistus), a rusted steel door stencilled **STAFF ONLY · BOILER ROOM · NO ADMITTANCE** swings open as you approach. Behind it iron stairs go **down** a storey into a long brick corridor — **53 m, and along 46 m of it the corridor twists through a full turn** — then a last stretch down to a **boiler room**; past it the same corridor and stairs lead **up** a storey — into the Lantern Gallery's **Spiders & Scorpions** hallway (Ancient India ↔ Viking Scandinavia), two floors above where you started. One storey down and one up, yet you arrive two floors higher. Which hallways at first is configured by exhibit category in `config/passage.ts`; after that, **the lever by the boiler** decides (below).

- **How it works — the hallway trick, reused (§2.7).** The passage is **point-symmetric** about the middle of the boiler room: authored once from side A, side B is its point reflection (`flipPassage`). It hangs off each hallway at the same spot (`PASSAGE_MOUNT`, the left wall of the leg nearest that hallway's `ends[0]` room) and is walked in that room's frame. Crossing the middle of the boiler room (with hysteresis) hands the visitor over to the other side's room — on another floor — in the same commit that swaps the scene (`traversePassage` → `CameraRig`, `passageSwapPose`). Two bends on each side keep both doors out of sight from anywhere near the swap line — **proved by a sight-line test** — and everything visible there is drawn identically in both frames.
- **Going down.** The floor height under the visitor is now part of the walkable area (`WalkArea.floorY`), so the camera follows the stair (the only place the floor isn't level). The boiler room's floor sits 5 m below the hallways and its ceiling stays below them too, so nothing pokes up into the rooms; a test checks that the part of the stair above ground clears the room and its other hallways. The walkable area gained rotated boxes (the boiler room) and blocks for the boiler, the bench, the cabinet and the lectern.
- **The way down is long (v0.21).** Stair → a short foot → the **long corridor** (53 m, square in section, 3 m × 3 m) → a 12 m **approach** → the boiler room: about 86 m from each door to the room's middle (it was 37). Bulbs are few and far between; the corridor papers (the tarot cards and the _Malleus_) hang only on the approach, the last few metres before the room's door; the boiler's sound gathers slowly all the way down.
- **The twist (v0.21).** Along the middle 46 m of the long corridor its section turns **one full revolution** about the corridor's axis (`TWIST`, `twistAt` — eased in and out so the corners meet the straight ends smoothly; one turn so everything beyond comes back upright). The twisted stretch is real geometry (`scene/passage/twistGeometry.ts`: its four faces, the pipes and the bulbs and their pools all follow the turn; UVs are the untwisted corridor's, so brick and concrete run straight on). Walking it, **gravity follows the floor**: `PassageWarp` turns the whole drawn world — one group around everything in the Scene — back by the corridor's turn where you stand, about its axis, so the floor underfoot is always level and the corridor ahead corkscrews away; walk on and the Library rolls around you. The camera itself never tilts, so walking, collision and every hand-over stay flat and exact (a test checks the floor under the visitor lands level). Both sides twist (the far side's is the point reflection, same handedness).
- **The lever (v0.21).** Beside the boiler stands a red iron lever in a cast housing, plated **DIVERTER — do not operate**. Pull it (click): an iron clank and a long groan through the floor (`AudioEngine.rumble`), the view shakes for a moment (`PassageWarp` jolts the world about the eye; not with reduced motion), **"Something moved."** fades up mid-screen — and **both doors move**: the passage now opens off two other room-to-room hallways, on different floors, neither of them one it used before (`model/passage.ts` `nextPassageRoute`; never a spoke hallway, whose `ends[0]` is an atrium with no rock beside its stair). The visitor, standing in the boiler room, is re-based into their side's new room in the same commit (`movePassage` → `CameraRig`, `passageRebasePose` — the same passage-local spot under the new hallway), so nothing in view changes; walk back the way you came and you climb out somewhere else. The route lives in the store (`passageRoute`) for the session — a reload puts the doors back. It can be pulled again once it has swung back up (4 s).
- **What's there.** Brick, concrete, pipes along the ceilings, caged bulbs (some flicker and cut out), the riveted **Babel Steam Boiler No. 7** on its brick firebox with a breathing orange glow, pressure gauges in the red, the lever, a coal heap, a chalk magic circle ringed by guttering candles, a workbench — and **14 occult objects** (from Wikimedia Commons, credited in Sources): John Dee's Seal of God and his obsidian mirror, the Devil of the Codex Gigas, a Voynich page, Pazuzu, an Aramaic incantation bowl, a Lamashtu amulet, a witch bottle, the Hand of Glory, the Malleus Maleficarum, Splendor Solis, and three Rider–Waite tarot cards (the Moon, Death, the Tower) tacked to the approach walls. Everything is unlit with painted-on light, like the hallways. The boiler room's contents are placed relative to its middle, so the room can move without re-authoring them. Its objects count toward the texture budget on every floor (§12), since the lever can bring the passage to any of them.
- **Atmosphere.** The fog thickens and warms as you descend (`scene/Atmosphere.tsx`). The music is gone by the foot of the stair, and the boiler gathers from a distant murmur to full at the room's door: a generated rumble that breathes, mains hum, hisses of steam and pipes knocking in the walls (`AudioEngine.buildBoiler`, mixed by `mixForPassage`). The HUD reads **Service Passage · Staff only · mind the steps** and, in the boiler room, **The Boiler Room · Somewhere beneath the Library** — no floor.
- **Not yet (backlog §10):** mild scares, whispers, things that move.

Code: `geometry/passage.ts` (tested), `model/passage.ts` (tested), `scene/passage/` (`PassageView`, `PassageWarp`, `PassageAtmosphere`, `twistGeometry`, textures), and the hooks in `navigation/walkable.ts`, `scene/NavTriggers.tsx`, `scene/CameraRig.tsx`, `scene/hallway/HallwayView.tsx` (which cuts the doorway into the hallway wall) and `App.tsx` (the current route, and what the lever does).

---

## 3. Room anatomy

### 3.1 Themed room (6 of these)

- **Shape:** regular hexagonal floor, flat ceiling, moderate height (~4–5 m feel).
- **Walls (6), alternating by index** — art walls at even indices `{0,2,4}`, exit walls at odd indices `{1,3,5}` (convention; pick one and keep it).
- **Art wall composition (bottom → top):**
  - A **bookshelf** at standing height holding several volumes (literature/non-fiction). Book spines are interactable; clicking opens the reader (§7.2). _(v0.17: an open shelf over a cupboard, spines titled.)_
  - On **top of the bookshelf:** a **smaller sculpture or artifact** — e.g., a bust, a vessel, a mask, a tool — as a billboarded sprite (§6.3). _(v0.17: shown on a mounted card in a small glass case, labelled.)_
  - On the **upper portion of the wall:** a **framed painting / 2D artwork**, clickable to open the art viewer (§7.1). _(v0.17: with a museum label beside it.)_
  - **Dressing (v0.17):** a floor and wall finish per culture, skirting, cornice and door frames (§10 "Spruce-up review"); an introductory wall-text panel beside each doorway, facing the hallway.
- **Exit wall:** an opening to a **hallway** that leads to the connected room (per §2.2) — a 25 m walkable corridor of natural-history exhibits (§2.7, §9.1).
- **Center:** a **large sculpture** (billboarded or low-poly 3D), with **benches** arranged facing outward toward the art walls.

### 3.2 Atrium

- Always a **hexagonal** shell (one floor = 6 rooms), with **all 6 walls as exits** (no art walls). No parametric N-gon needed — capacity grows vertically (§2.6).
- **Center holds the lift** to the other floors and the entrance hall (replaces the v0.2 "meta sculpture" idea, and since v0.22 the spiral stair tower; §2.6). Its floor and ceiling are pierced by the lift's shaft — a bronze hatch overhead, or on the top floor a glass lantern.
- Each exit is labeled/themed so the visitor can tell which culture lies beyond (signage, a color/material cue, or a "vestibule" preview). With the lift, the atrium is the main wayfinding anchor and the floor's identity marker — keep it legible.
- **Sunlit (v0.22).** The atria are taller than the galleries (7 m) and pale: cream plaster, white marble, gilt trim, a pair of pilasters either side of every door and an entablature round the room. Over every door a half-round **"thermal" window** (the classical baths' window, with two mullions) lets in daylight; one sun, shared by every atrium and the entrance hall, slants in through the windows on its side as soft **shafts of light** (`scene/sun.tsx`), and a directional light adds to the lanterns. Clear, pale air replaces the galleries' dim fog, blending back as you walk down a hallway (`scene/Atmosphere.tsx`).

### 3.3 Entrance hall (v0.22)

Where a visit starts. You stand inside the **street doors**, thrown open on bright daylight, at the end of a long **nave** of white marble — 24 m wide, 48 m long, 12 m high, under a **glass roof** of iron glazing bars between coffering beams. **Colonnades** of fluted columns carry an entablature down both sides, with tall round-headed windows between them; the sun comes in through the east side's and slants across the floor, and the columns and skeletons **cast real shadows** (the one shadow-casting light in the Library). A verde-antico runner leads down the aisle to a great arch, over which the frieze reads **THE LIBRARY OF BABEL**, and through it into a **domed rotunda** — a coffered saucer dome, round windows in its drum, the Library's name running round under the dome — whose oculus is the bottom of the lift's shaft. The lift waits in the middle of its floor; a sign says it goes up to the galleries. A welcome panel by the doors says what the Library is and how to begin.

- **The skeletons.** Either side of the aisle, on low marble plinths, stand two mounted dinosaur skeletons, built procedurally from bone shapes (vertebrae with their spines, ribs, chevrons, pelvis, limb bones, claws, and a skull and jaw cut through with their openings — `scene/entrance/skeleton.ts`, one merged mesh each, nothing to source or license): a **Diplodocus** (~21 m, its long neck raised, walking in toward the rotunda, its whip tail toward the doors) and a **Tyrannosaurus rex** (~12 m, mid-stride, turning toward the visitor), each held up by iron armature rods, with a label lectern at its plinth's corner. Hovering either names it.
- **Connected by the lift.** The entrance hall is level −1, the lift's lowest stop: it rises 14 m up through the rotunda and its oculus into the Ground Floor's atrium (and on, if you choose). It belongs to no floor — **R** does nothing here, and the texture budget holds nothing for it (it hangs no art).
- **Model:** `Museum.entrance` (a `Room` of kind `"entrance"`, id `entrance`, derived when there's a ground floor); the store starts the visit there. Layout: `geometry/entrance.ts`; the hall: `scene/entrance/EntranceHall.tsx`.

---

## 4. Data model

Keep content **data-driven** and separate from rendering. Suggested schema (JSON/TS):

```ts
type CultureId =
  | "egypt"
  | "mesoamerica"
  | "greece"
  | "china"
  | "renaissance_italy"
  | "tudor_england";

interface Museum {
  floors: Floor[]; // the tower
  houseMusic?: MusicTrack[]; // v0.19, §6.6
  passage?: Passage; // v0.20, §2.8 — two hallway ids it joins + the boiler room's objects
}

interface Floor {
  id: string; // "floor-1"
  level: number; // 0 = ground, +1 per floor up
  title?: string;
  ring: CultureId[]; // ordered themed rooms (6 for now)
  rooms: Room[]; // atrium + themed rooms, DERIVED from ring
  hallways: Hallway[]; // one per doorway edge (12), DERIVED (§2.7)
}

// Navigation graph is derived: per-floor wheel (§2.2) + the lift's vertical edges —
// every atrium (and the entrance hall, §3.3) <-> every other (v0.22).

// A walkable corridor between two rooms (§2.7) — exists in both rooms' frames.
interface Hallway {
  id: string; // "{floorId}:hall:{a}~{b}"
  floorLevel: number;
  ends: [HallwayEnd, HallwayEnd]; // ends[0] = canonical origin for exhibit placement
  category: ExhibitCategoryId; // one of 36, each used once (config/hallways.ts)
  title: string; // "Beetles"
  subtitle: string; // "Coleoptera"
  exhibits: Exhibit[]; // 8: 6 wall plates + 2 display cases (§9.1)
}
interface HallwayEnd {
  roomId: string;
  wallIndex: number;
}
interface Exhibit extends Artwork {
  display: "plate" | "case";
  category: ExhibitCategoryId;
}

interface Room {
  id: string; // "atrium-1" | "{floorId}:{CultureId}"
  kind: "atrium" | "themed";
  culture?: CultureId;
  title: string;
  artWalls: ArtWall[]; // 3 for themed, 0 for atrium
  exits: Exit[]; // 3 for themed; 6 (+ the lift's other stops) for atrium
  centerpiece?: Artwork; // large sculpture (themed rooms); atrium center = the lift
  theme: RoomTheme; // colors, lighting, ambient audio, materials (§6.6)
}

interface Exit {
  wallIndex?: number; // 0..5 for horizontal doorways
  kind: "doorway" | "lift";
  toRoomId: string; // target room (for the lift: another stop)
  hallwayId?: string; // doorways open onto a hallway (§2.7)
}

interface RoomTheme {
  palette: string[];
  keyLight: { color: string; intensity: number };
  ambientLight: { color: string; intensity: number };
  materials: Record<string, string>;
  music?: MusicTrack[]; // the room's own playlist (§6.6, §8.7); absent → house music
}

interface MusicTrack {
  // v0.19 — a recorded piece (downloaded soundtrack §8.7, or curated §8.6)
  id: string;
  url: string; // same-origin audio, streamed
  title: string;
  creator?: string;
  date?: string;
  volume: number; // 0–1
  source: SourceRef; // credited in Sources (§8.4)
}
// Museum also carries houseMusic?: MusicTrack[] — hallways, atria, the lift (§6.6),
// and entrance?: Room — the entrance hall, kind "entrance" (§3.3)

interface ArtWall {
  wallIndex: number; // 0..5
  painting: Artwork; // upper wall
  shelfItem: Artwork; // sculpture/artifact on top of shelf
  shelf: BookRef[]; // the books
}

interface Artwork {
  id: string;
  title: string;
  creator?: string;
  date?: string;
  culture?: CultureId;
  imageUrl: string; // hi-res for viewer
  thumbUrl: string; // wall texture
  source: SourceRef; // attribution + license (REQUIRED)
}

interface BookRef {
  id: string;
  title: string; // in the original script for §8.9 works
  author?: string;
  language: string; // BCP-47: en, grc, lzh, ja, ar, sa, egy, nah…
  direction?: "rtl"; // Arabic, Persian (v0.20)
  vertical?: boolean; // Chinese/Japanese: reader offers top-to-bottom (v0.20)
  lineBreaks?: boolean; // verse: keep line breaks (v0.20)
  gloss?: string; // one line of English for labels — never a translation (v0.20)
  readUrl?: string; // direct full-text URL (txt/html/epub)
  externalUrl?: string; // canonical page at source
  source: SourceRef; // attribution + license (REQUIRED)
}

interface SourceRef {
  provider: string; // "The Met" | "Project Gutenberg" | ...
  providerUrl: string;
  license: "CC0" | "PD" | "CC-BY" | "CC-BY-SA" | "other";
  attributionText?: string;
  rightsNote?: string;
}
```

**Rule:** every `Artwork` and `BookRef` (and so every `Exhibit`) carries a `SourceRef`. Nothing renders without one. See §8.4.

---

## 5. Tech stack (recommended)

**Decided (stack, v0.5):** the stack is **Vite + React 19 + TypeScript**, Three.js via **@react-three/fiber** + **@react-three/drei**, **Zustand** for state, and **ESLint (flat) + Prettier + Vitest** for quality. Scaffolded in Phase 0 (§10); the camera/controls stay behind a swappable interface for future WebXR (Q7).

- **Rendering:** [Three.js](https://threejs.org) (WebGL) — first-person navigable 3D. Mature, well-documented, good sprite/billboard support.
- **Framework:** React + Vite (or plain Vite). React for the 2D overlay UI (reader, art viewer, attribution); Three.js canvas underneath. `@react-three/fiber` + `@react-three/drei` is a strong option (drei provides `Billboard`, `Html`, loaders, controls).
- **Navigation/controls (decided, Q1):** **free first-person** — `PointerLockControls` (WASD + mouse-look). Click-to-move is dropped for v1.
- **Targets (decided, Q7):** **desktop browser only** for v1. WebXR is a desired future direction, so keep the camera/controls abstracted (a swappable controller interface) and avoid desktop-only assumptions baked into scene code, so a WebXR controller can be added later without a rewrite.
- **State:** lightweight (Zustand or React context). Current floor/room, camera, open overlay, fetched-content cache, audio state. **Stateless across sessions (decided, Q8):** no accounts, no persistence — reading position, randomized shelves, and progress live in memory only and reset on refresh. (On-theme: each visit reshuffles the Library. Revisit Q8 if visitors later want bookmarks/favorites.)
- **Content fetching:** a small TypeScript "sourcing" layer (§8) that talks to the open APIs, normalizes results into the §4 schema, and caches them.
- **Build/deploy:** static site (Vercel/Netlify/GitHub Pages). All heavy lifting is client-side or precomputed at build time.

> When building any UI, **consult the `frontend-design` skill** for styling/design-token guidance before writing components.
>
> _Note (v0.5): the `frontend-design` skill is **not available in the current build environment**. Until it is, UI uses a small local design-token set (CSS variables in `src/index.css`); revisit if the skill becomes available._

Desktop-only for v1; WebXR is a future option the architecture should not preclude (see §6 controls note).

---

## 6. Rendering approach

### 6.1 Rooms as isolated scenes

Per §2.4, each room is its own scene graph. Maintain one "active room" plus optionally pre-load neighbors for snappy transitions. Reuse a single hexagon-shell geometry parameterized by `RoomTheme`.

### 6.2 Walls

- Art wall = textured planes: painting plane (upper), bookshelf (model or textured plane with per-spine hit regions), shelf-item sprite.
- Exit wall = doorway opening + the hallway beyond it (§2.7). The next room is swapped in mid-hallway, out of sight; its images are already local (§8), so nothing visible ever waits on a load.

### 6.3 Sculptures as billboards

As specified, sculptures/artifacts are **billboarded sprites** (a textured quad that always faces the camera) rather than 3D meshes. This keeps the asset pipeline to 2D images only. Use `THREE.Sprite` or drei's `<Billboard>`. Add a subtle ground shadow/plinth so they don't look like floating cardboard. (3D models can be a later upgrade for centerpieces.) **v0.17:** the photos now sit on mounted cards inside glass cases (`props/Vitrine.tsx`) — the centrepiece's card still turns toward the visitor — so a museum photo's rectangular background reads as a mounted print, not a cut-out.

### 6.4 Lighting & mood

Per-culture `RoomTheme` controls ambient color, key light, and material palette so each wing feels distinct (warm sandstone for Egypt, cool marble for Greece, etc.). Keep it readable — visitors must be able to see the art and read spines. **v0.17:** themes also pick a floor and wall finish (`materials.floorStyle` / `wallStyle`, drawn by `scene/surfaces.ts`); atria are lit by three hanging lanterns around the stair tower rather than one central light. **v0.22:** the atria and the entrance hall are **daylit** — one sun, as a directional light (casting shadows in the entrance hall only), visible shafts through the windows facing it, pale air, and a much lighter palette (§3.2, §3.3); the galleries keep their own lighting.

### 6.5 Interaction

Raycast from camera/cursor. Hover → highlight + label. Click → open the relevant overlay (art viewer or reader; hallway exhibits open in the art viewer too). `Esc` closes overlays; movement is locked while an overlay is open. The ray **stops at the first solid surface** (v0.16), so nothing can be picked through a wall; decorative overlays (glass, glows) opt out of raycasting.

### 6.6 Audio — per-culture ambient soundscape (DECIDED, Q9)

**Since v0.19 the museum plays recorded music** (§8.7): a "utopian scholastic" **house music** — J. S. Bach played by Kimiko Ishizaka (CC0) — in the entrance hall, the atria, on the lift and in the hallways, and in each themed room a short playlist of music from (or about) its culture. The generated beds described below remain as the fallback when no soundtrack has been downloaded. How it plays:

- **Where each sound comes from** (`audio/mix.ts`): a room's own playlist (`RoomTheme.music` — the downloaded soundtrack, or the owner's curated track, §8.6), else the house music (`Museum.houseMusic`), else its generated bed.
- **The hallway walk** — leaving a room, its music fades into the house music by the bend of the hallway, and the bend hands over to the room ahead: _room → Bach → room_, equal-power throughout and symmetric in the walk, so the frame swap at the bend (§2.7) is inaudible. Two places that both play the house music (an atrium and a room without its own) stay on it unbroken; entries for the same voice combine by power so there's no bump. Without house music, the two rooms crossfade directly, as before. A jump (R → atrium) crossfades gently.
- **Streaming playlists** (`AudioEngine`): each playlist is one `<audio>` element feeding a `MediaElementAudioSourceNode` → per-track gain → mix gain, so a ten-minute piece never sits decoded in memory. Tracks play in order and loop; a track that fails to load is skipped. A playlist that fades out is **paused, not discarded** — walk back into a room and its music resumes where you left it (the six most recent are kept). Muting pauses the streams too.
- **Levels:** music sits at `TRACK_LEVEL` (0.55) × each track's own volume (soundtrack defaults 0.6; quieter for loud 78s and field recordings), through a gentle `DynamicsCompressor` since recordings from 1904 to 2026 vary a lot in level.
- **Now playing:** the HUD shows a quiet caption under the buttons — "♪ title · performer" — for the loudest audible track; every track is credited in Sources (§7.3).

The original (v0.10–v0.18) design, still the fallback:

- Web Audio API. **Crossfade** between soundscapes on room/floor transition. **Since v0.16** the engine plays a weighted _mix_ of beds: walking a hallway (§2.7) blends the two rooms it joins by how far along you are (equal-power), so the music hands over step by step; a jump (R → atrium) crossfades gently. Beds are built on demand and torn down once silent.
- Loop seamlessly; keep volume low and non-fatiguing (it's a backdrop, not a score).
- **Autoplay caveat:** browsers block audio until a user gesture — start the audio context on first click/keypress (e.g., the "enter the museum" action) and show a mute/volume control.
- Source the audio under the same open-license discipline as everything else (§8.4): CC0/CC-BY ambient/field-recording libraries (e.g., Freesound under CC filters, or commissioned/owned loops). Store a `SourceRef` per track.
- Optional later: positional audio (a fountain near the atrium, murmurs near shelves). Not v1.
- **Implemented (Phase 5):** beds are **generated procedurally** (a Web Audio drone-chord + slow filter LFO + airy noise), one per culture plus a neutral atrium bed — owned/CC0, so nothing to source or license. Each bed slowly drifts through its **own simple chord progression** (per-culture semitone offsets from the root in `AudioProfile.progression`, with a shared `DEFAULT_PROGRESSION` fallback) — one chord roughly every 12 s with gentle glides, transposing the whole drone so the room keeps its voicing/timbre while the harmony breathes instead of sitting on one chord. Levels are kept low via a global `BED_LEVEL` scalar so it stays a backdrop. Crossfade on travel, autoplay-gated on the enter gesture, mute via the 🔊 toggle / **M**. (The v0.10 seam for recorded audio, `RoomTheme.ambientAudioUrl`, became `RoomTheme.music` in v0.19.)

---

## 7. UI / UX overlays (2D, over the canvas)

### 7.1 Art viewer

Full-bleed hi-res image, zoom/pan, title/creator/date, and a **persistent attribution line** (provider + license, linked to source). Next/prev within the room optional.

### 7.2 Reader

**Decided (Q5):** the **full text is readable in-museum** — no link-out-only, no excerpt-only. Opens a book's complete text in a clean typographic reader (serif, comfortable measure, light/dark, paginated or scroll). Fetch the source's plain-text/HTML/EPUB, sanitize, and render. Track scroll/position in session state. Still show attribution + a "read at source" link. Large texts should stream/lazy-load by chapter so opening a long book isn't a wall of loading.

### 7.3 Attribution panel

A global "Credits / Sources" view listing every asset currently loaded with provider and license. Also a small always-visible attribution affordance on each open asset. **This is a compliance requirement, not a nicety** (§8.4).

### 7.4 Wayfinding

Deliberately minimal (the space is supposed to be confusing). The atrium's labeled exits are the anchor. Consider a single "return to atrium" affordance so visitors are never truly lost. **Avoid** a full map — it would defeat §2.3.

Implemented: **R** returns to the floor's atrium (a fade); hovering a doorway names where its hallway leads; in a hallway the HUD names the exhibit and the two rooms it joins; on the lift's platform a hint says to choose a floor on its console, and the console names every floor (v0.22). R does nothing in the entrance hall, which belongs to no floor.

---

## 8. Content sourcing

All sources below were checked and are live as of 2026-06-16; **Claude Code should re-verify endpoints, auth, and license terms at build time**, since these change. Prefer **CC0 / public-domain** assets; accept **CC-BY / CC-BY-SA** only if attribution is rendered (it is — §7.3).

### 8.1 Art & artifacts — confirmed

- **The Metropolitan Museum of Art — Collection API.** RESTful JSON, **no auth, no key**, CC0 on open-access works; 470k+ objects, hi-res images. Has strong holdings across **all six** cultures (Egyptian, Greek, Mesoamerican, Chinese, European/Renaissance). Filter by department + `isPublicDomain`. **Primary art source.**
  - Base: `https://collectionapi.metmuseum.org/public/collection/v1/`

### 8.2 Art & artifacts — strong candidates (verify terms at build)

- **Smithsonian Open Access** — ✅ **In use (v0.16)** for the hallway display cases (§9.1): CC0 specimen photographs, mostly from the National Museum of Natural History's education collection (`unit_code:NMNHEDUCATION`, ~6,200 imaged records spanning insects, shells, fossils, minerals, plants…) plus its botany unit (`NMNHBOTANY`, herbarium sheets). Needs a free **api.data.gov key** in `SMITHSONIAN_API_KEY` (env or git-ignored `.env.local`); the fetcher keeps only media whose `usage.access` is `CC0` (the API has no server-side filter for that). Images come from the IDS delivery service at a chosen size (`…/{id}/500`). Without a key, case photos fall back to Commons.
- **Art Institute of Chicago API** — open access, CC0 subset, clean JSON, IIIF images. Strong for Renaissance/European.
- **Cleveland Museum of Art Open Access API** — CC0 subset, good JSON.
- **Wikimedia Commons / Wikidata** (MediaWiki API) — vast public-domain image pool; the broadest coverage for niche cultures (e.g., Olmec/Maya/Aztec artifacts), but licenses are **per-file** — must parse each. ✅ In use for thin-culture art (v0.14) and the hallway **plates** (v0.16 — Haeckel, Merian, Besler, Atkins, Mohs and the Biodiversity Heritage Library's scanned plates). **Etiquette (v0.16):** Wikimedia now only renders thumbnails at **standard widths** (250, 330, 500, 960, 1280, 1920 — others return 400), rate-limits bursts of API calls and file downloads (429; originals more strictly than cached thumbnails), and appends `?utm_…` tracking parameters to returned URLs. The fetcher spaces API calls ≥1.1 s and downloads ≥1 s, backs off on 429, never downloads originals, and strips the tracking query before building thumbnail paths.
- **Openverse** — aggregator over Wikimedia, Smithsonian, Europeana, Flickr Commons, etc. (~800M openly licensed media) with normalized **license + attribution** fields. Good single entry point for the "fill in the gaps" cases; still verify per-item.
- **Getty Open Content**, **Rijksmuseum API** (Renaissance/European), **Europeana** — additional European/Renaissance depth.

> Mesoamerica is the thinnest for hi-res open art. The Met + Smithsonian + Wikimedia Commons together should cover Olmec/Maya/Aztec; budget extra curation time here.

### 8.3 Literature & non-fiction — confirmed / known

**Important (per §8.5 decision):** literature is a **single global pool**, _not_ bound to a room's culture. All shelves across all rooms draw randomly from this combined corpus. So these sources are aggregated into one pool and sampled; they are not assigned per-room. This is what makes adding rooms cheap — a new room needs art + a theme, but no literature curation.

- **Project Gutenberg via Gutendex** (`https://gutendex.com`) — JSON, **no auth, no known rate limit**, ~70k+ public-domain books; filter by `languages`, `topic`, `search`, `copyright=false`; returns download links (txt/html/epub). **Primary literature source and the backbone of the global pool.**
- **Chinese Text Project** (`https://ctext.org/api...`) — pre-modern Chinese texts with paired English translations; free API key; Python wrapper exists. Feeds the pool with non-Western primary works. (Original texts PD; verify rights on specific digital editions/translations.)
- **Perseus Digital Library** — Greek & Latin classics with translations; adds antiquity to the pool.
- **Wikisource** (MediaWiki API) — multilingual PD texts: plays, treaties, primary documents.
- **Standard Ebooks** — beautifully formatted PD ebooks (curated Gutenberg subset); great for the reader's typography; good candidate for "featured" volumes.
- **Internet Archive** — enormous; good for texts not elsewhere; mixed rights — filter carefully.
- **Sacred-Texts / other PD repositories** — supplementary primary sources.

> **Why global/random (your note):** some cultures have a far larger open text corpus than others, and you plan to add rooms. Decoupling text from culture means a sparse-corpus room is never starved, and the Borgesian "you never know what you'll find on the shelf" effect is preserved. Implementation: build one normalized pool, then sample N books per shelf (optionally seeded per-shelf so a given shelf is stable within a session but varies across visits/rooms).

### 8.4 Licensing & attribution rules (hard requirements)

- Store `license` + `provider` + `providerUrl` (+ `attributionText` where required) for **every** asset.
- **CC0 / PD:** attribution not legally required, but **always display source anyway** (good practice + builds trust).
- **CC-BY / CC-BY-SA:** attribution **required** and must be visible wherever the asset appears (viewer + credits). For CC-BY-SA, be aware of share-alike implications for any derivative.
- **Reject** assets whose license can't be determined.
- Add a project-wide **Sources & Licenses** page.
- **Use context (decided, Q10):** **purely educational / personal**, non-commercial. This means **CC-BY and CC-BY-SA are acceptable** (with visible attribution) alongside CC0/PD, widening the usable pool. Do **not** assume commercial rights; if scope ever changes to commercial, re-screen every source (§12).
- If the project will ever be **commercial**, re-screen every source's terms (some "open" sets restrict commercial use).

### 8.5 Literature is a global random pool (DECIDED)

**Decided (Q6): Model B — "Babel shelves."** Bookshelves draw a semi-random selection from the **entire global corpus** (§8.3), independent of the room's culture. Only the **art and artifacts** are culture-specific; the books are deliberately unpredictable, in the spirit of the source material. Rationale: cultures have very unequal open-text corpora, and new rooms are planned — decoupling keeps every room well-stocked and keeps the discovery/wonder goal intact.

Implementation notes:

- One normalized book pool, sampled per shelf.
- Optional per-shelf seed so a shelf is consistent within a session but differs across rooms/visits.
- ✅ **Done (v0.14):** a "featured/legible" subset — the top ~30% by Gutenberg download count — is weighted higher so every shelf gets a few recognizable titles, not all obscure (`content/provider.ts`).
- **Phase 6 (scaled in v0.15):** **10 books per shelf**, dealt out **uniquely** across every shelf so no text repeats within or across rooms (**54 shelves × 10 = 540 texts** across three floors), with **genre variety** — fiction, non-fiction, poetry, drama/plays, and essays — gathered via Gutendex `topic` buckets (`scripts/fetch-content.ts`) and dealt by `content/provider.ts`.

### 8.6 Curation — the owner's own images and music (DECIDED, v0.18)

A **local admin page** lets the owner hand-pick exhibits and music, on top of the downloaded content (§8, §9, §9.1). Books are not curated (§8.5).

**Decisions:**

- **Pinned to a spot.** Every room lists its exhibit spots — 3 paintings, 3 shelf artifacts and the centrepiece in a themed room; 6 plates and 2 display cases in a hallway (the atrium has none). A curated image replaces the random downloaded pick in that one spot, on every visit. Spots left empty keep using the download, as before.
- **Committed to git.** Curation lives in `public/curation/` — `curation.json` plus `images/` and `music/` — so it's versioned, backed up, and deploys with the site.
- **Credits required (§8.4).** Every image and track needs a title, a license (CC0, public domain, CC BY, CC BY-SA, or "own work / other" with a rights note) and a source. These feed the object's label and the Sources panel, so the "nothing renders without a SourceRef" rule holds.
- **Music replaces the room's playlist** (§6.6) — the downloaded soundtrack (§8.7), or the generated bed without one — looped at a set volume. Hallways blend into it as you walk in, curated or not. Atria can have music too (in place of the house music).

**How it works:**

- **The admin** — `npm run admin` opens `/admin.html` on the dev server. A sidebar lists every floor's rooms and hallways, with badges showing what's pinned. Each spot shows where it is in words ("Painting 1 — wall between the doors to … and …"), plus either the pinned image with its credit or the downloaded pool it picks from. Choose an image, fill in the credit, pin. You can also replace, edit details or remove. Rooms get a music card with a player and a volume slider. Images are resized **in the browser** before upload (≤1600 px for the viewer, ≤512 px for the wall, §12), so no image library is needed.
- **The save API** — `scripts/curation-admin.mjs`, a Vite plugin active only in the dev server, never in a build. It checks every request against the real list of rooms, hallways and spots, generates file names itself (content-hashed), accepts only image/audio types, validates credits, writes `curation.json` atomically, deletes superseded files, and pushes a `curation:update` event so an open museum tab reloads curation live.
- **The museum** — loads `public/curation/curation.json` (if present) and applies it after the content provider (`applyCuration` in `content/curation.ts`). Invalid entries, or paths outside the curation folder, are ignored and fall back to the download. A curated image that fails to load shows a plain card rather than breaking the scene. Curated music becomes the room's one-track playlist (`RoomTheme.music`, applied after the soundtrack, §8.7), streamed by `AudioEngine` in the same mix as everything else. The admin's music card lists what the room plays without it (its downloaded playlist with players, or the house music).
- **Shared rules** — `content/curation.ts` holds the ids, spots, validation and apply logic, and is used by the app, the admin page and the plugin alike (tested in `content/curation.test.ts`).

### 8.7 The soundtrack — openly licensed music (DECIDED, v0.19)

The generated drones (§6.6) gave way to **recorded music**: a "utopian scholastic" house voice for the Library itself, and culture-specific music in the rooms. Picks are authored in `data/soundtrack.ts` (Commons file + our own label + volume); `npm run fetch:music` (also the last step of `fetch:content`) looks each file up on **Wikimedia Commons**, **re-checks its license** (CC0 / PD / CC BY / CC BY-SA only, §8.4 — anything else is refused), downloads an MP3 (the original if it is one, else Commons' MP3 transcode — plays in every browser) into `public/content/music/` and writes `public/content/music.json` (both git-ignored, like the art). License, attribution and the source link come from Commons; title/performer/date are ours. Re-runs only fetch what's missing and prune files for removed picks. **65 tracks, about 3½ hours, ~250 MB** — streamed, so a visitor only downloads what they hear.

**House music — J. S. Bach, played by Kimiko Ishizaka (CC0).** The _Open Goldberg Variations_ and _Open Well-Tempered Clavier_ were crowd-funded and dedicated to the public domain: learned, luminous, contrapuntal music — a library's own voice. Aria · Prelude in C · Variation 13 · Prelude in E-flat minor · Prelude in F-sharp · Canon at the Seventh · Preludes in A-flat and A · Aria da capo (~27 min, looped).

**The rooms** (one-line rationale per room in `data/soundtrack.ts`, shown in the admin):

| Room                    | Music                                                                                                        | Licenses           |
| ----------------------- | ------------------------------------------------------------------------------------------------------------ | ------------------ |
| Egypt                   | Munira al-Mahdiyya (c. 1914) and Sheikh Sayed El-Safti (1907–25) — early Cairo recordings                    | PD                 |
| Mesoamerica             | _Field recording:_ oropendolas, a black-faced solitaire and howler monkeys (British Library)                 | CC BY 4.0          |
| Greece                  | Epitaph of Seikilos (the oldest complete composition); Satie's _Gymnopédies_ on guitar (Michael Laucke)      | CC BY-SA 2.5, PD   |
| China                   | Guqin — _Evening Song of the Drunken Fisherman_, _Three Refrains on the Yang Pass_ (Charlie Huang)           | CC BY-SA 3.0       |
| Renaissance Italy       | Palestrina (The Tudor Consort; Missa Papae Marcelli); Respighi's _Ancient Airs and Dances_ (US Marine Band)  | CC BY 3.0, CC0, PD |
| Tudor England           | Dowland _Flow, my tears_ (soprano & lute); Tallis _If ye love me_, _Lamentations_ (The Tudor Consort)        | CC BY 2.5 / 3.0    |
| Mesopotamia             | Syriac chant from the Nineveh plain (Hanna Petros, 1931); maqam _mawwal_ from Mosul (al-Musili, 1925)        | PD                 |
| Pacific Northwest       | _Field recording:_ forest rain, Pacific wren, Swainson's thrush, raven                                       | CC0, CC BY-SA      |
| Rome                    | Respighi, _Pines of Rome_ — the Janiculum nocturne and the catacomb (US Marine Band)                         | PD                 |
| Mali & Songhai          | Balafon — Néba Solo and Senufo players (2026); a 1931 recording from French Sudan                            | CC BY 4.0, PD      |
| Napoleonic France       | Beethoven, _Pathétique_ Adagio (Daniel Veesey); John Field, Nocturne No. 5 (Constantin Stephan)              | CC0, CC BY-SA 4.0  |
| Edo Japan               | Shakuhachi honkyoku _Shika no Tōne_ (Araki Kodō III); gagaku; nagauta                                        | PD                 |
| Plains Nations (Lakota) | _Field recording:_ western meadowlarks (Custer State Park, SD), Henslow's sparrow                            | CC BY-SA           |
| Ancient India           | Veena — raga Kiravani alapana; a Dikshitar kriti (L. Ramakrishnan)                                           | CC0                |
| Viking Age              | Kulning herding calls (Dalarna, 1954); langeleik tunes (1952) — Swedish Performing Arts Agency               | CC0                |
| Islamic Golden Age      | Oud samai (Chahadé Saadé); a gazel with Tanburi Cemil Bey; a Hicaz taksim; Persian santur with Saadi's verse | PD                 |
| Polynesia               | Hawaiian steel guitar, 1915–25 — Liliʻuokalani's _Aloha ʻOe_, Frank Ferera                                   | PD                 |
| 19th-century America    | _Shenandoah_ (USAF Academy Band); the Shakers' _Simple Gifts_ (fife & drum); Foster's _Hard Times_           | PD, CC BY 3.0      |

**Choices worth knowing:**

- **Field recordings instead of songs** for the Plains (Lakota) and Pacific Northwest rooms: their songs are ceremonial, or belong to the families and nations that hold them — not background music for a game — so these rooms play their landscapes. Mesoamerica too, for a different reason: its music is lost and nothing suitable is openly licensed. Swap in music by those communities' own artists, under licenses they chose, if any turns up (§10).
- **Historical recordings.** Many rooms use pre-1940 78s and cylinders (crackle and all). Their public-domain status is as Commons records it; a few date from **1925–1937** (Shika no Tōne, the Syriac hymns, the gagaku, the Persian and Ottoman 78s, the 1931 Mali recording), which are public domain in their home countries but may still be protected in the **US** until 2026–2033 under the Music Modernization Act. Fine for this educational/personal project (Q10); re-screen before any public US deployment (§12).
- **No MIDI renders.** Several Commons uploads turned out to be synthesized from scores (a Francesco da Milano fantasia, a Gottschalk waltz, Joplin piano rolls via MIDI) and were left out; everything here is a real performance or a real place.

### 8.8 The collection — hand-picked paintings and artifacts (DECIDED, v0.20)

The random per-room pool (§9) gave rooms whatever a search turned up. Now each room has a **hand-picked collection** (`data/collection.ts`): ~6 **paintings of its culture — by anyone**, for an art-museum hang (David Roberts's and Bridgman's Egypt, Catherwood's Maya ruins and the Codex Mendoza, David's _Death of Socrates_, Fan Kuan and Guo Xi, Botticelli and Raphael, Holbein, Bruegel's _Tower of Babel_, Emily Carr's Haida villages and John Webber's Nootka Sound, Panini's _Ancient Rome_, Mansa Musa on the Catalan Atlas, David's Napoleon, Hokusai and Hiroshige, Red Horse's Little Bighorn and Running Antelope's ledger drawings, Ravi Varma and Ajanta, Arbo's _Wild Hunt_, al-Wasiti's scholars in an Abbasid library, Webber's Poedua, Leutze and Cole and Church…) and ~8 famous **artifacts made by it** (the Rosetta Stone, Nefertiti, the Sun Stone, the Antikythera mechanism, the Terracotta Army, the Standard of Ur, a Chilkat robe, the Gemma Augustea, a Chi Wara headdress, Napoleon's bicorne, a Lakota pictographic dress, the Lion Capital, the Lewis chessmen, the Ardabil carpet, an ʻahu ʻula, the Last Spike…). Each visit hangs 3 paintings and shows 4 artifacts (3 on the shelves, 1 in the centre case), so a room keeps some variety; anything missing falls back to the random pool and then placeholders.

- **Sourcing.** Every pick is a **Wikimedia Commons** file — which also hosts the Met's CC0 images. The list came from a scripted Commons search per title, then a manual review that replaced ~45 wrong hits (a replica Olmec head in Addis Ababa, a Cuban black hawk for a Lakota ledger, a 1918 biplane for Lincoln's hat…) and dropped five with no clean image. `npm run fetch:collection` (also part of `fetch:content`) re-checks each license (CC0/PD/CC BY/CC BY-SA only, §8.4), downloads a 1280 px viewer image and a 960 px wall image into `public/content/collection/` and writes `collection.json` — **260 images, ~195 MB**. Labels are ours; attribution and the source link come from Commons.
- **The Met's search is gone.** In late 2026 the Met retired its collection **search** endpoint (it answers 410 Gone; object lookups and department listings still work). The random-pool fetcher (`fetch:content`) now lists a department's objects and keeps those whose culture/period/nationality (and, for paintings, dates) match each room (§12).
- **Multi-page images.** Commons names thumbnails of TIFF scans differently (`lossy-page1-1280px-….tif.jpg`); the shared thumbnail helper handles it now.

### 8.9 Original-language shelves (DECIDED, v0.20)

The **middle bookcase** in each room now holds **that culture's own literature, in its own language and script** (`data/originals.ts`); the other two stay random Babel shelves (§8.5). No translations: a short English **gloss** shows in the hover label and under the reader's title ("Ἰλιάς — the Iliad · Homer"), never in the text. A thin corpus is topped up with Babel books, and the global deal still places no book twice.

- **Sources** (`npm run fetch:originals`, also part of `fetch:content`; plain text in `public/content/originals/`): **Project Gutenberg** (classical Chinese, Latin, Italian, French, English, Nahuatl, Maya, Māori), the **Perseus Digital Library**'s Greek and Latin TEI (CC BY-SA), **Wikisource** (Sanskrit, Arabic, Persian, Icelandic, Japanese; CC BY-SA), **Aozora Bunko** (Japanese) and the **Thesaurus Linguae Aegyptiae** (CC BY-SA).
- **The shelves.** Greece: Homer, Hesiod, Aeschylus, Sophocles, Euripides, Plato, Herodotus. China: the Analects, the Dao De Jing, the Book of Songs, the I Ching, Sunzi, Sima Qian, the Tang 300, two great novels. Rome: Virgil, Ovid, Lucretius, Catullus, Horace, Caesar. Italy: Dante, Boccaccio on Dante, Ariosto, Machiavelli, Leonardo, Michelangelo. Tudor England: More's _Utopia_ in Robinson's 1551 English, Marlowe, Elizabethan Shakespeare, Spenser, Sidney, Bacon, Hakluyt. Napoleonic France: Staël, Constant, Senancour, de Maistre, Chateaubriand, Stendhal, Napoleon. Edo Japan: Bashō, Ueda Akinari, Motoori Norinaga, Sugita Genpaku. India: Kālidāsa, Aśvaghoṣa, the Pañcatantra, the Ṛgveda, the Gītā (Devanagari). Vikings: the Eddas and sagas. Islamic Golden Age: Ibn Ṭufayl, Kalīla wa-Dimna, the Nights, Ibn Khaldūn, Khayyam, Hafez, Rumi, Ferdowsi. 19th-century America: Melville, Whitman, Dickinson, Thoreau, Emerson, Douglass, Stowe, Hawthorne, Twain, Poe. Mesoamerica: Chimalpahin's annals in Nahuatl, the Kʼicheʼ _Rabinal Achí_, and Brinton's Nahuatl and Maya editions (original with his English alongside).
- **Egypt** has no openly licensed whole texts, but the TLA has released ~12,800 Old and Middle Egyptian **sentences in Unicode hieroglyphs with transliteration**; they're bound into four volumes — _mdw nṯr_ ("god's words") I–IV, Old Kingdom to New Kingdom.
- **Native authors (decided).** The Plains (Lakota) and Pacific Northwest shelves hold works written by members of those nations — Zitkála-Šá and Charles Eastman (Ohiyesa); Chief Joe Capilano's Squamish stories as E. Pauline Johnson wrote them — in English, the language they wrote in, rather than ethnographers' transcriptions of sacred or clan-owned stories. Polynesia likewise: the Māori _Hinemoa_ in Māori and King Kalākaua's own _Legends and Myths of Hawaii_.
- **Still empty:** **Mesopotamia** (no usable openly licensed Akkadian/Sumerian e-text — ORACC's CC0 JSON is the lead to follow) and **Mali & Songhai** (the Timbuktu chronicles and Ibn Battuta's Mali chapters aren't transcribed openly yet). Both keep Babel shelves (backlog §10).
- **The reader** tags each text with its language and direction (Arabic and Persian read right to left), keeps verse lines, uses fitting font stacks (Greek, CJK, Arabic/Persian, Devanagari, Egyptian hieroglyphs) and offers **vertical** text for Chinese and Japanese (columns right to left, the wheel scrolls sideways). Spines letter CJK titles upright, one character under the next.

---

## 9. The six rooms

**Note:** literature is a global random pool (§8.5), so the table below lists **art/artifact** sourcing only. Books on two of each room's shelves come from the same shared corpus regardless of culture; since v0.20 the third holds the culture's own literature in the original (§8.9), and the walls and cases show a hand-picked collection (§8.8) ahead of the random picks described below.

| #   | Room                            | Scope                                                                  | Art/artifact sources                                                           |
| --- | ------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| 1   | **Ancient Egypt**               | Pre–Bronze Age Collapse (Old→New Kingdom, ~pre-1200 BCE)               | Met (Egyptian Art dept), Smithsonian, Wikimedia                                |
| 2   | **Meso-America**                | **Olmec**, Maya, Aztec                                                 | Met (Arts of the Americas), Smithsonian, Wikimedia Commons (heaviest reliance) |
| 3   | **Ancient Greece**              | Mycenaean → Alexander                                                  | Met (Greek & Roman Art), AIC, Wikimedia                                        |
| 4   | **Pre-Yuan China**              | Shang/Zhou → Song (pre-1271), **no dynasty emphasis** — broad sampling | Met (Asian Art), Smithsonian, Wikimedia                                        |
| 5   | **Renaissance Italy**           | ~14th–16th c.                                                          | AIC, Rijksmuseum, Met, Getty, Europeana                                        |
| 6   | **Elizabethan / Tudor England** | ~1485–1603                                                             | Met, AIC, Wikimedia (portraiture)                                              |

**Upper Gallery (floor 2, Phase 6):** six further cultures replace the v0.3 repeats — **Ancient Mesopotamia**, **Pacific Northwest Coast**, **Ancient Rome**, **Mali & Songhai**, **Napoleonic France**, **Edo Japan** — each with its own theme, ambient bed (§6.6), and Met sourcing (12 cultures across the first two floors). Literature stays the shared global pool (§8.5). Thin spots (Pacific NW, Mali/Songhai) lean on a whole-collection Met search; placeholders fill any remainder (§12).

**The Lantern Gallery (floor 3, v0.15):** a third ring crowns the tower — **Plains Nations (Lakota)**, **Ancient India (Indus–Maurya)**, **Viking Age Scandinavia**, **The Islamic Golden Age**, **Polynesia**, and **19th-Century America** — each with its own theme + ambient bed (§6.6), bringing the tower to **18 cultures across three floors**. All six are department-scoped at the Met (Islamic Art; the American Wing; Asian Art for India; Medieval Art for the Vikings; Arts of Africa/Oceania/the Americas for Plains & Polynesia), with search terms tuned to stay on-theme — the whole-collection and broad queries otherwise drag in off-theme hits (a NASA "Viking" Mars lander, Andean "Plains" objects; §12). Curated **Wikimedia Commons** categories back up the rooms the Met is thin on (the Vikings; §8.2). The shared book pool (§8.5) is sized up to **540 texts** to fill all 54 shelves uniquely.

**Decided (Q4): art is selected algorithmically.** For each room, the sourcing layer queries the relevant museum APIs (the table above) filtered by culture/department + open-license + has-image, then picks the wall painting, the shelf-top artifact, and the center sculpture from the results. Like the shelves, use a per-room seed so a room is stable within a session but varies across visits. Build in a small **blocklist/quality gate** (skip items with no usable image, tiny resolution, or off-theme tags) and a manual override hook so a bad pick can be pinned/excluded later without going back to hand-curation.

### 9.1 Hallway exhibits — a natural-history Wunderkammer (DECIDED, v0.16)

Each of the **36 hallways** (§2.7) is a small cabinet of curiosities devoted to **one natural-history category** — no category repeats anywhere in the tower. The category for each hallway is authored in **`config/hallways.ts`** (per floor: `spokes[i]` = atrium ↔ ring[i], `rim[i]` = ring[i] ↔ ring[i+1]); the specimens within a category are picked **at random each visit** from its pool (seeded, stable within a session).

**Categories** (`data/exhibits.ts`):

- **Insects, by order:** beetles (Coleoptera) · butterflies & moths (Lepidoptera) · bees, wasps & ants (Hymenoptera) · dragonflies & damselflies (Odonata) · grasshoppers, katydids & crickets (Orthoptera) · mantises (Mantodea) · stick & leaf insects (Phasmatodea) · cicadas & true bugs (Hemiptera) · lacewings & antlions (Neuroptera) · flies (Diptera)
- **Other arthropods:** spiders & scorpions · crabs, lobsters & barnacles · centipedes & millipedes · horseshoe crabs & sea spiders
- **Plants, fungi & algae:** the herbarium · ferns, mosses & horsetails · seeds, cones & pods · orchids & carnivorous plants · fungi & lichens · seaweeds (incl. Anna Atkins's 1843 cyanotypes) · botanical plates (Besler's _Hortus Eystettensis_, Redouté)
- **Fossils & deep time:** trilobites · ammonites & nautiloids · insects in amber · fossil fish & sea dragons · fossil plants · sea lilies & lamp shells · teeth & bones
- **Sea life & the microscopic:** shells · corals, urchins & starfish · jellyfish & siphonophores · radiolarians & diatoms (Haeckel's _Kunstformen der Natur_)
- **Earth & extras:** minerals & crystals · meteorites · eggs, nests & feathers · skulls & skeletons

Several assignments nod to the rooms they join (scarabs → Egypt, morphos → Meso-America, ammonite spirals → Greece, the great herbals → Tudor England, Cuvier's mosasaur → Napoleonic France, singing crickets → Edo Japan, Saharan meteorites → Mali & Songhai, the Bone Wars → 19th-century America); the rest are a deliberate mix.

**Display (P4 — "mixed").** Each hallway hangs **8 exhibits**: **6 framed plates** on the walls (two per long leg plus one closing the view at the end of each leg, each with a picture light and a pool of light) and **2 glass display cases** down the middle of the long legs (a specimen photo on a plinth, turned toward the visitor). Every exhibit is clickable — it opens in the art viewer with full attribution — and appears in Sources & Licenses. A name plaque ("NATURAL HISTORY · Beetles · _Coleoptera_") stands just inside each end.

**Sources** (`scripts/fetch-exhibits.ts`): **plates** from Wikimedia Commons (public-domain natural-history illustration — Haeckel, Merian, Besler, Atkins, Mohs, and BHL's scanned plates; license-gated CC0/PD/CC-BY/CC-BY-SA with attribution), dealt round-robin across each category's searches and preferring JPEG scans; **specimens** from the Smithsonian (CC0, §8.2) when a key is set, else Commons photos. Pools per category: 8 plates + 3 specimens; short pools lend to each other and re-hang real items before ever showing a placeholder. Each image is cached twice — 500 px for the wall (texture budget, §12) and up to 1280 px for the viewer. Refresh just the exhibits with `EXHIBITS_ONLY=1` (or `=missing` to resume, or a comma-separated list) — the manifest is saved after every category.

---

## 10. Build plan (phases for Claude Code)

**Phase 0 — Scaffold.** Vite + React + Three.js (or r3f). Repo, lint, deploy pipeline. Stub the §4 data model with hard-coded placeholder content (lorem + a few CC0 test images).

**Phase 1 — One room, walkable.** Build the hexagon shell, 3 art walls + 3 exit walls, billboarded center sculpture, benches, first-person controls, hover/click raycasting. No real content yet.

**Phase 2 — Overlays.** Art viewer + reader + attribution panel, all reading from the data model.

**Phase 3 — The graph & the tower.** Atrium + 6 rooms + hallways + gentle transitions driven by the §2.2 wheel, all generated from `FLOORS` (§2.5). Add the **spiral staircase** as a vertical transition scene and wire `atrium↔atrium` edges so you can climb between floors (even with just one floor stubbed above). Verify full traversal and reliable atrium return.

**Phase 4 — Sourcing layer.** Implement the §8 fetch/normalize/cache pipeline. Start with Met (per-room **algorithmic** art selection, Q4/§9) + Gutendex (the global book pool). Add ctext/Perseus/Standard Ebooks as additional feeds into the same pool. Enforce §8.4 attribution. Implement the §8.5 random-shelf sampler and the seeded per-room art picker with quality gate + override hook.

**Phase 5 — Theming, audio & polish.** Per-room `RoomTheme` (light, color, material). **Per-culture ambient soundscapes with crossfade (§6.6)** + mute control + autoplay-gesture handling. Reader typography, transitions, performance pass (texture budgets, lazy-load, dispose on room/floor exit).

**Phase 6 — Content curation.** Fill the six rooms with vetted assets; handle the thin spots (Mesoamerica art, room-specific literature); QA every attribution.

Each phase should end with the doc updated and a note in §13.

### Beyond v1 — optional follow-ups (backlog)

Phases 0–6 are complete (v1 is feature- and content-complete). Nothing below is required; these are the natural next steps if the project continues.

- **Deploy.** The app is a static site (§5): `npm run build` → `dist/`. A deploy/CI pipeline should run `npm run fetch:content` **before** `build` so the cached art + texts (§8) ship with it. Caveats: the current `origin` is a personal GitHub that the corporate security tooling flags as non-allowed — resolve the remote (or pick an approved host: Vercel / Netlify / GitHub Pages) before pushing/deploying, and set Vite `base` for a subpath host (see the `vite.config.ts` note).
- **Content & sourcing.**
  - ✅ **Done (v0.14).** Weight a **"featured/legible" subset** higher in the global pool (§8.5): the fetcher now records each text's Gutenberg download count (`BookRef.popularity`) and the runtime book-dealer gives every shelf a few high-popularity titles plus the long tail — so shelves aren't all obscure, while each text still appears exactly once.
  - ✅ **Done (v0.14).** Added **Wikimedia Commons** as a second art source for the Met-thin cultures (§8.2). Cultures without a clean Met department (Pacific Northwest, Mali & Songhai) cap their noisy whole-collection Met share and fill the rest from curated Commons categories (on-theme, properly licensed CC0/PD/CC-BY/CC-BY-SA with attribution); Mesoamerica uses Commons as a shortfall backup. _(v0.16: Smithsonian Open Access is now wired in for hallway specimens — §8.2/§9.1; it could also feed room art later.)_
  - ✅ **Done (v0.16).** **Walkable hallways with natural-history exhibits** (§2.7, §9.1) — 36 corridors, one category each, Commons plates + Smithsonian specimens.
  - Reader **citations / richer metadata** (genre, subjects) surfaced in the reader and Sources panel.
- **Rendering & performance.**
  - ✅ **Done (v0.14, dispose).** A real **texture-budget pass**: art textures are tracked and disposed on **floor exit** (`scene/textureBudget.ts`), bounding live texture memory to one floor — safe because floors only meet at the art-less atria. _(LOD remains a future option.)_
  - ✅ **Done (v0.14).** **Texture the shelf-artifact and centerpiece billboards** with their cached images (were solid-colored) via a shared `BillboardArtwork` wrapper (§6.3). _(Upgrading centerpieces to low-poly 3D remains a future option.)_
  - **Code-split** the Three.js bundle (the >500 kB build warning).
- **Interaction & platform.**
  - **WebXR** — add a controller behind the existing swappable seam (`controls/`, §5 / Q7) for headset exploration.
  - ✅ **Done (v0.16).** **Walked spiral staircase** instead of the fade (Q13) — an enclosed stair tower with an animated climb; position scripted (no collision to get wrong), look free, eased, no head-bob (§2.6). _(v0.22: replaced by the lift.)_
  - **The lift's possible next steps (v0.22).** Let it be *summoned* — waiting where you last left it, coming when you press a call button — if a little friction would be welcome; more to see on the way (a glimpse of each floor's name on the shaft); more specimens in the entrance hall (a mammoth, a pterosaur hung from the glass roof).
  - **Positional audio** — a fountain in the atrium, murmurs near shelves (§6.6, "optional later").
  - Optional **bookmarks/favorites** if visitors want persistence (revisit Q8 — currently stateless).
- **More floors / themed sets.** ✅ **Exercised (v0.15)** — added a third floor (_The Lantern Gallery_: Plains Nations, Ancient India, Viking Scandinavia, the Islamic Golden Age, Polynesia, 19th-c. America) through this seam. Appending further floors to `FLOORS` with their own cultures + art stays cheap (e.g. a floor of modern movements, or of mythologies); the tower remains finite (§2.6).

### Spruce-up review (v0.17)

A walk-through after v0.16 found the rooms looking less finished than the new hallways: flat lighting and grey corners, plain-colored surfaces, photo-rectangle "cut-out" artifacts, blank spines and label cards, and empty, identical atria. Items 1–6 were done in v0.17; 7–16 are **possible to-dos**, none required.

**Done (v0.17):**

1. ✅ **Museum labels** — every painting, shelf artifact, centrepiece and hallway exhibit has a printed label card (title · maker/date · provider + license), drawn on canvas (`scene/Label.tsx`, `labelTexture`; layout in `scene/textLayout.ts`, tested). Plinths are labelled on every side you walk past.
2. ✅ **Titled book spines** — each shelf's spines are one canvas texture (own color, gilt bands, title running top-to-bottom) laid just in front of the book boxes, which stay clickable (`spinesTexture`).
3. ✅ **Introductory wall text** — a panel beside every doorway, on the hallway side, introduces the room you're about to enter: floor, name, dates, a short original paragraph (`data/introductions.ts` — 18 cultures + one per atrium). Read as you arrive.
4. ✅ **Drawn surfaces + real trim** — each culture has a floor style (flagstone, marble, checker, tile, planks, parquet, mosaic, earth, tatami, woven) and a wall style (plaster, ashlar, panelled, mudbrick, shoji, zellige), drawn procedurally in tones multiplied by the theme colors (`scene/surfaces.ts`; set per culture in `data/themes.ts`). Wall textures bake in soft shading at the floor, ceiling and corners (a stand-in for ambient occlusion). Rooms also gained real skirting boards, a cornice, and a moulded frame around every doorway (`scene/HexShell.tsx`).
5. ✅ **Artifacts in cases** — shelf artifacts and centrepieces now sit on mounted cards inside glass cases (a shared `props/Vitrine.tsx`, also used by the hallway cases), so the photo's rectangle reads as deliberate. The bookcase became a real piece of furniture — an open shelf of books over a cupboard. The centrepiece case blocks walking.
6. ✅ **Atrium lighting** — the single key light (stuck inside the stair tower since v0.16) became **three hanging lanterns** around the tower, with visible fixtures and halos; the atrium's stone was warmed and lightened. (The climb's light crossfade handles multiple lights.)

**Possible to-dos:**

7. **Post-processing** — ambient occlusion (the biggest single visual jump: kills flat corners and seams), a subtle bloom on lamps and lanterns, a soft vignette, via `@react-three/postprocessing` (a new dependency; costs GPU, so offer a quality toggle).
8. **Shadows** — soft shadows from key lights (benches, plinths, bookcases), or cheap baked contact shadows under furniture.
9. **A distinct identity per floor** — e.g. the Ground Floor in sandstone and torchlight, the Upper Gallery in marble with skylights, the Lantern Gallery actually hung with lanterns; a per-floor atrium palette and an emblem on the stair tower.
10. **Background removal for artifact photos** — turn near-uniform photo backgrounds transparent at fetch time for true cut-outs (needs an image library such as `sharp` as a dev dependency).
11. **Sound design** — footsteps, and a different acoustic per space (close in hallways, airy in the atrium, ringing in the stair tower); positional audio near the tower (§6.6).
12. **Viewer next / previous** — page through a room's or hallway's exhibits without closing the viewer (§7.1 "optional").
13. **A mirror at each hallway bend** — Borges puts a mirror in the passage between hexagons. It must only ever reflect hallway geometry, or it would give away the frame hand-over (§2.7).
14. **Librarians** — faint figures glimpsed at the far end of a corridor or climbing the stair, gone by the time you get close.
15. **The endless stair** — past the top floor, steps that keep rising into darkness, with no way through (a nod to the parked "endless tower", §2.6).
16. **A "Book of Sand" lectern** in each atrium that opens a random page of a random book from the library.

**Curation follow-ups (possible, after v0.18, §8.6):**

- **Hide a download** — a "never show this one" button on the pool thumbnails, to drop off-topic downloads (e.g. a chromolithograph puppy that slipped into the beetle plates) without pinning a replacement.
- **Pin several to a spot** — let a spot rotate through a small curated set per visit, instead of one image.
- **A hosted admin** — editing on the deployed site would need a backend, storage and a login. Today's admin is local-only by design.

**Collection and shelf follow-ups (possible, after v0.20, §8.8–8.9):**

- **Mesopotamia's shelf** — Akkadian and Sumerian from ORACC's CC0 JSON (e.g. the royal inscriptions in RINAP), shown in transliteration (and cuneiform where a font allows).
- **Mali & Songhai's shelf** — the Taʾrīkh al-Sūdān / Taʾrīkh al-Fattāsh or Ibn Battuta's Mali chapters, once an openly licensed Arabic e-text exists.
- **More works** — the Meghadūta and the Arthaśāstra (their Wikisource pages need explicit chapter lists), Petrarch and Boccaccio's _Decameron_ in Italian, the Icelandic family sagas beyond Njála and Egla, Queen Liliʻuokalani's _Hawaii's Story_.
- **Curate the collection from the admin** — show the hand-picked candidates in each spot's pool strip, and let the owner reorder or drop picks without editing `data/collection.ts`.
- **Bundled fonts** for scripts many systems lack (Egyptian hieroglyphs, cuneiform) — e.g. Noto via `@fontsource`.

**Secret passage extras (possible, v0.20 built the passage — §2.8):**

- ~~**A door that isn't always there**~~ — done another way in v0.21: the lever by the boiler moves both doors to other hallways. Still possible: let the route persist between visits, or have the doors drift on their own now and then.
- **Occasional scares** — rare, mild: the lights cut out for a second, a door slams behind you, footsteps that stop when you do.
- **Whispers** — faint, unintelligible voices under the boiler's roar, near the occult objects.
- **Things that move** — an artifact that isn't quite where it was when you look back.

**Soundtrack follow-ups (possible, after v0.19, §8.7):**

- **Curate the house music** — an admin card for the house playlist (today it's set in `data/soundtrack.ts`), and per-room playlists of more than one curated track.
- **Loudness matching** — measure each track's loudness at fetch time and set its volume automatically, instead of hand-set volumes + a compressor.
- **Music by the communities themselves** — for the Plains, Pacific Northwest and Mesoamerica rooms, music by Lakota, Northwest Coast and Mesoamerican artists under licenses they chose, if any is offered.
- **Deeper playlists** — more pieces per room (Egypt, Rome, Napoleonic France and the 19th-century American room are the shortest), or a different house playlist per floor.

---

## 11. Open design decisions

**All v0 questions resolved.** Summary: Q1 first-person WASD · Q2 walkable gentle transitions · Q3 random ring via `layout.ts` · Q4 **algorithmic art selection** · Q5 full-text in-museum reader · Q6 global random literature pool · Q7 desktop-only (WebXR-friendly) · Q8 **stateless** · Q9 **per-culture ambient soundscape** · Q10 educational/personal (CC-BY OK) · Olmec confirmed · no China dynasty emphasis · **tower-of-floors architecture** with spiral-staircase atria.

**New questions surfaced by the tower model (for a later session, not blocking):**

- **Q13 — Staircase fidelity:** ✅ **Resolved (Phase 3) — stylized transition scene**, then **revisited (v0.16) — an animated walk up an enclosed spiral stair tower** (§2.6). The climb is scripted (no camera collision on the spiral) with free mouse-look layered on, eased, no head-bob — keeping the motion-comfort risk (§12) in check.
- **Q16 — Hallways:** ✅ **Resolved (v0.16)** — every doorway opens onto a 25 m Z-shaped corridor, walked with **no fade**; the frame hands over to the far room at the middle of the jog, where neither end is visible (§2.7). Each hallway hangs one natural-history category (36 categories, none repeated; one category per hallway, specimens random per visit), shown as wall plates + display cases (§9.1). Sources: Wikimedia Commons plates + Smithsonian specimens.
- **Q14 — Floor identity:** ✅ **Addressed (Phase 3) — minimal.** The HUD shows the floor title (e.g., "Ground Floor" / "Upper Gallery") and room name; atrium doorways are signed with the culture beyond and color-cued; the staircase reads "Ascend ↑" / "Descend ↓". _(v0.22: the lift's console lists every floor by name, and a ride shows the floors passing.)_
- **Q15 — Tower bounds:** ✅ **Resolved — finite** (ground + N authored floors; staircase terminates top and bottom; no procedural floors for now).

---

## 12. Risks & notes

- **Mesoamerican open hi-res art is scarce** vs. the other five; plan extra curation and lean on Wikimedia + Smithsonian.
- **CORS / hotlinking:** ✅ **Resolved (Phase 4) — build-time fetch-and-cache.** `scripts/fetch-content.ts` pulls Met art + Gutenberg texts at build time and caches images + text locally under `public/content/` (git-ignored); the app serves everything **same-origin**, so there are no runtime cross-origin calls and no tainted WebGL textures. Re-run `npm run fetch:content` to refresh.
- **License drift:** open-access programs change terms; re-verify at build and store the license snapshot with each asset.
- **API drift (v0.20):** sources change under us — the Met retired its collection search (410 Gone) in late 2026, and Gutendex has become very slow. The fetchers now use the Met's department listings, Commons file pages and Gutenberg's own catalogue IDs, and every source is re-checked at fetch time.
- **Wikimedia rate limits (v0.20):** heavy runs get HTTP 429 from the Commons and Wikisource APIs. The fetchers space their calls and back off on 429 (honouring `Retry-After`); a run that still fails resumes where it left off.
- **Performance:** lots of hi-res textures will blow the GPU/memory budget. Use thumbnails on walls, hi-res only in the viewer; dispose textures on room exit.
- **Disorientation vs. frustration:** keep at least one reliable anchor (atrium return) so "lost" stays playful.
- **Translation rights (ctext, Perseus):** the ancient _text_ is PD, but a specific modern _translation_ may not be. Verify per work.
- **Audio autoplay:** browsers block sound until a user gesture — gate audio start on the "enter" interaction and ship a mute control (§6.6). Also screen audio licenses like everything else.
- **Recording copyright (v0.19):** a sound recording has its own copyright, separate from the composition. The soundtrack's historical recordings rely on Commons' public-domain determinations; those from 1925–1937 may still be protected in the US until 2026–2033 (§8.7). Re-screen before a public deployment.
- **Vertical traversal:** ✅ addressed (v0.16) — the climb's position is scripted along the helix (nothing to clip into) and only yaw follows the spiral (~80°/s, eased in and out, no head-bob, mouse-look free). If it still proves uncomfortable for some visitors, slow `CLIMB_SPEED` or add a "fade instead" option.
- **Commons etiquette / rate limits (v0.16):** non-standard thumbnail widths are refused and bursts are throttled (§8.2). A full `fetch:content` is therefore slow (art + 540 texts + ~400 exhibits — expect ~30 min); it saves progress and can resume (`EXHIBITS_ONLY=missing`).
- **Cache size:** the exhibits add ~1,000 image files to `public/content/` (two sizes each), and the soundtrack ~250 MB of MP3s (v0.19). Fine locally; for a deploy, consider hosting `public/content/` on a CDN/bucket rather than shipping it inside `dist/` (it must stay same-origin or send CORS headers — Web Audio can't read cross-origin audio without them).

---

## 13. Changelog

- **v0.22 (2026-12-08):** **An entrance hall, sunlit atria, and a lift instead of the stair** (§2.6, §3.2, §3.3). **Entrance hall (§3.3):** a visit now starts at the street doors of a neo-classical nave — white marble, a glass roof, fluted colonnades, round-headed windows with the sun slanting through, a runner down the aisle to a great arch inscribed THE LIBRARY OF BABEL, and a coffered, domed rotunda — with a **Diplodocus** and a **Tyrannosaurus rex** on plinths either side of the aisle, built procedurally from bone shapes (`scene/entrance/skeleton.ts`) on iron armatures, casting shadows (the Library's first shadow-casting light), with label lecterns and hover names; a welcome panel by the doors. It is the lift's lowest stop (level −1, 14 m below the ground floor); `Museum.entrance`, room kind `"entrance"`. **The lift (§2.6):** the spiral stair tower is gone; every atrium (and the rotunda) has a round platform in a well — inlaid compass star, brass railing open at two sides, a console of floor buttons — that rides one shaft through the building: gates shut, ceiling hatches part, every stop it passes is drawn, light and fog are shared out between the stops by the platform's height, and the store re-bases invisibly on arrival (`geometry/lift.ts`, `scene/lift/`, `navigation/rideState.ts`; exits of kind `lift` from every stop to every other). It has no position of its own between rides — it's always on the visitor's floor, however they got there (the lift, R, or the service passage's lever). A hum while it moves, a chime on arrival. **Sunlit atria (§3.2):** 7 m tall, cream plaster and white marble, pilasters and an entablature, a half-round thermal window over every door, one shared sun (a directional light, and shafts of light through the windows facing it — `scene/sun.tsx`), a much lighter palette, pale clear air that blends back to the galleries' fog down each hallway (`scene/Atmosphere.tsx`, replacing `PassageAtmosphere`); the top floor's lift shaft ends in a glass lantern. Verified: type-check, lint, **131 tests** (lift stops stacked with slabs between and the hall's roof under the ground floor, smooth rides, hatches per ride, platform in its well; every stop reaching every other, no entrance without a ground floor; walking onto the platform only through its openings, the console solid; the hall walkable from its doors to the lift, round the plinths, columns and walls; the spawn at its doors; both skeletons life-size and standing on their plinths), and in the browser: the hall and its shadows, both skeletons and their hover names, the rotunda and its inscription, the console's rows answering the reticle, rides entrance → Ground Floor (through the oculus) and Ground Floor → Lantern Gallery (past the Upper Gallery) and back down to the hall, each arriving at the same spot on the platform, the skylight, and the fog from an atrium into a hallway.

- **v0.21 (2026-12-07):** **The way to the boiler room grows long and twists, and a lever moves its doors** (§2.8). **Longer:** after the stair, a 53 m corridor and a 12 m approach (≈86 m door to room middle, was 37), sparse bulbs, the corridor papers moved to the approach just before the room, and the boiler's sound gathering slowly the whole way. **The twist:** the long corridor's square section turns a full revolution along its middle 46 m (eased), as real geometry — faces, pipes, bulbs and their pools all follow it — and walking it, `PassageWarp` turns the whole drawn world about the corridor's axis so the floor underfoot stays level while the corridor ahead corkscrews away (the camera never tilts; collision and hand-overs unchanged). **The lever:** a DIVERTER lever by the boiler; pulling it clanks and groans (`AudioEngine.rumble`), shakes the view (skipped with reduced motion), shows "Something moved." and moves both doors to two other room-to-room hallways on different floors, re-basing the visitor invisibly into their side's new room (`nextPassageRoute`, `passageRebase`, `movePassage`, `passageRebasePose`). The route is session state; the texture budget now keeps the boiler room's objects on every floor. Verified: type-check, lint, **126 tests** (twist ends/smoothness/monotonic, no plain wall inside the twist, brick seams, walkable end to end on both sides, papers near the room, re-base round trip, route choice — other hallways, different floors, never an atrium's — and re-base onto the same side), and in the browser: the twisted corridor (the floor under the visitor checked level in the turned world), its pools of light on the twisted floor, the papers on the approach, the lever found by the reticle, the shake and notice, two pulls moving the doors (Mesoamerica → Greece on the Ground Floor and Polynesia → America on the Lantern Gallery), the hand-over to the new far side, and climbing out into the new hallway past its STAFF ONLY door.

- **v0.20 (2026-12-05):** **A hand-picked collection, original-language shelves, and a passage under the Library.** **Collection (§8.8):** each room hangs paintings _of_ its culture (by anyone — an art-museum hang) and shows famous artifacts made _by_ it, from a reviewed list of 260 Wikimedia Commons images (`data/collection.ts`, `npm run fetch:collection`), 3 paintings + 4 artifacts per visit, falling back to the random pool. **Original-language shelves (§8.9):** the middle bookcase holds the culture's own literature in its own language and script — Homer in Greek, the Analects in classical Chinese, Bashō in Japanese, Hafez in Persian, Kālidāsa in Devanagari, the Eddas, Chimalpahin in Nahuatl, Old Kingdom hieroglyphs — from Gutenberg, Perseus, Wikisource, Aozora Bunko and the TLA (`data/originals.ts`, `npm run fetch:originals`); Native authors for the Plains and Pacific Northwest; Mesopotamia and Mali still to come. The reader gained language/direction tagging, verse lines, script font stacks and vertical CJK; spines letter CJK titles upright. **The service passage (§2.8):** a STAFF ONLY door in the Ground Floor's Teeth & Bones hallway leads down iron stairs, through a bent brick corridor and a boiler room full of occult objects, and up into the Lantern Gallery's Spiders & Scorpions hallway — handed over invisibly in the middle of the boiler room, like a hallway's bend (point-symmetric geometry, a sight-line proof). Stairs move the camera (`WalkArea.floorY`); fog thickens below; the music gives way to a generated boiler (rumble, hum, steam, knocking pipes). **Also:** the Met retired its search API, so the random-pool fetcher now samples department listings; Commons TIFF thumbnails work; the texture budget keeps the boiler room's objects on both floors. Verified: type-check, lint, **118 tests** (passage symmetry, hand-over round trip, floor heights, sight lines, above-ground clearance; collection/shelf data; provider collection, own-language shelf and top-up with no repeats; texture budget), all 260 collection images and the shelves fetched with licenses checked, and in the browser — curated paintings/artifacts in Egypt, the door opening, descending the stair, the boiler room, the hand-over from Tudor England (floor 1) to Ancient India (floor 3) at the mirrored point, climbing out into Spiders & Scorpions, and the music-to-boiler audio blend.

- **v0.19 (2026-11-13):** **A recorded soundtrack replaces the drones** (§6.6, §8.7). The Library now plays **openly licensed music from Wikimedia Commons**. Its "utopian scholastic" **house music** — J. S. Bach by Kimiko Ishizaka (CC0 Goldberg Variations + Well-Tempered Clavier) — plays in the atria, on the stair and in the hallways. Each of the 18 rooms plays a **short playlist from (or about) its culture**: guqin for China, Carnatic veena for India, Palestrina and Tallis for Italy and Tudor England, Respighi's _Pines of Rome_, Hawaiian steel guitar, kulning and langeleik for the Vikings, Ottoman and Persian maqam for the Islamic Golden Age, and so on — **65 tracks, ~3½ hours**. The Plains, Pacific Northwest and Mesoamerica rooms deliberately play **field recordings of their landscapes** rather than living communities' songs (or, for Mesoamerica, music that doesn't survive). New `npm run fetch:music` (`scripts/fetch-music.ts`, also run by `fetch:content`) re-checks every file's license on Commons, downloads MP3s to `public/content/music/` and writes `music.json`; picks and labels live in `data/soundtrack.ts`. **Engine:** playlists stream through `<audio>` elements (no full decode), play in order and loop, pause rather than stop when you leave (so they resume where you left off), go through a gentle compressor, and pause while muted. The hallway walk is now a three-way blend — _room → house music at the bend → the room ahead_ — equal-power and symmetric (`audio/mix.ts`). The generated beds remain the fallback with no soundtrack. **UI:** a "♪ now playing" caption under the HUD buttons; Sources lists the room's tracks and the house music; the admin's music card shows each room's default playlist with players and its rationale. **Model:** `RoomTheme.ambientAudio*` → `RoomTheme.music: MusicTrack[]`, plus `Museum.houseMusic`; curated music (§8.6) becomes a room's one-track playlist. Verified: lint, type-check, **99/99 tests** (the mix — constant power, symmetric hand-over, house music shared without a bump; soundtrack data and `applySoundtrack`; curation over the soundtrack), all 65 downloads license-checked, and in the browser — house music streaming in the atrium (range requests), the hallway blend into Egypt with its track resuming where it left off, a room's guqin with its caption, Sources and the admin card.

- **v0.18 (2026-10-24):** **Curation admin** (§8.6, started on the `curation-admin` branch). A local admin page (`npm run admin` → `/admin.html`) lists every room and hallway with its exhibit spots. The owner can pin their own image to any spot — replacing the random downloaded pick there on every visit, empty spots unchanged — and give any room or atrium its own music, which replaces the generated bed. Every item requires a title, a license and a source (§8.4). Files and `curation.json` are committed under `public/curation/`. The save API is a dev-only Vite plugin (`scripts/curation-admin.mjs`) that validates against the real rooms and spots and names files itself; the museum applies curation on top of the download (`content/curation.ts`) and reloads it live when the admin saves. Also: `ArtImage` now fails safe (a missing image shows a plain card), and labels and Sources show the rights note for own-work items. Verified: lint, type-checked build, **87/87 tests** (targets, credit validation, apply, invalid/escaping paths), and in the browser — pin, edit, live update in an open museum tab, remove, music set/credit/remove, and the API refusing bad requests.

- **v0.17 (2026-10-22):** **Spruce-up pass** (§10 "Spruce-up review", items 1–6; items 7–16 added as possible to-dos). **Labels:** printed museum label cards for every painting, shelf artifact, centrepiece and hallway exhibit (title · maker/date · provider + license), drawn on canvas and kept out of the pick-ray. **Spines:** each shelf's book spines are titled (one canvas texture per shelf, gilt bands, vertical titles) over still-clickable book boxes. **Wall text:** an introductory panel beside every doorway, facing its hallway — floor, room name, dates, a short original paragraph for each of the 18 cultures and each atrium (`data/introductions.ts`). **Surfaces:** ten procedural floor styles and six wall styles (`scene/surfaces.ts`), one of each per culture in `data/themes.ts` (e.g. Egypt flagstone + ashlar, Renaissance Italy marble checker + plaster, Edo Japan tatami + shoji, the Islamic Golden Age tile + a zellige dado), with baked corner/floor/ceiling shading, plus real skirting, cornice and door architraves. **Cases:** shelf artifacts and centrepieces now stand on mounted cards in glass cases (shared `props/Vitrine.tsx`, also used in the hallways); the bookcase is now an open shelf over a cupboard; the centrepiece case blocks walking. **Atrium:** three hanging lanterns replace the key light that had ended up inside the stair tower; warmer, lighter stone. Verified: lint, type-checked build, **76/76 tests** (text layout, surface styles per theme, wall text coverage, label content, color shading), and in the browser (Egypt, Edo Japan, the Islamic Golden Age, the atrium, a hallway plate and an intro panel — screenshotted).

- **v0.16 (2026-10-22):** **Walkable hallways with natural-history exhibits + a climbable stair tower** (§2.6, §2.7, §9.1; Q13 revisited, Q16 new). **Hallways:** every doorway (36 in the tower) now opens onto a 25 m, Z-shaped, lamp-lit corridor that's walked end to end with **no fade** — the visitor's frame hands over to the far room at the middle of the jog, where neither doorway is visible (proved by a sight-line unit test), in the same render commit that swaps the scene; the corridor is drawn unlit so it's identical in both rooms' frames, hallways are keyed so the one being walked persists across the hand-over, and movement is clamped to a per-room walkable area (`navigation/walkable.ts`; hallways never overlap in a room's frame — tested). Each hallway hangs **one of 36 natural-history categories** (10 insect orders, other arthropods, plants/fungi/algae, fossils, sea life, minerals/meteorites/eggs/skeletons — authored per floor in `config/hallways.ts`, none repeated) as **6 framed plates + 2 glass display cases**, specimens drawn at random per visit, all clickable into the viewer and listed in Sources. Sources: **Wikimedia Commons** plates (Haeckel, Merian, Besler, Atkins, Mohs, BHL scans — license-gated, attributed) and **Smithsonian Open Access** CC0 specimen photos (NMNH education + botany units; needs a free api.data.gov key in `.env.local`, Commons fallback without one) via the new `scripts/fetch-exhibits.ts` — two image sizes each, saved per category, resumable (`EXHIBITS_ONLY=missing`). The fetcher also adapted to current Wikimedia rules (standard thumbnail widths only, throttled downloads, `utm` query stripping) — which also fixes the room-art Commons supplement (it requested a now-refused 900 px width). **Stairs:** the atrium's open spiral became an **enclosed stair tower** with one continuous helix through all floors (1.5 turns, 8 m per floor); stepping into its doorway and turning left/right (or clicking a flight) plays a ~9 s **walked climb** — scripted position, free look, eased, no head-bob — rendering both atria (Euclidean, stacked) with their key lights crossfaded mid-climb, then re-basing a floor in one commit. Doorways face signed hallway doors so you step off facing a way onward. **Also:** audio now blends the two rooms' beds as you walk a hallway (equal-power mix engine); door signs/plaques are canvas-texture planes (walls occlude them); the pick-ray stops at the first solid surface; doorways are walked through (hover still names them; R still fades to the atrium); the HUD names the hallway you're in and hints at the stair directions. Verified: lint, type-checked build, **68/68 tests** (hallway geometry + hand-over invariants, walkable area, stair helix, hallway derivation/36 unique categories, exhibit arrangement, provider exhibits, credits/texture budget), and in the browser: a full atrium → hallway → Meso-America walk (hand-over seamless, HUD + audio state correct) and a ground → Upper Gallery climb (screenshotted).

- **v0.15 (2026-06-19):** **Third floor — "The Lantern Gallery"** (backlog §10 "more floors / themed sets"; §2.6). Appended `floor-3` (level 2) to `FLOORS` with six new cultures — **Plains Nations (Lakota)**, **Ancient India (Indus–Maurya)**, **Viking Age Scandinavia**, **The Islamic Golden Age**, **Polynesia**, **19th-Century America** — taking the tower to **18 cultures / 3 floors**, all derived (atrium + ring + staircase edges) with no hand-authored adjacency. Each new culture got the full per-culture authoring the existing 12 have: a `CultureId`, a `RoomTheme` (palette/lights/materials, `data/themes.ts`), a display title (`model/labels.ts`), a distinct procedural `AudioProfile` (drone + its own chord progression, `audio/profiles.ts` — e.g. a tanpura-like drone for India, maqam-Hijaz color for the Islamic Golden Age, bare modal fifths for the Vikings, a choral major sway for Polynesia), and Met sourcing config (`scripts/fetch-content.ts`): department-scoped where the Met is strong (14 Islamic Art, 1 American Wing, 6 Asian Art, 5 Arts of the Americas/Oceania) and **Wikimedia Commons** category backups for the thin rooms (Plains, Viking, Polynesia, India; §8.2). The shared book pool grew **360 → 540** (`BOOK_TARGET` + scaled genre buckets) so all **54 shelves** fill uniquely (no repeats). Verified: format, lint, **36/36 tests** (audio-profile allowlist + provider book-pool sizing updated for 54 shelves), type-checked build (the six `Record<CultureId,…>` maps force completeness); full content re-fetch repopulates the cache (**216 artworks = 18×12, 540 texts**). The tower remains finite (Q15): the new floor is now the top (down-only staircase); the previous top (floor 2) gains an up-staircase automatically via derivation. **Content QA:** the first fetch surfaced off-theme hits (a NASA "Viking" Mars-lander photo from Commons; Andean objects in the Plains room from the ambiguous query "Plains"), so Met queries were department-scoped + tuned per §9 (Vikings → Medieval dept 17; Plains → tribe names) and the Plains room — whose Met pool is almost entirely one Cheyenne ledger album — was set to blend a capped Met share with curated Commons Lakota pieces (pictographic dresses, parfleche, a Hunkpapa shield). All Commons art carries CC0/PD/CC-BY(-SA) + attribution (§8.4).
- **v0.14 (2026-06-19):** **Visual polish + content depth** (post-v1 backlog §10). Four items: **(1) Textured billboards (§6.3)** — the shelf artifacts and central centerpieces, previously solid-colored sprites, now show their real cached images via a shared `BillboardArtwork` wrapper (`scene/ArtImage.tsx`: `ArtImage` in a `Billboard`+`Suspense`, solid fallback while loading / when uncached). **(2) Texture-budget pass (§12)** — `scene/ArtImage` registers each loaded texture and `App` disposes every texture not on the current floor when `floorLevel` changes (`scene/textureBudget.ts` + pure `floorArtUrls` in `model/assets.ts`), bounding live texture memory to a single floor; safe because floors only meet at the art-less atria, so nothing on screen references what's dropped. **(3) Featured/legible book weighting (§8.5)** — the fetcher records each text's Gutenberg download count (`BookRef.popularity`); the runtime dealer (`content/provider.ts`) splits the pool into a featured tier (top 30%) and the long tail and gives every shelf ~3 featured + the rest from the tail, so shelves aren't all obscure — still placing each text exactly once (no repeats). **(4) Wikimedia Commons art source (§8.2)** — `scripts/fetch-content.ts` now tops up the Met-thin cultures from curated Commons categories: cultures without a clean Met department (Pacific Northwest, Mali & Songhai) cap their noisy whole-collection Met share (≤ ⌈N/2⌉) and fill the rest from on-theme Commons results (license-gated to CC0/PD/CC-BY/CC-BY-SA, with attribution + source link); per-culture art target deepened 8 → 12 for real per-visit variety (§9). Verified: format, lint, **36/36 tests** (added `floorArtUrls` + featured-weighting invariants), type-checked build; Commons path validated live (on-theme Haida/Coast Salish records with correct license normalization). Backlog (§10) updated.
- **v0.13 (2026-06-19):** **Ambient audio polish (§6.6).** Each bed now drifts through its **own slow chord progression** instead of a single sustained drone: per-culture semitone movements (`AudioProfile.progression`, with a shared `DEFAULT_PROGRESSION` fallback), one chord ~every 12 s with ~3.5 s glides, transposing the whole drone-chord so each room keeps its voicing while the harmony moves (e.g. Egypt I–IV–V, a Tudor descending lament, a floating pentatonic for China/Edo Japan, a two-chord breath for the atrium). Beds are also **quieter** via a global `BED_LEVEL` scalar. Verified: format, lint, 31/31 tests (added per-culture progression invariants + a no-single-shared-shape guard), and a type-checked build. Otherwise docs-only — Phases 0–6 remain complete.
- **v0.12 (2026-06-16):** Added a **post-v1 backlog** to §10 (optional follow-ups: deploy/CI, a featured-book weighting + more art sources for thin cultures, a texture-budget/3D/code-split perf pass, WebXR + a walkable staircase + positional audio, and further authored floors). Docs only — Phases 0–6 remain complete.
- **v0.11 (2026-06-16):** **Phase 6 (Content curation) — corpus expansion.** **10 texts per shelf** (was 4), each placed **exactly once** across the whole museum (no repeats within or across rooms — 36 shelves × 10 = **360 unique texts**), with **genre variety** (fiction, non-fiction, poetry, drama, essays) via Gutendex `topic` buckets and a runtime unique book-dealer (`content/provider.ts`). The **Upper Gallery (floor 2)** now holds six distinct cultures instead of repeats — **Mesopotamia, Pacific Northwest Coast, Rome, Mali & Songhai, Napoleonic France, Edo Japan** (12 cultures total), each with its own theme, audio bed, label, and Met sourcing (§9). The fetcher gained **retry-with-backoff** and an **`ART_ONLY` merge mode** (the Met throttles on long runs; this re-fetches a culture's art without re-downloading texts). Verified live: **95 artworks across all 12 cultures + 360 texts** cached; lint, 27/27 tests (incl. a global no-repeats assertion), build, and the upper-floor rooms render with real art + 10-book shelves + real texts (screenshotted).
- **v0.10 (2026-06-16):** **Phase 5 (Theming, audio & polish) complete** (§6.6, §10). Per-room `RoomTheme` already drove light/color/material (Phases 1/3); this phase adds **per-culture ambient soundscapes** via a small procedural Web Audio engine (`src/audio/`): a drone-chord + slow filter LFO + airy noise per culture (+ a neutral atrium bed), **crossfaded on travel** (tied to the §2.4 fade), **autoplay-gated** on the enter gesture, with a **mute** control (🔊 button / **M** key). Beds are generated/owned (CC0) — no files to source; `RoomTheme.ambientAudioUrl` remains the seam for sourced recordings later, and a credit shows in the Sources panel. Polish: device-pixel-ratio cap (`dpr={[1,2]}`) + r3f's unmount disposal for the perf pass (only the active room renders; textures bounded to the cached set), and reader hyphenation. Verified: lint, 27/27 tests (audio profiles), build, mute control renders, audio engine inits clean. Deeper texture-budget work can follow if profiling warrants.
- **v0.9 (2026-06-16):** **Phase 4 (Sourcing layer) complete** (§8/§9, §10): a **build-time fetch-and-cache** pipeline (`scripts/fetch-content.ts`, `npm run fetch:content`) pulls open-licensed **art from The Met** (per-culture, CC0, gated on `isPublicDomain` + a usable image, with a manual-override blocklist §9) and **full texts from Project Gutenberg via Gutendex** (the global pool §8.5), normalizes them to the §4 schema, and caches images + text under `public/content/` (git-ignored, served same-origin → no CORS). At runtime the app loads the manifest and swaps in a **cached `ContentProvider`** (`src/content/`) with a seeded per-room art picker (§9) and a global per-shelf book sampler (§8.5), falling back to placeholder content when the cache is absent (offline/dev). Paintings are textured with the cached image; the reader streams the real full text (lazy by chunk); viewer + credits show real Met/Gutenberg attribution. **CORS risk resolved** (§12). Verified live: 48 artworks + 24 texts cached; lint, 25/25 tests, build, and real content across room/viewer/reader/credits (screenshotted). Future refinements: weight a "featured/legible" subset higher (§8.5), more feeds (ctext/Perseus/Standard Ebooks), and a 3D texture-budget pass for walls/centerpieces (Phase 5).
- **v0.8 (2026-06-16):** **Phase 3 (Graph & tower) complete** (§2.2 / §2.4 / §2.6, §10): the museum is now a graph of independent room-scenes — the active scene mounts keyed by room id and fully disposes on travel, so no two rooms share a coordinate space. Added the **atrium** (hexagonal, all six walls are signed + color-cued doorways, with the central spiral **staircase**); **walkable hallway transitions** with a gentle fade (walk toward a doorway while facing it, or click it; movement + raycast pause mid-transition); camera **entry placement** at the arrival doorway facing center (`navigation/entry.ts`, tested); a **second floor** in `FLOORS` wired by `atrium↔atrium` staircase edges (finite tower — ground ascends, top descends); and wayfinding (HUD floor label, **R** returns to the floor's atrium). **Q13 resolved** (stylized staircase transition) and **Q14 addressed** (HUD floor label + atrium signage). Verified: lint clean, 15/15 tests, type-checked build, and full traversal incl. vertical travel (screenshotted); brightened the atrium for legibility.
- **v0.7 (2026-06-16):** **Phase 2 (Overlays) complete** (§7, §10): the click interaction now opens real 2D overlays that read from the data model — an **art viewer** (full-bleed image, zoom/pan, title/creator/date, persistent attribution line; §7.1); an in-museum **reader** (serif, comfortable measure, light/dark toggle, scroll position kept in session state, "read at source" link; §7.2 — placeholder text until the Phase 4 fetch/sanitize pipeline); and a global **Sources & Licenses** panel listing every loaded asset with provider + license (§7.3 / §8.4; opened via the Sources button or the "C" key). Movement and raycast pause while an overlay is open; Esc or × closes it. Added `model/assets.ts` (`collectRoomAssets`, de-duped by kind+id) with tests (13 total). Verified: lint clean, type-checked build, and all three overlays render (screenshotted).
- **v0.6 (2026-06-16):** **Phase 1 (One walkable room) complete** (§10): a reusable hexagon shell (floor/ceiling/6 walls, parameterized by `RoomTheme`) with art on walls {0,2,4} and doorway frames on {1,3,5}; art walls carry a bookshelf of clickable spines, a billboarded artifact, and a framed painting (§3.1); a billboarded center sculpture on a plinth with three benches; **first-person pointer-lock + WASD** behind a swappable controller seam (`controls/`, ready for WebXR per Q7); **center-screen raycast** hover-highlight + DOM label + click (`interaction/`, §6.5); short dark hallway stubs at exits; per-culture lighting + fog. Verified: lint clean, 10/10 tests (added hexagon-geometry invariants), type-checked build, and the room renders + interacts. Q13/Q14 (staircase fidelity, floor identity) stay open, due at Phase 3.
- **v0.5 (2026-06-16):** **Stack locked** — react-three-fiber + drei (Vite + React 19 + TS + Zustand; ESLint/Prettier/Vitest), recorded in §5. **Phase 0 (Scaffold) complete** (§10): project structure, the §4 data model (`model/types.ts`), `config/layout.ts`, the graph-derivation engine (`model/deriveMuseum.ts`) that builds the §2.2 wheel + §2.6 finite-tower from `FLOORS`, unit tests for the graph invariants, placeholder content behind a pluggable `ContentProvider` seam (swapped for the §8 sourcing layer in Phase 4), a minimal r3f scene, lint, and CI. Verified: lint clean, 7/7 tests, type-checked production build, and the scene renders (HUD reads the derived model). Also fixed §6 subsection ordering (6.5 before 6.6).
- **v0.4 (2026-06-16):** Q15 resolved — **tower is finite** (ground + N fully authored floors; staircase terminates top and bottom; no procedural floors for v1). Updated §2.6 and §11. Q13 (staircase fidelity) and Q14 (floor identity) remain open and non-blocking.
- **v0.3 (2026-06-16):** Resolved final open questions and adopted a **tower architecture**. Algorithmic art selection (Q4, §9); stateless across sessions (Q8, §5); per-culture ambient soundscapes with crossfade (Q9, §6.6). **Replaced horizontal room-growth with a vertical tower of floors connected by spiral-staircase atria** (§2.5/§2.6, §3.2) — retires the many-door problem and reinforces the Babel metaphor. Data model gained `Floor` + vertical staircase exits + `RoomTheme.ambientAudioUrl` (§4). Updated build plan (Phases 3–5) and risks. Surfaced new non-blocking questions Q13–Q15 (staircase fidelity, floor identity, tower bounds).
- **v0.2 (2026-06-16):** Resolved 8 open decisions. First-person WASD controls (Q1); walkable gentle hallway transitions, no portal-through (Q2); random ring order driven by an editable `layout.ts` config, plus extensibility plan for adding rooms / parametric atrium (Q3, §2.6); full-text in-museum reader (Q5); **literature reframed as a single global random pool decoupled from culture** (Q6, rewrote §8.3/§8.5/§9); desktop-only with WebXR-friendly architecture (Q7); educational/personal use, CC-BY acceptable (Q10); confirmed Olmec and no China dynasty emphasis. Remaining open: art curation model (Q4), persistence (Q8), audio (Q9).
- **v0.1 (2026-06-16):** Initial draft. Topology resolved as wheel graph \(W_6\); portal/graph rendering approach chosen; sourcing options identified and the three primary sources (Met, Gutendex, Chinese Text Project) verified live; data model, build phases, and open decisions drafted.
