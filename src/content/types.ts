import type { Artwork, BookRef, CultureId, ExhibitCategoryId, MusicTrack } from "../model/types";

/** Each culture's own literature in the original (§8.9), written by
 *  `scripts/fetch-originals.ts` to public/content/originals.json — one shelf's
 *  worth per room. */
export interface OriginalsManifest {
  generatedAt: string;
  cultures: Partial<Record<CultureId, BookRef[]>>;
}

/** The hand-picked collection (§8.8), written by `scripts/fetch-collection.ts` to
 *  public/content/collection.json: paintings and artifacts per culture, plus the
 *  boiler room's occult objects (§2.8). */
export interface CollectionManifest {
  generatedAt: string;
  paintings: Partial<Record<CultureId, Artwork[]>>;
  artifacts: Partial<Record<CultureId, Artwork[]>>;
  occult: Artwork[];
}

/** The downloaded soundtrack (§8.7), written by `scripts/fetch-music.ts` to
 *  public/content/music.json: the house playlist and one per culture. */
export interface MusicManifest {
  generatedAt: string;
  house: MusicTrack[];
  cultures: Partial<Record<CultureId, MusicTrack[]>>;
}

/** One hallway category's candidate pools (§9.1): illustrated plates for the
 *  walls, specimen photographs for the display cases. */
export interface ExhibitPool {
  plates: Artwork[];
  specimens: Artwork[];
}

/** The build-time cache written by `scripts/fetch-content.ts` (§8). */
export interface CachedManifest {
  generatedAt: string;
  /** Per-culture art candidate pools (§9, algorithmic per-room selection). */
  artByCulture: Partial<Record<CultureId, Artwork[]>>;
  /** One global book pool, sampled per shelf (§8.5). */
  books: BookRef[];
  /** Per-category hallway exhibit pools (§9.1). Absent in pre-hallway caches. */
  exhibitsByCategory?: Partial<Record<ExhibitCategoryId, ExhibitPool>>;
}
