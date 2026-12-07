import type { ContentProvider } from "../model/deriveMuseum";
import type { Artwork, BookRef, CultureId } from "../model/types";
import { FLOORS } from "../config/layout";
import { ATRIUM_THEME, CULTURE_THEMES } from "../data/themes";
import { LOREM_BOOKS, PLACEHOLDER_OCCULT, placeholderArtwork } from "../data/placeholder";
import { CASES_PER_HALLWAY, PLATES_PER_HALLWAY, arrangeExhibits } from "../data/exhibits";
import { sample } from "./seededRandom";
import type { CachedManifest, CollectionManifest, OriginalsManifest } from "./types";

// Reshuffle the Library each visit (§5/§8.5): a per-load salt mixed into seeds.
const SESSION_SALT = Math.random().toString(36).slice(2);
const ART_PER_ROOM = 7; // 3 paintings + 3 shelf artifacts + 1 centerpiece
const BOOKS_PER_SHELF = 10;
const FEATURED_FRACTION = 0.3; // top 30% by download count = the "legible/canonical" tier (§8.5)
const FEATURED_PER_SHELF = 3; // give every shelf a few recognizable titles, not all obscure
/** Which of a room's three bookcases holds its own literature (§8.9). */
export const ORIGINALS_SHELF = 1;

/** The optional caches layered on the main one: the hand-picked collection
 *  (§8.8) and each culture's literature in the original (§8.9). */
export interface ProviderExtras {
  collection?: CollectionManifest | null;
  originals?: OriginalsManifest | null;
}

/**
 * Content provider backed by the build-time caches (§8). Each room's walls get
 * paintings and its cases artifacts from the hand-picked collection (§8.8), a
 * few drawn per visit; anything missing falls back to the culture's random pool
 * (§9) and then to placeholders. One bookcase per room holds the culture's own
 * literature in the original (§8.9); the rest are dealt from the single global
 * pool (§8.5) so each text appears on exactly one shelf — no repeats anywhere.
 */
export function createCachedProvider(
  manifest: CachedManifest,
  extras: ProviderExtras = {},
): ContentProvider {
  const pool = manifest.books.length > 0 ? manifest.books : LOREM_BOOKS;
  const originals = extras.originals?.cultures ?? {};
  const collection = extras.collection;
  // Every shelf is dealt from the global pool (no repeats anywhere); a room's
  // own-literature shelf then lays its works over the start of that deal, so a
  // thin corpus is topped up with Babel books rather than left half empty.
  const shelfBooks = dealShelves(pool);

  return {
    themeFor: (culture) => CULTURE_THEMES[culture],
    atriumTheme: () => ATRIUM_THEME,
    contentFor: (floor, culture) => {
      const seed = `${floor.id}:${culture}`;
      const fallback = pickArt(manifest.artByCulture?.[culture] ?? [], culture, floor.id);
      const paintings = draw(collection?.paintings?.[culture], `${seed}:paintings`, 3);
      const artifacts = draw(collection?.artifacts?.[culture], `${seed}:artifacts`, 4);
      const own = originals[culture] ?? [];
      const artWalls = [0, 1, 2].map((k) => {
        const dealt = shelfBooks.get(`${floor.id}:${culture}:${k}`) ?? [];
        if (k !== ORIGINALS_SHELF || own.length === 0) {
          return {
            painting: paintings[k] ?? fallback[k],
            shelfItem: artifacts[k] ?? fallback[3 + k],
            shelf: dealt,
          };
        }
        const mine = sample(
          own,
          `${seed}:own:${SESSION_SALT}`,
          Math.min(BOOKS_PER_SHELF, own.length),
        );
        return {
          painting: paintings[k] ?? fallback[k],
          shelfItem: artifacts[k] ?? fallback[3 + k],
          shelf: [...mine, ...dealt.slice(0, BOOKS_PER_SHELF - mine.length)],
        };
      });
      return { artWalls, centerpiece: artifacts[3] ?? fallback[ART_PER_ROOM - 1] };
    },
    passageExhibits: () => (collection?.occult?.length ? collection.occult : PLACEHOLDER_OCCULT),
    // Each hallway hangs its own category (no repeats across the tower); which
    // plates/specimens from that category's pool appear varies per visit (§9.1).
    exhibitsFor: (_floor, hallwayId, category) => {
      const pool = manifest.exhibitsByCategory?.[category];
      const plates = pool?.plates ?? [];
      const specimens = pool?.specimens ?? [];
      // Distinct draws (no cycling), with a little extra of each type so a short
      // pool can lend to the other.
      const draw = <T>(items: T[], tag: string, n: number) =>
        sample(items, `${hallwayId}:${tag}:${SESSION_SALT}`, Math.min(n, items.length));
      return arrangeExhibits(
        hallwayId,
        category,
        draw(plates, "plates", PLATES_PER_HALLWAY + 2),
        draw(specimens, "specimens", CASES_PER_HALLWAY + 2),
      );
    },
  };
}

/** Per-visit draw of up to n distinct items from a curated pool (§8.8). */
function draw<T>(items: T[] | undefined, seed: string, n: number): T[] {
  return items?.length ? sample(items, `${seed}:${SESSION_SALT}`, Math.min(n, items.length)) : [];
}

/** Every shelf id across the whole tower, in a stable floor→culture→wall order. */
function orderedShelfIds(): string[] {
  const ids: string[] = [];
  for (const floor of [...FLOORS].sort((a, b) => a.level - b.level))
    for (const culture of floor.ring)
      for (let k = 0; k < 3; k++) ids.push(`${floor.id}:${culture}:${k}`);
  return ids;
}

/**
 * Globally unique book placement (Phase 6) with a featured/legible weighting
 * (§8.5). The pool is split by source popularity (Gutenberg download count) into
 * a "featured" tier and the long tail; every shelf is then dealt a few featured
 * titles plus the rest from the tail. Because featured and tail are disjoint and
 * each book is consumed at most once, no text is ever repeated within or across
 * rooms — but shelves are no longer all-obscure. Falls back to a plain unique
 * deal when the cache carries no popularity signal (e.g. a pre-B1 cache).
 */
function dealShelves(pool: BookRef[]): Map<string, BookRef[]> {
  const shelfIds = orderedShelfIds();
  const map = new Map<string, BookRef[]>();

  if (!pool.some((b) => (b.popularity ?? 0) > 0)) {
    const shuffled = sample(pool, `books:${SESSION_SALT}`, pool.length);
    shelfIds.forEach((id, i) =>
      map.set(id, shuffled.slice(i * BOOKS_PER_SHELF, i * BOOKS_PER_SHELF + BOOKS_PER_SHELF)),
    );
    return map;
  }

  const ranked = [...pool].sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0));
  const cut = Math.round(ranked.length * FEATURED_FRACTION);
  // Shuffle within each tier so *which* featured/tail books appear varies per
  // visit, while the tier split (legibility) stays stable.
  const featured = sample(ranked.slice(0, cut), `featured:${SESSION_SALT}`, cut);
  const tail = sample(ranked.slice(cut), `tail:${SESSION_SALT}`, ranked.length - cut);

  let fi = 0;
  let ti = 0;
  for (const id of shelfIds) {
    const shelf: BookRef[] = [];
    while (shelf.length < FEATURED_PER_SHELF && fi < featured.length) shelf.push(featured[fi++]);
    while (shelf.length < BOOKS_PER_SHELF && ti < tail.length) shelf.push(tail[ti++]);
    while (shelf.length < BOOKS_PER_SHELF && fi < featured.length) shelf.push(featured[fi++]);
    // Shuffle within the shelf so featured spines aren't always in the same spot.
    map.set(id, sample(shelf, `shelf:${id}:${SESSION_SALT}`, shelf.length));
  }
  return map;
}

function pickArt(candidates: Artwork[], culture: CultureId, floorId: string): Artwork[] {
  if (candidates.length === 0) {
    return Array.from({ length: ART_PER_ROOM }, (_, i) =>
      placeholderArtwork(`${floorId}:${culture}:fallback-${i}`, `Untitled — ${culture}`, culture),
    );
  }
  return sample(candidates, `${floorId}:${culture}:art:${SESSION_SALT}`, ART_PER_ROOM);
}
