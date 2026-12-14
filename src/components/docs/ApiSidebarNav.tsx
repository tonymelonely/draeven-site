"use client";

import { useEffect, useMemo, useState } from "react";
import { Link } from "@/i18n/navigation";
import { kindLabel, symbolPath } from "@/lib/api-docs-shared";

export type ApiSidebarItem = {
  id: number;
  name: string;
  kind?: number;
  kindString?: string;
};

type Props = {
  pkgId: string;
  activeSlug?: string;
  groups: Array<[string, ApiSidebarItem[]]>;
  filterLabel: string;
  emptyLabel: string;
};

export function ApiSidebarNav({
  pkgId,
  activeSlug,
  groups,
  filterLabel,
  emptyLabel,
}: Props) {
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();

  const activeKind = useMemo(() => {
    if (!activeSlug) return null;
    for (const [kind, items] of groups) {
      if (items.some((item) => item.name === activeSlug)) return kind;
    }
    return null;
  }, [activeSlug, groups]);

  const [openKinds, setOpenKinds] = useState<Set<string>>(() => {
    const initial = new Set<string>();
    if (activeKind) initial.add(activeKind);
    else if (groups[0]) initial.add(groups[0][0]);
    return initial;
  });

  useEffect(() => {
    if (!activeKind) return;
    setOpenKinds((prev) => {
      if (prev.has(activeKind)) return prev;
      const next = new Set(prev);
      next.add(activeKind);
      return next;
    });
  }, [activeKind]);

  const filtered = useMemo(() => {
    if (!needle) return groups;
    return groups
      .map(
        ([kind, items]) =>
          [kind, items.filter((item) => item.name.toLowerCase().includes(needle))] as [
            string,
            ApiSidebarItem[],
          ]
      )
      .filter(([, items]) => items.length > 0);
  }, [groups, needle]);

  const filtering = Boolean(needle);

  function toggleKind(kind: string) {
    setOpenKinds((prev) => {
      const next = new Set(prev);
      if (next.has(kind)) next.delete(kind);
      else next.add(kind);
      return next;
    });
  }

  return (
    <div className="space-y-3">
      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={filterLabel}
        aria-label={filterLabel}
        className="w-full rounded-lg border border-[var(--color-line)] bg-[color-mix(in_srgb,var(--color-mist)_18%,transparent)] px-2.5 py-2 font-mono text-xs text-[var(--color-ink)] outline-none transition placeholder:text-[var(--color-ink-soft)] focus:border-[var(--color-accent)]"
      />
      <nav className="max-h-[70vh] space-y-1 overflow-auto pr-1">
        {filtered.length < 1 ? (
          <p className="px-2 text-xs text-[var(--color-ink-soft)]">{emptyLabel}</p>
        ) : (
          filtered.map(([kind, items]) => {
            const open = filtering || openKinds.has(kind);
            return (
              <div key={kind} className="rounded-lg">
                <button
                  type="button"
                  onClick={() => toggleKind(kind)}
                  aria-expanded={open}
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left transition hover:bg-[var(--color-accent-soft)]"
                >
                  <span className="text-[0.65rem] tracking-[0.14em] text-[var(--color-accent)] uppercase">
                    {kind}
                    <span className="ml-1.5 text-[var(--color-ink-soft)] tabular-nums">
                      {items.length}
                    </span>
                  </span>
                  <span
                    className={`font-mono text-[0.65rem] text-[var(--color-ink-soft)] transition ${
                      open ? "rotate-90" : ""
                    }`}
                    aria-hidden
                  >
                    ›
                  </span>
                </button>
                {open ? (
                  <div className="mt-0.5 space-y-px pb-1">
                    {items.map((child) => {
                      const href = symbolPath(pkgId, [child.name]);
                      const active = activeSlug === child.name;
                      return (
                        <Link
                          key={child.id}
                          href={href}
                          className={`block truncate rounded-md px-2.5 py-0.5 font-mono text-[0.78rem] leading-6 no-underline transition ${
                            active
                              ? "docs-nav-active font-semibold text-[var(--color-accent-bright)]"
                              : "text-[var(--color-ink-soft)] hover:bg-[var(--color-accent-soft)] hover:text-[var(--color-ink)]"
                          }`}
                          title={`${child.name} · ${kindLabel(child)}`}
                        >
                          {child.name}
                        </Link>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            );
          })
        )}
      </nav>
    </div>
  );
}
