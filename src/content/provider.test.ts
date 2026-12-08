import { describe, expect, it } from "vitest";
import { ORIGINALS_SHELF, createCachedProvider } from "./provider";
import type { CachedManifest, CollectionManifest } from "./types";
import type { Artwork, BookRef } from "../model/types";
import { FLOORS } from "../config/layout";
import { deriveMuseum } from "../model/deriveMuseum";

const art = (id: string): Artwork => ({
  id,
  title: id,
  imageUrl: `/img/${id}.jpg`,
  thumbUrl: `/img/${id}.jpg`,
  source: { provider: "The Metropolitan Museum of Art", providerUrl: "#", license: "CC0" },
});

const book = (id: string): BookRef => ({
  id,
  title: id,
  language: "en",
  readUrl: `/t/${id}.txt`,
  source: { provider: "Project Gutenberg", providerUrl: "#", license: "PD" },
});

// Enough books to fill every shelf (54 shelves × 10 = 540) with room to spare.
const manifest: CachedManifest = {
  generatedAt: "t",
  artByCulture: { egypt: Array.from({ length: 8 }, (_, i) => art(`egypt-${i}`)) },
  books: Array.from({ length: 600 }, (_, i) => book(`b-${i}`)),
};

const provider = createCachedProvider(manifest);
const floor = FLOORS[0];

describe("createCachedProvider", () => {
  it("builds 3 art walls (painting + artifact + 10 books) and a centerpiece", () => {
    const c = provider.contentFor(floor, "egypt");
    expect(c.artWalls).toHaveLength(3);
    for (const w of c.artWalls) {
      expect(w.painting.source.license).toBeTruthy();
      expect(w.shelfItem.source.provider).toBeTruthy();
      expect(w.shelf).toHaveLength(10);
    }
    expect(c.centerpiece).toBeDefined();
  });

  it("places each text exactly once across every shelf in the museum (Phase 6)", () => {
    const museum = deriveMuseum(FLOORS, provider);
    const ids: string[] = [];
    for (const f of museum.floors)
      for (const room of f.rooms)
        for (const w of room.artWalls) for (const b of w.shelf) ids.push(b.id);
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length); // no repeats within or across rooms
  });

  it("fills every themed shelf with 10 books when the pool is large enough", () => {
    const museum = deriveMuseum(FLOORS, provider);
    for (const f of museum.floors)
      for (const room of f.rooms.filter((r) => r.kind === "themed"))
        for (const w of room.artWalls) expect(w.shelf).toHaveLength(10);
  });

  it("falls back to placeholder art for a culture with no cached pool", () => {
    const c = provider.contentFor(floor, "rome"); // absent from manifest.artByCulture
    expect(c.artWalls).toHaveLength(3);
    expect(c.artWalls[0].painting.source.license).toBeTruthy();
  });
});

describe("createCachedProvider — hallway exhibits (§9.1)", () => {
  const withExhibits: CachedManifest = {
    ...manifest,
    exhibitsByCategory: {
      coleoptera: {
        plates: Array.from({ length: 8 }, (_, i) => art(`plate-${i}`)),
        specimens: Array.from({ length: 3 }, (_, i) => art(`specimen-${i}`)),
      },
    },
  };
  const p = createCachedProvider(withExhibits);

  it("hangs 6 distinct plates and 2 specimens from the category's pools", () => {
    const ex = p.exhibitsFor!(floor, "h1", "coleoptera");
    expect(ex).toHaveLength(8);
    expect(new Set(ex.map((e) => e.id)).size).toBe(8);
    for (const e of ex) {
      expect(e.id.startsWith(e.display === "case" ? "specimen-" : "plate-")).toBe(true);
    }
  });

  it("falls back to placeholders for a category with nothing cached", () => {
    const ex = p.exhibitsFor!(floor, "h2", "trilobites");
    expect(ex).toHaveLength(8);
    expect(ex[0].source.rightsNote).toMatch(/Placeholder/);
  });

  it("feeds deriveMuseum: every hallway in the tower gets 8 exhibits", () => {
    const museum = deriveMuseum(FLOORS, p);
    const hallways = museum.floors.flatMap((f) => f.hallways);
    expect(hallways).toHaveLength(36);
    for (const h of hallways) expect(h.exhibits).toHaveLength(8);
  });
});

describe("createCachedProvider — the hand-picked collection (§8.8)", () => {
  const collection: CollectionManifest = {
    generatedAt: "t",
    paintings: { egypt: Array.from({ length: 6 }, (_, i) => art(`painting-${i}`)) },
    artifacts: { egypt: Array.from({ length: 8 }, (_, i) => art(`artifact-${i}`)) },
    occult: [art("col-occult-3-pazuzu")],
  };
  const p = createCachedProvider(manifest, { collection });

  it("hangs curated paintings on the walls and curated artifacts in the cases", () => {
    const c = p.contentFor(floor, "egypt");
    const paintings = c.artWalls.map((w) => w.painting.id);
    const artifacts = [...c.artWalls.map((w) => w.shelfItem.id), c.centerpiece!.id];
    expect(paintings.every((id) => id.startsWith("painting-"))).toBe(true);
    expect(artifacts.every((id) => id.startsWith("artifact-"))).toBe(true);
    expect(new Set(artifacts).size).toBe(4);
  });

  it("falls back to the random pool for a culture with nothing curated", () => {
    const c = p.contentFor(floor, "greece");
    expect(c.artWalls[0].painting.id).not.toMatch(/^painting-/);
  });

  it("supplies the boiler room's objects, or placeholders without a collection", () => {
    expect(p.passageExhibits!().map((a) => a.id)).toEqual(["col-occult-3-pazuzu"]);
    expect(provider.passageExhibits!()).toHaveLength(14);
  });
});

describe("createCachedProvider — original-language shelves (§8.9)", () => {
  const own = (n: number): BookRef[] =>
    Array.from({ length: n }, (_, i) => ({ ...book(`grc-${i}`), language: "grc" }));
  const museumWith = (n: number) =>
    deriveMuseum(
      FLOORS,
      createCachedProvider(manifest, {
        originals: { generatedAt: "t", cultures: { greece: own(n) } },
      }),
    );
  const greekShelves = (n: number) =>
    museumWith(n)
      .floors.flatMap((f) => f.rooms)
      .find((r) => r.culture === "greece")!
      .artWalls.map((w) => w.shelf);

  it("gives one bookcase the culture's own works; the others stay Babel", () => {
    const [a, b, c] = greekShelves(12);
    expect(b.filter((x) => x.language === "grc")).toHaveLength(10);
    for (const s of [a, c]) expect(s.some((x) => x.language === "grc")).toBe(false);
  });

  it("tops a thin corpus up to a full shelf from the Babel pool", () => {
    const shelf = greekShelves(3)[ORIGINALS_SHELF];
    expect(shelf).toHaveLength(10);
    expect(shelf.filter((x) => x.language === "grc")).toHaveLength(3);
  });

  it("still never repeats a book anywhere", () => {
    const ids = museumWith(3)
      .floors.flatMap((f) => f.rooms)
      .flatMap((r) => r.artWalls.flatMap((w) => w.shelf.map((x) => x.id)));
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("createCachedProvider — featured/legible weighting (§8.5, B1)", () => {
  // download_count descending, so b-0 is the most "featured", b-399 the most obscure.
  const popular: CachedManifest = {
    generatedAt: "t",
    artByCulture: {},
    books: Array.from({ length: 600 }, (_, i) => ({ ...book(`b-${i}`), popularity: 600 - i })),
  };
  const top = new Set(
    [...popular.books]
      .sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0))
      .slice(0, 180)
      .map((b) => b.id),
  );
  const museum = deriveMuseum(FLOORS, createCachedProvider(popular));
  const shelves = museum.floors.flatMap((f) =>
    f.rooms.filter((r) => r.kind === "themed").flatMap((r) => r.artWalls.map((w) => w.shelf)),
  );

  it("still places every text exactly once (no repeats anywhere)", () => {
    const ids = shelves.flatMap((s) => s.map((b) => b.id));
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("gives every shelf at least one featured title (not all obscure)", () => {
    for (const shelf of shelves) {
      expect(shelf.some((b) => top.has(b.id))).toBe(true);
    }
  });
});
