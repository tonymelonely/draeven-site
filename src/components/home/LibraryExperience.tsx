"use client";

import dynamic from "next/dynamic";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useThreePreference } from "@/components/chrome/ThreeProvider";
import { LibraryFallback } from "./LibraryFallback";
import { buildLibraryBooks, chapterIndices } from "./library/catalog";
import type { HighlightedChapter } from "./libraryHighlight";
import type { ThemePalette } from "./library/types";

const LibraryScene = dynamic(
  () => import("./library/Scene").then((m) => m.LibraryScene),
  { ssr: false, loading: () => null }
);

type Copy = {
  eyebrow: string;
  headline: string;
  lead: string;
  ctaQuick: string;
  ctaDocs: string;
};

function readTheme(): ThemePalette {
  const styles = getComputedStyle(document.documentElement);
  const paper = styles.getPropertyValue("--color-paper").trim() || "#07090c";
  const ink = styles.getPropertyValue("--color-ink").trim() || "#e8eef5";
  const accent = styles.getPropertyValue("--color-accent").trim() || "#2ec4b6";
  const accentBright =
    styles.getPropertyValue("--color-accent-bright").trim() || "#5eead4";
  const wood = styles.getPropertyValue("--color-paper-deep").trim() || "#121820";
  const themeName = document.documentElement.dataset.theme || "green";
  const dark = !["white"].includes(themeName);
  return { accent, accentBright, paper, ink, wood, dark };
}

/**
 * Desktop home: fills the viewport under the header (no page scroll).
 * Wheel zooms the shelf and cycles books — never scrolls the document.
 */
export function LibraryExperience({
  copy,
  chapters,
}: {
  copy: Copy;
  chapters: HighlightedChapter[];
}) {
  const t = useTranslations("home.library");
  const { enabled, ready } = useThreePreference();

  const [theme, setTheme] = useState<ThemePalette>({
    accent: "#2ec4b6",
    accentBright: "#5eead4",
    paper: "#07090c",
    ink: "#e8eef5",
    wood: "#121820",
    dark: true,
  });
  const [zoom, setZoom] = useState(0);
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const wheelLock = useRef(0);
  const openRef = useRef<number | null>(null);
  const zoomRef = useRef(0);
  openRef.current = openIndex;
  zoomRef.current = zoom;

  const books = useMemo(() => {
    const base = buildLibraryBooks(chapters, theme.accent);
    return base.map((book) => {
      if (!book.chapterId) return book;
      return {
        ...book,
        title: t(`chapters.${book.chapterId}.title`),
        body: t(`chapters.${book.chapterId}.body`),
        author: t(`chapters.${book.chapterId}.spine`),
      };
    });
  }, [chapters, theme.accent, t]);

  const interactiveIndices = useMemo(() => chapterIndices(books), [books]);

  const openChapterMeta = useMemo(() => {
    if (openIndex == null) return null;
    const book = books[openIndex];
    if (!book?.chapterId) return null;
    return chapters.find((c) => c.id === book.chapterId) ?? null;
  }, [openIndex, books, chapters]);

  useEffect(() => {
    setTheme(readTheme());
    const motionMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const desktopMq = window.matchMedia("(min-width: 1024px)");
    const syncMotion = () => setReducedMotion(motionMq.matches);
    const syncDesktop = () => setIsDesktop(desktopMq.matches);
    syncMotion();
    syncDesktop();
    motionMq.addEventListener("change", syncMotion);
    desktopMq.addEventListener("change", syncDesktop);

    const onTheme = () => setTheme(readTheme());
    window.addEventListener("draeven-theme", onTheme);
    const obs = new MutationObserver(onTheme);
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "style", "class"],
    });

    return () => {
      motionMq.removeEventListener("change", syncMotion);
      desktopMq.removeEventListener("change", syncDesktop);
      window.removeEventListener("draeven-theme", onTheme);
      obs.disconnect();
    };
  }, []);

  const select = useCallback(
    (index: number) => {
      if (!interactiveIndices.includes(index)) return;
      setOpenIndex((prev) => (prev === index ? null : index));
    },
    [interactiveIndices]
  );

  const close = useCallback(() => setOpenIndex(null), []);

  const show3d = ready && enabled && !reducedMotion && isDesktop;

  // Wheel on window (capture) so the canvas never eats bookshelf scroll
  useEffect(() => {
    if (!show3d) return;

    const cycle = (dir: 1 | -1) => {
      const list = interactiveIndices;
      if (list.length === 0) return;
      const open = openRef.current;
      const cur = open == null ? -1 : list.indexOf(open);
      const next =
        dir > 0
          ? list[(cur + 1) % list.length]!
          : list[(cur - 1 + list.length) % list.length]!;
      setOpenIndex(next);
    };

    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      if (Math.abs(event.deltaY) < 6) return;

      const now = performance.now();
      const open = openRef.current;
      const z = zoomRef.current;
      const down = event.deltaY > 0;

      // Book open → cycle chapters
      if (open != null) {
        if (now - wheelLock.current < 380) return;
        wheelLock.current = now;
        cycle(down ? 1 : -1);
        return;
      }

      // At shelf → wheel browses books (opens / cycles)
      if (z >= 0.95) {
        if (now - wheelLock.current < 380) return;
        wheelLock.current = now;
        if (down) cycle(1);
        else setZoom(0);
        return;
      }

      // Intro → shelf zoom (smooth, not a dead binary)
      setZoom((prev) => {
        const step = Math.min(0.55, Math.abs(event.deltaY) / 180);
        return Math.min(1, Math.max(0, prev + (down ? step : -step)));
      });
    };

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (openRef.current != null) close();
        else setZoom(0);
        return;
      }
      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        event.preventDefault();
        if (zoomRef.current < 0.95) setZoom(1);
        else cycle(1);
      }
      if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        event.preventDefault();
        if (openRef.current != null) cycle(-1);
        else setZoom(0);
      }
    };

    window.addEventListener("wheel", onWheel, { passive: false, capture: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("wheel", onWheel, true);
      window.removeEventListener("keydown", onKey);
    };
  }, [show3d, interactiveIndices, close]);

  if (!isDesktop || !ready || !enabled || reducedMotion) {
    return <LibraryFallback {...copy} chapters={chapters} />;
  }

  const introOpacity = openIndex != null ? 0 : Math.max(0, 1 - zoom * 2.4);

  return (
    <div
      className="home-library relative overflow-hidden"
      style={{ background: theme.paper }}
    >
      <LibraryScene
        books={books}
        theme={theme}
        openIndex={openIndex}
        zoom={zoom}
        interactive={openIndex == null && zoom > 0.5}
        onSelect={select}
        onClose={close}
      />

      <div
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-[min(48vw,30rem)] transition-opacity duration-300"
        style={{
          opacity: introOpacity * 0.9,
          background: `linear-gradient(to right, ${theme.paper}, ${theme.paper}cc, transparent)`,
        }}
      />
      <div
        className="pointer-events-none absolute left-0 top-0 z-20 flex w-[min(42vw,26rem)] flex-col px-8 pt-28 transition-opacity duration-300 lg:px-10"
        style={{ opacity: introOpacity }}
      >
        <div className="max-w-[20rem] space-y-3">
          <p className="text-xs tracking-[0.16em] text-[var(--color-accent-bright)] uppercase">
            {copy.eyebrow}
          </p>
          <h1 className="font-display text-[clamp(2.4rem,4.4vw,4.2rem)] leading-[0.92] font-extrabold tracking-[-0.055em] text-white">
            Draeven
          </h1>
          <p className="font-display text-[clamp(1rem,1.4vw,1.25rem)] leading-snug font-semibold tracking-tight text-[#e8eef5]">
            {copy.headline}
          </p>
          <p className="max-w-[18rem] text-[0.9rem] leading-relaxed text-[#9aa7b5]">
            {copy.lead}
          </p>
          <div
            className="flex flex-wrap gap-3 pt-1"
            style={{ pointerEvents: introOpacity > 0.25 ? "auto" : "none" }}
          >
            <Link
              href="/docs/quickstart"
              className="rounded-2xl bg-[var(--color-accent)] px-4 py-2.5 text-sm font-semibold text-[#04120f] no-underline transition hover:-translate-y-0.5 hover:bg-[var(--color-accent-bright)]"
            >
              {copy.ctaQuick}
            </Link>
            <Link
              href="/docs"
              className="rounded-2xl border border-white/20 bg-black/30 px-4 py-2.5 text-sm text-white no-underline backdrop-blur-sm transition hover:-translate-y-0.5 hover:border-[var(--color-accent)]"
            >
              {copy.ctaDocs}
            </Link>
          </div>
          <p className="pt-3 text-[0.65rem] tracking-[0.16em] text-[#6b7785] uppercase">
            {t("scrollHint")} · {t("clickHint")}
          </p>
        </div>
      </div>

      {openIndex != null && openChapterMeta ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-8 z-30 flex justify-center gap-3 px-6">
          <button
            type="button"
            className="docs-path-step pointer-events-auto shadow-lg"
            onClick={close}
          >
            {t("putBookBack")}
          </button>
          <Link
            href={openChapterMeta.guideHref}
            className="docs-path-step pointer-events-auto no-underline opacity-90 shadow-lg"
          >
            {t("readGuide")}
          </Link>
        </div>
      ) : null}
    </div>
  );
}
