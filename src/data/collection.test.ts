import { describe, expect, it } from "vitest";
import { FLOORS } from "../config/layout";
import type { CultureId } from "../model/types";
import { COLLECTIONS, OCCULT_OBJECTS } from "./collection";
import { ORIGINALS } from "./originals";
import { OCCULT_SLOTS } from "../geometry/passage";

const cultures = FLOORS.flatMap((f) => f.ring) as CultureId[];

describe("the hand-picked collection (§8.8)", () => {
  it("has paintings and artifacts for every room — enough to vary per visit", () => {
    for (const c of cultures) {
      expect(COLLECTIONS[c].paintings.length, c).toBeGreaterThanOrEqual(5);
      expect(COLLECTIONS[c].artifacts.length, c).toBeGreaterThanOrEqual(5);
    }
  });

  it("names Commons file pages, each once, with a title", () => {
    const all = [
      ...cultures.flatMap((c) => [...COLLECTIONS[c].paintings, ...COLLECTIONS[c].artifacts]),
      ...OCCULT_OBJECTS,
    ];
    for (const p of all) {
      expect(p.file, p.title).toMatch(/^File:.+\.(jpe?g|png|tiff?|webp)$/i);
      expect(p.title.trim().length).toBeGreaterThan(0);
    }
    expect(new Set(all.map((p) => p.file)).size).toBe(all.length);
  });

  it("has a slot in the boiler room for every occult object, and vice versa", () => {
    const items = OCCULT_SLOTS.map((s) => s.item).sort((a, b) => a - b);
    expect(new Set(items).size).toBe(items.length);
    expect(items).toEqual(OCCULT_OBJECTS.map((_, i) => i + 1));
  });
});

describe("the original-language shelves (§8.9)", () => {
  it("gives every work exactly one source, a gloss and a language", () => {
    for (const c of cultures) {
      for (const w of ORIGINALS[c].works) {
        const sources = [w.gutenberg, w.wikisource, w.perseus, w.aozora, w.tla].filter(
          (s) => s !== undefined,
        );
        expect(sources, `${c}: ${w.title}`).toHaveLength(1);
        expect(w.gloss.trim().length).toBeGreaterThan(0);
        expect(w.language).toMatch(/^[a-z]{2,3}(-[A-Za-z]+)?$/);
      }
    }
  });

  it("explains each shelf, including the ones still empty", () => {
    for (const c of cultures) expect(ORIGINALS[c].note.length, c).toBeGreaterThan(20);
  });
});
