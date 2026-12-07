/**
 * Collection fetcher (§8.8). For every hand-picked painting and artifact in
 * src/data/collection.ts — and the boiler room's occult objects (§2.8) — it
 * looks the file up on Wikimedia Commons, re-checks its license (CC0 / PD /
 * CC BY / CC BY-SA only, §8.4), downloads two standard thumbnail sizes (1280 px
 * for the viewer, 960 px for the walls and cases) into public/content/collection/,
 * and writes public/content/collection.json. Files already downloaded are kept,
 * so a re-run only fetches what's missing or newly picked.
 *
 * Run on its own with `npm run fetch:collection`; a full `npm run fetch:content`
 * runs it too. Output is git-ignored like the rest of public/content/.
 */
import { mkdir, readdir, rm, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { Artwork, CultureId, License } from "../src/model/types";
import type { CollectionManifest } from "../src/content/types";
import { COLLECTIONS, OCCULT_OBJECTS, type CollectionPick } from "../src/data/collection";
import {
  COMMONS_OK,
  commonsAttribution,
  commonsDownload,
  commonsJSON,
  commonsThumb,
  normalizeLicense,
  stripHtml,
} from "./fetch-utils";

const OUT = "public/content";
const DIR = join(OUT, "collection");
const URL_BASE = "/content/collection";
const MANIFEST = join(OUT, "collection.json");
const VIEWER_PX = 1280;
const WALL_PX = 960;

interface CommonsImage {
  pageUrl: string;
  url: string;
  width: number;
  thumbUrl?: string;
  license: string;
  artist?: string;
  credit?: string;
  user?: string;
}

/** Look up Commons file pages, 20 per call. */
async function lookup(titles: string[]): Promise<Map<string, CommonsImage>> {
  const out = new Map<string, CommonsImage>();
  for (let i = 0; i < titles.length; i += 20) {
    const batch = titles.slice(i, i + 20);
    const params = new URLSearchParams({
      action: "query",
      format: "json",
      formatversion: "2",
      titles: batch.join("|"),
      prop: "imageinfo",
      iiprop: "url|size|user|extmetadata",
      iiurlwidth: String(VIEWER_PX),
      iiextmetadatafilter: "LicenseShortName|Artist|Credit",
    });
    const data = await commonsJSON(params);
    const asked = new Map<string, string>(batch.map((t) => [t, t]));
    for (const n of data?.query?.normalized ?? []) asked.set(n.to, n.from);
    for (const page of data?.query?.pages ?? []) {
      const ii = page.imageinfo?.[0];
      if (page.missing || !ii) continue;
      const m = ii.extmetadata ?? {};
      out.set(asked.get(page.title) ?? page.title, {
        pageUrl: (ii.descriptionurl ?? "").split("?")[0],
        url: ii.url ?? "",
        width: ii.width ?? 0,
        thumbUrl: ii.thumburl,
        license: stripHtml(m.LicenseShortName?.value) ?? "",
        artist: stripHtml(m.Artist?.value),
        credit: stripHtml(m.Credit?.value),
        user: ii.user,
      });
    }
  }
  return out;
}

const slug = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);

async function exists(path: string): Promise<boolean> {
  try {
    return (await stat(path)).size > 0;
  } catch {
    return false;
  }
}

/** Download one pick's two sizes (or reuse them) and describe it as an Artwork. */
async function fetchPick(
  pick: CollectionPick,
  info: CommonsImage | undefined,
  name: string,
  culture?: CultureId,
): Promise<Artwork | null> {
  if (!info) {
    console.warn(`    ✗ not on Commons: ${pick.file}`);
    return null;
  }
  if (!COMMONS_OK.test(info.license)) {
    console.warn(`    ✗ license not open (${info.license || "none"}): ${pick.file}`);
    return null;
  }
  const full = `${name}.jpg`;
  const wall = `${name}-wall.jpg`;
  try {
    for (const [file, px] of [
      [full, VIEWER_PX],
      [wall, WALL_PX],
    ] as const) {
      if (await exists(join(DIR, file))) continue;
      await commonsDownload(commonsThumb(info.url, info.width, info.thumbUrl, px), join(DIR, file));
    }
  } catch (e) {
    console.warn(`    ✗ download failed (${(e as Error).message}): ${pick.file}`);
    return null;
  }
  console.log(`    ✓ ${pick.title} [${info.license}]`);
  return {
    id: `col-${name}`,
    title: pick.title,
    creator: pick.creator,
    date: pick.date,
    culture,
    imageUrl: `${URL_BASE}/${full}`,
    thumbUrl: `${URL_BASE}/${wall}`,
    source: {
      provider: "Wikimedia Commons",
      providerUrl:
        info.pageUrl || `https://commons.wikimedia.org/wiki/${encodeURIComponent(pick.file)}`,
      license: normalizeLicense(info.license) as License,
      attributionText: commonsAttribution(info.artist, info.credit, info.user),
      rightsNote: info.license || undefined,
    },
  };
}

async function fetchList(
  key: string,
  picks: CollectionPick[],
  info: Map<string, CommonsImage>,
  keep: Set<string>,
  culture?: CultureId,
): Promise<Artwork[]> {
  const out: Artwork[] = [];
  for (const [i, pick] of picks.entries()) {
    const name = `${key}-${i + 1}-${slug(pick.title)}`;
    keep.add(`${name}.jpg`);
    keep.add(`${name}-wall.jpg`);
    const art = await fetchPick(pick, info.get(pick.file), name, culture);
    if (art) out.push(art);
  }
  return out;
}

/** Fetch the whole collection and write collection.json. Returns the item count. */
export async function fetchCollection(): Promise<number> {
  await mkdir(DIR, { recursive: true });
  const cultures = Object.keys(COLLECTIONS) as CultureId[];
  const all = [
    ...cultures.flatMap((c) => [...COLLECTIONS[c].paintings, ...COLLECTIONS[c].artifacts]),
    ...OCCULT_OBJECTS,
  ];
  console.log(`Checking ${all.length} collection images on Wikimedia Commons…`);
  const info = await lookup([...new Set(all.map((p) => p.file))]);

  const keep = new Set<string>();
  const manifest: CollectionManifest = {
    generatedAt: new Date().toISOString(),
    paintings: {},
    artifacts: {},
    occult: [],
  };
  for (const c of cultures) {
    console.log(`  ${c}`);
    const key = c.replace(/_/g, "-");
    manifest.paintings[c] = await fetchList(`${key}-p`, COLLECTIONS[c].paintings, info, keep, c);
    manifest.artifacts[c] = await fetchList(`${key}-a`, COLLECTIONS[c].artifacts, info, keep, c);
  }
  console.log("  the boiler room");
  manifest.occult = await fetchList("occult", OCCULT_OBJECTS, info, keep);

  // Drop files from picks that have since been removed or renamed.
  for (const f of await readdir(DIR)) {
    if (!keep.has(f)) await rm(join(DIR, f), { force: true });
  }
  await writeFile(MANIFEST, JSON.stringify(manifest, null, 2));
  const n =
    Object.values(manifest.paintings).reduce((s, a) => s + (a?.length ?? 0), 0) +
    Object.values(manifest.artifacts).reduce((s, a) => s + (a?.length ?? 0), 0) +
    manifest.occult.length;
  console.log(`Collection: ${n} of ${all.length} images → ${MANIFEST}`);
  return n;
}

// Run directly: `npm run fetch:collection`.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  fetchCollection().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
