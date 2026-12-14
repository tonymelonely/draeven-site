"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { CodeBlockChrome } from "@/components/docs/CodeBlockChrome";
import type { HighlightedChapter } from "./libraryHighlight";

type Props = {
  eyebrow: string;
  headline: string;
  lead: string;
  ctaQuick: string;
  ctaDocs: string;
  chapters: HighlightedChapter[];
};

export function LibraryFallback({
  eyebrow,
  headline,
  lead,
  ctaQuick,
  ctaDocs,
  chapters,
}: Props) {
  const t = useTranslations("home.library");

  return (
    <div className="space-y-0">
      <section className="relative min-h-[calc(100dvh-4.4rem)] overflow-hidden border-b border-[var(--color-line)]">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_70%_40%,color-mix(in_srgb,var(--color-accent)_22%,transparent),transparent_55%)]" />
        <div className="relative z-10 mx-auto flex min-h-[calc(100dvh-4.4rem)] w-full max-w-6xl flex-col justify-end px-4 pb-[8vh] pt-16 sm:px-6">
          <div className="max-w-xl space-y-5">
            <p className="text-xs tracking-[0.16em] text-[var(--color-accent-bright)] uppercase">
              {eyebrow}
            </p>
            <h1 className="font-display text-[clamp(3.2rem,9vw,6.2rem)] leading-[0.9] font-extrabold tracking-[-0.055em]">
              Draeven
            </h1>
            <p className="font-display text-[clamp(1.2rem,2.2vw,1.7rem)] leading-snug font-semibold tracking-tight text-[var(--color-ink)]">
              {headline}
            </p>
            <p className="max-w-md text-[1.05rem] leading-relaxed text-[var(--color-ink-soft)]">
              {lead}
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/docs/quickstart"
                className="rounded-2xl bg-[var(--color-accent)] px-4 py-2.5 text-sm font-semibold text-[#04120f] no-underline transition hover:-translate-y-0.5 hover:bg-[var(--color-accent-bright)]"
              >
                {ctaQuick}
              </Link>
              <Link
                href="/docs"
                className="rounded-2xl border border-[var(--color-line-strong)] bg-[var(--color-paper-deep)] px-4 py-2.5 text-sm no-underline transition hover:-translate-y-0.5 hover:border-[var(--color-accent)]"
              >
                {ctaDocs}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {chapters.map((chapter) => (
        <section
          key={chapter.id}
          className="border-b border-[var(--color-line)] px-4 py-16 sm:px-6"
        >
          <div className="mx-auto grid w-full max-w-6xl gap-8 lg:grid-cols-2 lg:items-start">
            <div className="space-y-4">
              <p className="text-xs tracking-[0.14em] text-[var(--color-accent)] uppercase">
                {t(`chapters.${chapter.id}.spine`)}
              </p>
              <h2 className="font-display text-3xl tracking-tight text-[var(--color-accent-bright)]">
                {t(`chapters.${chapter.id}.title`)}
              </h2>
              <p className="max-w-lg text-[var(--color-ink-soft)]">
                {t(`chapters.${chapter.id}.body`)}
              </p>
              <Link
                href={chapter.guideHref}
                className="docs-path-step inline-flex px-3 py-1.5 text-sm no-underline"
              >
                {t("readGuide")}
              </Link>
            </div>
            <CodeBlockChrome
              name={chapter.filename}
              label="ts"
              code={chapter.code}
              copyable
              darkHtml={chapter.darkHtml}
              lightHtml={chapter.lightHtml}
            />
          </div>
        </section>
      ))}
    </div>
  );
}
