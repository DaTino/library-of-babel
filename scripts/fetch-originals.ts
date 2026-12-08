/**
 * Original-language shelves (§8.9). For each culture in src/data/originals.ts,
 * fetch its works in their own language and script — Project Gutenberg,
 * Wikisource, the Perseus Digital Library (Greek and Latin TEI) and Aozora Bunko
 * (Japanese) — reduce each to plain text (paragraphs separated by blank lines,
 * verse lines kept), save it under public/content/originals/, and write
 * public/content/originals.json. Texts already saved are kept.
 *
 * Run with `npm run fetch:originals`; a full `npm run fetch:content` runs it too.
 */
import { mkdir, readdir, rm, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { BookRef, CultureId, SourceRef } from "../src/model/types";
import type { OriginalsManifest } from "../src/content/types";
import { ORIGINALS, type OriginalWork } from "../src/data/originals";
import { COMMONS_UA, sleep } from "./fetch-utils";

const OUT = "public/content";
const DIR = join(OUT, "originals");
const URL_BASE = "/content/originals";
const MANIFEST = join(OUT, "originals.json");
/** Cap each text (characters) — a shelf book, not a whole corpus. */
const MAX_CHARS = 1_200_000;
const RTL = new Set(["ar", "fa", "syc", "he"]);
const VERTICAL = new Set(["ja", "zh", "lzh"]);

/** Wikimedia rate-limits bursts (429); keep every API call ≥ 2 s apart. */
const API_GAP_MS = 2000;
let lastApiCall = 0;

async function get(url: string, tries = 6): Promise<Response> {
  const isApi = url.includes("/w/api.php");
  for (let i = 0; i < tries; i++) {
    if (isApi) {
      const wait = lastApiCall + API_GAP_MS - Date.now();
      if (wait > 0) await sleep(wait);
      lastApiCall = Date.now();
    }
    let status = 0;
    let retryAfter = 0;
    try {
      const res = await fetch(url, { headers: { "User-Agent": COMMONS_UA } });
      if (res.ok) return res;
      status = res.status;
      retryAfter = Number(res.headers.get("retry-after")) || 0;
      if (status === 404) throw new Error(`404 ${url}`);
    } catch (e) {
      if (String(e).includes("404")) throw e;
    }
    if (i === tries - 1) break;
    // Back off hard when throttled — honour Retry-After, else 20 s, 40 s, …
    const ms = status === 429 ? Math.max(retryAfter * 1000, 20_000 * (i + 1)) : 2500 * (i + 1);
    await sleep(ms);
  }
  throw new Error(`failed after ${tries} tries: ${url.slice(0, 90)}`);
}

// --- HTML → plain text ------------------------------------------------------------

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

export function htmlToText(html: string): string {
  return (
    html
      // drop furniture: scripts, styles, edit links, references, navigation boxes
      .replace(/<(script|style|sup|table)\b[\s\S]*?<\/\1>/gi, "")
      .replace(
        /<(div|span)[^>]*class="[^"]*(noprint|ws-noexport|mw-editsection|reference|navbox|header|footer)[^"]*"[\s\S]*?<\/\1>/gi,
        "",
      )
      // ruby annotations (Japanese): keep the base text only
      .replace(/<rt>[\s\S]*?<\/rt>|<rp>[\s\S]*?<\/rp>/gi, "")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|h[1-6]|li|dd|dt|blockquote|poem|tr)>/gi, "\n\n")
      .replace(/<[^>]+>/g, "")
      .replace(/&(#\d+|#x[0-9a-f]+|[a-z]+);/gi, (m, e: string) =>
        e[0] === "#"
          ? String.fromCodePoint(
              e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10),
            )
          : (ENTITIES[e.toLowerCase()] ?? m),
      )
      .replace(/[ \t]+\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim()
  );
}

/** Wikisource page furniture that survives HTML stripping: ← previous / next →
 *  links, "edit" (सम्पाद्यताम्) and contents (Efnisyfirlit, فهرست) markers. */
export function stripNavigation(text: string): string {
  return text
    .split("\n")
    .filter((line) => {
      const l = line.trim();
      if (!l) return true;
      if (/^[←→]+$/.test(l)) return false;
      if (l.length < 60 && (/^←/.test(l) || /→$/.test(l))) return false;
      return !/^(सम्पाद्यताम्|Efnisyfirlit|فهرست غزلیّات|edit|\[edit\])$/i.test(l);
    })
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// --- sources ----------------------------------------------------------------------------

function stripGutenberg(text: string): string {
  let body = text.replace(/\r\n/g, "\n");
  const start = body.search(/\*\*\* ?START OF/);
  if (start !== -1) body = body.slice(body.indexOf("\n", start) + 1);
  const end = body.search(/\*\*\* ?END OF/);
  if (end !== -1) body = body.slice(0, end);
  // Drop the volunteers' credit line at the top ("Produced by …").
  return body.replace(/^\s*(Produced by|E-text prepared by)[^\n]*(\n[^\n]+)*\n/i, "").trim();
}

async function fromGutenberg(id: number): Promise<{ text: string; url: string }> {
  // The cache mirror serves plain UTF-8 text for every ebook.
  const url = `https://www.gutenberg.org/cache/epub/${id}/pg${id}.txt`;
  const text = stripGutenberg(await (await get(url)).text());
  return { text, url: `https://www.gutenberg.org/ebooks/${id}` };
}

async function wikisourceParse(
  lang: string,
  page: string,
): Promise<{ html: string; title: string }> {
  const params = new URLSearchParams({
    action: "parse",
    format: "json",
    formatversion: "2",
    page,
    prop: "text",
    redirects: "1",
  });
  const d = await (await get(`https://${lang}.wikisource.org/w/api.php?${params}`)).json();
  if (!d.parse) throw new Error(`no page ${lang}:${page}`);
  return { html: d.parse.text as string, title: d.parse.title as string };
}

/** A Wikisource work: one page, or its chapter subpages in the order they're
 *  linked from the main page (capped). */
async function fromWikisource(
  w: NonNullable<OriginalWork["wikisource"]>,
): Promise<{ text: string; url: string }> {
  const { lang, page } = w;
  const main = await wikisourceParse(lang, page);
  const url = `https://${lang}.wikisource.org/wiki/${encodeURIComponent(main.title)}`;
  let parts = w.parts;
  if (!parts && w.subpages) {
    const prefix = `/wiki/${encodeURIComponent(main.title.replace(/ /g, "_"))}/`;
    const seen = new Set<string>();
    parts = [];
    for (const m of main.html.matchAll(/href="([^"#]+)"/g)) {
      const href = m[1];
      if (!href.startsWith(prefix)) continue;
      const title = decodeURIComponent(href.slice("/wiki/".length)).replace(/_/g, " ");
      if (!seen.has(title)) {
        seen.add(title);
        parts.push(title);
      }
    }
    parts = parts.slice(0, w.subpages === true ? 80 : w.subpages);
  }
  if (!parts?.length) return { text: htmlToText(main.html), url };
  const chunks: string[] = [];
  let total = 0;
  for (const p of parts) {
    if (total > MAX_CHARS) break;
    try {
      const sub = await wikisourceParse(lang, p);
      const body = htmlToText(sub.html);
      chunks.push(`${sub.title.split("/").pop()}\n\n${body}`);
      total += body.length;
    } catch (e) {
      console.warn(`      … skipped ${p}: ${(e as Error).message.slice(0, 80)}`);
    }
  }
  return { text: chunks.join("\n\n\n"), url };
}

/** A Perseus TEI edition (Greek or Latin): the newest Perseus file in the work's
 *  folder, its lines and paragraphs, notes dropped. */
async function fromPerseus(
  p: NonNullable<OriginalWork["perseus"]>,
): Promise<{ text: string; url: string }> {
  const repo = p.corpus === "greek" ? "canonical-greekLit" : "canonical-latinLit";
  const lang = p.corpus === "greek" ? "grc" : "lat";
  const listing = await (
    await get(`https://api.github.com/repos/PerseusDL/${repo}/contents/data/${p.work}`)
  ).json();
  const files = (listing as { name: string }[])
    .map((f) => f.name)
    .filter((n) => new RegExp(`perseus-${lang}\\d+\\.xml$`).test(n))
    .sort();
  const file = files.pop();
  if (!file) throw new Error(`no Perseus ${lang} edition in ${p.work}`);
  const xml = await (
    await get(`https://raw.githubusercontent.com/PerseusDL/${repo}/master/data/${p.work}/${file}`)
  ).text();
  // The XML's own line breaks mean nothing — structure comes from the tags.
  const body = xml.slice(xml.search(/<body[\s>]/)).replace(/\s+/g, " ");
  const text = body
    .replace(/<(note|bibl|head type="note"|teiHeader)\b[\s\S]*?<\/\1>/g, "")
    .replace(/<l\b[^>]*>/g, "")
    .replace(/<\/l>/g, "\n")
    .replace(/<lb\s*\/>/g, "\n")
    .replace(/<\/(p|sp|div\d?|div|lg)>/g, "\n\n")
    .replace(/<speaker>([\s\S]*?)<\/speaker>/g, "$1\n")
    .replace(/<[^>]+>/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return { text, url: `https://github.com/PerseusDL/${repo}/blob/master/data/${p.work}/${file}` };
}

/** Aozora Bunko XHTML (Shift_JIS): the main text, ruby reduced to base text. */
async function fromAozora(url: string): Promise<{ text: string; url: string }> {
  const buf = await (await get(url)).arrayBuffer();
  const html = new TextDecoder("shift_jis").decode(buf);
  const start = html.search(/<div class="main_text">/);
  const end = html.search(/<div class="bibliographical_information">/);
  const main = html.slice(start === -1 ? 0 : start, end === -1 ? undefined : end);
  return { text: htmlToText(main), url };
}

/** Earlier Egyptian sentences from the Thesaurus Linguae Aegyptiae (CC BY-SA
 *  4.0): hieroglyphs (Unicode) over transliteration, oldest first, for the
 *  sentences dated within [from, to) (years, negative = BC). The release is of
 *  single sentences, not whole texts, so a volume gathers a period's. */
const TLA_URL =
  "https://huggingface.co/datasets/thesaurus-linguae-aegyptiae/tla-Earlier_Egyptian_original-v18-premium/resolve/main/train.jsonl";
let tlaRows: { hieroglyphs: string; transliteration: string; mid: number }[] | null = null;

async function fromTla(
  t: NonNullable<OriginalWork["tla"]>,
): Promise<{ text: string; url: string }> {
  if (!tlaRows) {
    const lines = (await (await get(TLA_URL)).text()).split("\n").filter(Boolean);
    tlaRows = lines.map((l) => {
      const r = JSON.parse(l);
      return {
        hieroglyphs: String(r.hieroglyphs ?? "").trim(),
        // Egyptological yod (ꞽ, U+A7BD) is missing from most fonts; ỉ is the
        // customary stand-in.
        transliteration: String(r.transliteration ?? "")
          .trim()
          .replace(/ꞽ/g, "ỉ")
          .replace(/Ꞽ/g, "Ỉ"),
        mid: (Number(r.dateNotBefore) + Number(r.dateNotAfter)) / 2,
      };
    });
  }
  const rows = tlaRows
    .filter((r) => r.hieroglyphs && r.mid >= t.from && r.mid < t.to)
    .sort((a, b) => a.mid - b.mid);
  const text = rows.map((r) => `${r.hieroglyphs}\n${r.transliteration}`).join("\n\n");
  return {
    text,
    url: "https://huggingface.co/datasets/thesaurus-linguae-aegyptiae/tla-Earlier_Egyptian_original-v18-premium",
  };
}

// --- the fetch ----------------------------------------------------------------------------

const slug = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);

async function exists(path: string): Promise<boolean> {
  try {
    return (await stat(path)).size > 0;
  } catch {
    return false;
  }
}

function sourceOf(w: OriginalWork, url: string): SourceRef {
  if (w.gutenberg) return { provider: "Project Gutenberg", providerUrl: url, license: "PD" };
  if (w.perseus)
    return {
      provider: "Perseus Digital Library",
      providerUrl: url,
      license: "CC-BY-SA",
      attributionText: "Perseus Digital Library, Tufts University (CC BY-SA 4.0)",
    };
  if (w.aozora)
    return {
      provider: "Aozora Bunko (青空文庫)",
      providerUrl: url,
      license: "PD",
      attributionText: "青空文庫",
    };
  if (w.tla)
    return {
      provider: "Thesaurus Linguae Aegyptiae",
      providerUrl: url,
      license: "CC-BY-SA",
      attributionText: "Thesaurus Linguae Aegyptiae, Berlin-Brandenburg Academy (CC BY-SA 4.0)",
    };
  return {
    provider: `Wikisource (${w.wikisource!.lang})`,
    providerUrl: url,
    license: "CC-BY-SA",
    attributionText: "Wikisource contributors (CC BY-SA 4.0); the text itself is public domain",
  };
}

async function fetchWork(w: OriginalWork, name: string): Promise<BookRef | null> {
  const file = `${name}.txt`;
  const dest = join(DIR, file);
  let url = "";
  try {
    if (!(await exists(dest))) {
      const got = w.gutenberg
        ? await fromGutenberg(w.gutenberg)
        : w.perseus
          ? await fromPerseus(w.perseus)
          : w.aozora
            ? await fromAozora(w.aozora)
            : w.tla
              ? await fromTla(w.tla)
              : await fromWikisource(w.wikisource!);
      url = got.url;
      const text = (w.wikisource ? stripNavigation(got.text) : got.text).slice(0, MAX_CHARS);
      if (text.length < 400) throw new Error(`only ${text.length} characters`);
      await writeFile(dest, text);
    } else {
      url = w.gutenberg
        ? `https://www.gutenberg.org/ebooks/${w.gutenberg}`
        : w.tla
          ? TLA_URL.replace(/\/resolve\/main\/train\.jsonl$/, "")
          : w.aozora
            ? w.aozora
            : w.wikisource
              ? `https://${w.wikisource.lang}.wikisource.org/wiki/${encodeURIComponent(w.wikisource.page)}`
              : `https://github.com/PerseusDL/${w.perseus!.corpus === "greek" ? "canonical-greekLit" : "canonical-latinLit"}/tree/master/data/${w.perseus!.work}`;
    }
  } catch (e) {
    console.warn(`    ✗ ${w.title}: ${(e as Error).message}`);
    return null;
  }
  const base = w.language.split("-")[0];
  console.log(`    ✓ ${w.title}`);
  return {
    id: `orig-${name}`,
    title: w.title,
    author: w.author,
    language: w.language,
    direction: RTL.has(base) ? "rtl" : undefined,
    vertical: VERTICAL.has(base) || undefined,
    lineBreaks: w.verse || undefined,
    gloss: w.gloss,
    readUrl: `${URL_BASE}/${file}`,
    externalUrl: url,
    source: sourceOf(w, url),
  };
}

/** Fetch every shelf and write originals.json. Returns the number of works. */
export async function fetchOriginals(): Promise<number> {
  await mkdir(DIR, { recursive: true });
  const keep = new Set<string>();
  const manifest: OriginalsManifest = { generatedAt: new Date().toISOString(), cultures: {} };
  let total = 0;
  for (const culture of Object.keys(ORIGINALS) as CultureId[]) {
    const works = ORIGINALS[culture].works;
    if (!works.length) continue;
    console.log(`  ${culture}`);
    const books: BookRef[] = [];
    for (const [i, w] of works.entries()) {
      const name = `${culture.replace(/_/g, "-")}-${i + 1}-${slug(w.gloss ?? w.title) || "work"}`;
      keep.add(`${name}.txt`);
      const book = await fetchWork(w, name);
      if (book) books.push(book);
      await sleep(300);
    }
    manifest.cultures[culture] = books;
    total += books.length;
    await writeFile(MANIFEST, JSON.stringify(manifest, null, 2));
  }
  for (const f of await readdir(DIR)) if (!keep.has(f)) await rm(join(DIR, f), { force: true });
  await writeFile(MANIFEST, JSON.stringify(manifest, null, 2));
  console.log(`Original-language shelves: ${total} works → ${MANIFEST}`);
  return total;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  fetchOriginals().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
