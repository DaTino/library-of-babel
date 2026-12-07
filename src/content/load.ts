import type { ContentProvider } from "../model/deriveMuseum";
import { createCachedProvider } from "./provider";
import type { CachedManifest, CollectionManifest, MusicManifest, OriginalsManifest } from "./types";

/** The downloaded soundtrack (`public/content/music.json`, §8.7), if fetched. */
export async function loadSoundtrack(): Promise<MusicManifest | null> {
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}content/music.json`, {
      cache: "no-cache",
    });
    if (!res.ok) return null;
    const m = (await res.json()) as MusicManifest;
    return m && Array.isArray(m.house) ? m : null;
  } catch {
    return null;
  }
}

/**
 * Try to load the build-time caches (§8): the main manifest (random art pools,
 * the global book pool, hallway exhibits), the hand-picked collection (§8.8) and
 * the original-language shelves (§8.9). Returns a cached content provider when
 * any of them is present, otherwise null so the app keeps the placeholders.
 */
export async function loadCachedContent(): Promise<ContentProvider | null> {
  const [manifest, collection, originals] = await Promise.all([
    loadJSON<CachedManifest>("content/manifest.json"),
    loadJSON<CollectionManifest>("content/collection.json"),
    loadJSON<OriginalsManifest>("content/originals.json"),
  ]);
  const hasArt = Object.values(manifest?.artByCulture ?? {}).some((a) => a && a.length > 0);
  const hasBooks = (manifest?.books?.length ?? 0) > 0;
  if (!hasArt && !hasBooks && !collection && !originals) return null;
  return createCachedProvider(
    {
      generatedAt: manifest?.generatedAt ?? "",
      artByCulture: manifest?.artByCulture ?? {},
      books: manifest?.books ?? [],
      exhibitsByCategory: manifest?.exhibitsByCategory,
    },
    {
      collection: collection && typeof collection.paintings === "object" ? collection : null,
      originals: originals && typeof originals.cultures === "object" ? originals : null,
    },
  );
}

/** A JSON file from the build-time cache, or null if it's missing or not JSON
 *  (the dev server answers unknown paths with index.html). */
async function loadJSON<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}${path}`, { cache: "no-cache" });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}
