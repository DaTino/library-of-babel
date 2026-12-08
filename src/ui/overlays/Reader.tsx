import { useEffect, useMemo, useRef, useState, type WheelEvent } from "react";
import type { BookRef } from "../../model/types";
import { useMuseumStore } from "../../state/store";
import { Attribution } from "./Attribution";
import { loremChapters } from "./loremText";

const CHUNK = 150; // paragraphs rendered per "Continue reading" (lazy load, §7.2)

/** Clean typographic reader (§7.2). Loads the full cached text when present
 *  (Phase 4), lazily by chunk; falls back to placeholder filler otherwise.
 *  Scroll position is kept in session state. Original-language works (§8.9)
 *  are tagged with their language and direction, keep their verse lines, and —
 *  for Chinese and Japanese — can be read top-to-bottom, right to left. */
export function Reader({ book, onClose }: { book: BookRef; onClose: () => void }) {
  const [dark, setDark] = useState(true);
  const [vertical, setVertical] = useState(!!book.vertical);
  const [text, setText] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [visible, setVisible] = useState(CHUNK);
  const scrollRef = useRef<HTMLDivElement>(null);
  const setReadingPosition = useMuseumStore((s) => s.setReadingPosition);

  useEffect(() => {
    setVisible(CHUNK);
    setVertical(!!book.vertical);
    if (!book.readUrl) {
      setText(null);
      setStatus("idle");
      return;
    }
    let cancelled = false;
    setStatus("loading");
    fetch(book.readUrl)
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.text();
      })
      .then((t) => {
        if (!cancelled) {
          setText(t);
          setStatus("idle");
        }
      })
      .catch(() => {
        if (!cancelled) {
          setText(null);
          setStatus("error");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [book.readUrl, book.vertical]);

  const paragraphs = useMemo(() => {
    if (text) {
      return text
        .split(/\n\s*\n/)
        .map((p) =>
          book.lineBreaks
            ? p
                .split("\n")
                .map((l) => l.replace(/\s+/g, " ").trim())
                .filter(Boolean)
                .join("\n")
            : p.replace(/\s+/g, " ").trim(),
        )
        .filter(Boolean);
    }
    return loremChapters(book.id);
  }, [text, book.id, book.lineBreaks]);

  // Reading position: scrollTop, or how far left we've read in vertical mode.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const saved = useMuseumStore.getState().readingPositions[book.id] ?? 0;
    if (vertical) el.scrollLeft = -saved;
    else el.scrollTop = saved;
  }, [book.id, paragraphs.length, vertical]);

  const onScroll = () => {
    const el = scrollRef.current;
    if (el) setReadingPosition(book.id, vertical ? -el.scrollLeft : el.scrollTop);
  };

  // Vertical lines run right to left, so a mouse wheel should move sideways.
  const onWheel = (e: WheelEvent<HTMLDivElement>) => {
    if (!vertical || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    e.currentTarget.scrollLeft -= e.deltaY;
  };

  const canVertical =
    book.language === "ja" || book.language.startsWith("zh") || book.language === "lzh";

  return (
    <div className={`overlay overlay--reader ${dark ? "reader--dark" : "reader--light"}`}>
      <div className="reader__bar">
        <span className="reader__crumb">
          {book.title}
          {book.author ? ` · ${book.author}` : ""}
        </span>
        <div className="reader__actions">
          {canVertical && (
            <button onClick={() => setVertical((v) => !v)}>
              {vertical ? "Horizontal" : "Vertical"}
            </button>
          )}
          <button onClick={() => setDark((d) => !d)}>{dark ? "Light" : "Dark"}</button>
          {book.externalUrl && (
            <a href={book.externalUrl} target="_blank" rel="noopener noreferrer">
              Read at source ↗
            </a>
          )}
          <button className="overlay__close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
      </div>
      <div
        className={`reader__scroll${vertical ? " reader__scroll--vertical" : ""}`}
        ref={scrollRef}
        onScroll={onScroll}
        onWheel={onWheel}
      >
        <article
          className={`reader__page${vertical ? " reader__page--vertical" : ""}${
            book.lineBreaks ? " reader__page--lines" : ""
          }`}
          lang={book.language}
          dir={book.direction ?? "auto"}
        >
          <h1>{book.title}</h1>
          {book.author && <p className="reader__author">{book.author}</p>}
          {book.gloss && (
            <p className="reader__gloss" lang="en" dir="ltr">
              {book.gloss}
            </p>
          )}
          {status === "loading" && <p className="reader__note">Loading the full text…</p>}
          {status === "error" && (
            <p className="reader__note">Couldn't load the text; showing a placeholder.</p>
          )}
          {!text && status === "idle" && (
            <p className="reader__note">
              Placeholder text — run <code>npm run fetch:content</code> for the full work (§7.2).
            </p>
          )}
          {paragraphs.slice(0, visible).map((para, i) => {
            // Egyptian volumes pair each sentence's hieroglyphs (first line)
            // with its transliteration; the glyphs get room to be read.
            if (book.language !== "egy") return <p key={i}>{para}</p>;
            const [glyphs, ...rest] = para.split("\n");
            return (
              <p key={i}>
                <span className="reader__glyphs">{glyphs}</span>
                {rest.length > 0 && `\n${rest.join("\n")}`}
              </p>
            );
          })}
          {visible < paragraphs.length && (
            <button className="reader__more" onClick={() => setVisible((v) => v + CHUNK)}>
              Continue reading · {paragraphs.length - visible} more
            </button>
          )}
          <Attribution source={book.source} />
        </article>
      </div>
    </div>
  );
}
