"use client";

import { useMemo, useState } from "react";
import { Link } from "@/i18n/navigation";
import { ApiHashLink } from "@/components/docs/ApiHashLink";
import { kindLabel, symbolPath } from "@/lib/api-docs-shared";

export type ApiIndexMember = {
  id: number;
  name: string;
  kind?: number;
  kindString?: string;
};

export type ApiIndexSection = {
  title: string;
  members: ApiIndexMember[];
};

type Props = {
  pkgId: string;
  sections: ApiIndexSection[];
  filterLabel: string;
  emptyLabel: string;
  jumpLabel: string;
};

function sectionId(title: string): string {
  return `section-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
}

export function ApiPackageIndex({
  pkgId,
  sections,
  filterLabel,
  emptyLabel,
  jumpLabel,
}: Props) {
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();

  const filtered = useMemo(() => {
    if (!needle) return sections;
    return sections
      .map((section) => ({
        ...section,
        members: section.members.filter((member) => {
          const hay = `${member.name} ${kindLabel(member)}`.toLowerCase();
          return hay.includes(needle);
        }),
      }))
      .filter((section) => section.members.length > 0);
  }, [needle, sections]);

  const total = filtered.reduce((sum, section) => sum + section.members.length, 0);
  const filtering = Boolean(needle);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 border-b border-[var(--color-line)] pb-4 sm:flex-row sm:items-center sm:gap-4">
        <label className="block min-w-0 flex-1">
          <span className="sr-only">{filterLabel}</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={filterLabel}
            className="w-full rounded-xl border border-[var(--color-line)] bg-[color-mix(in_srgb,var(--color-mist)_18%,transparent)] px-3 py-2.5 font-mono text-sm text-[var(--color-ink)] outline-none transition placeholder:text-[var(--color-ink-soft)] focus:border-[var(--color-accent)]"
          />
        </label>
        <p className="shrink-0 text-xs text-[var(--color-ink-soft)] tabular-nums sm:min-w-[3.5rem] sm:text-right">
          {total}
        </p>
      </div>

      {filtered.length > 0 ? (
        <nav aria-label={jumpLabel} className="flex flex-wrap gap-2">
          {filtered.map((section) => (
            <ApiHashLink
              key={section.title}
              id={sectionId(section.title)}
              className="docs-path-step inline-flex px-2.5 py-1 text-sm no-underline"
            >
              {section.title}
              <span className="ml-1.5 text-[var(--color-ink-soft)] tabular-nums">
                {section.members.length}
              </span>
            </ApiHashLink>
          ))}
        </nav>
      ) : null}

      {filtered.length < 1 ? (
        <p className="text-sm text-[var(--color-ink-soft)]">{emptyLabel}</p>
      ) : (
        <div className="api-index-list space-y-8" data-filtering={filtering ? "true" : "false"}>
          {filtered.map((section) => (
            <section
              key={section.title}
              id={sectionId(section.title)}
              className="scroll-mt-28 space-y-2"
            >
              <h2 className="api-section-title font-display text-xl">{section.title}</h2>
              <ul className="columns-1 gap-x-8 sm:columns-2 xl:columns-3">
                {section.members.map((member) => (
                  <li key={member.id} className="mb-0.5 break-inside-avoid py-1">
                    <Link
                      href={symbolPath(pkgId, [member.name])}
                      className="group flex items-baseline justify-between gap-3 no-underline"
                    >
                      <span className="truncate font-mono text-[0.86rem] text-[var(--color-accent-bright)] group-hover:underline">
                        {member.name}
                      </span>
                      <span className="shrink-0 text-[0.58rem] tracking-[0.08em] text-[var(--color-ink-soft)]/80 uppercase">
                        {kindLabel(member)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
