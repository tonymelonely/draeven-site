import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ApiSidebarNav } from "@/components/docs/ApiSidebarNav";
import { ApiSymbolView } from "@/components/docs/ApiSymbolView";
import { getPackage, getSymbol, kindLabel } from "@/lib/api-docs";

export default async function ReferenceSymbolPage({
  params,
}: {
  params: Promise<{ locale: string; pkg: string; slug?: string[] }>;
}) {
  const { locale, pkg: pkgId, slug = [] } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("api");
  const pkg = getPackage(pkgId);
  if (!pkg) notFound();

  const symbol = slug.length > 0 ? getSymbol(pkg, slug) : null;
  if (slug.length > 0 && !symbol) notFound();

  const sidebar = pkg.children
    .filter((child) => Boolean(child?.name))
    .slice()
    .sort((a, b) => {
      const ka = kindLabel(a);
      const kb = kindLabel(b);
      if (ka !== kb) return ka.localeCompare(kb);
      return a.name.localeCompare(b.name);
    });

  const grouped = new Map<string, typeof sidebar>();
  for (const child of sidebar) {
    const key = kindLabel(child);
    const list = grouped.get(key) || [];
    list.push(child);
    grouped.set(key, list);
  }

  return (
    <div className="mx-auto grid w-full gap-6 px-4 py-10 lg:grid-cols-[16.5rem_minmax(0,1fr)] sm:px-6 lg:gap-8 lg:px-8">
      <aside className="api-rail lg:sticky lg:top-24 lg:self-start lg:p-4">
        <Link
          href="/reference"
          className="mb-3 inline-block px-1 text-sm text-[var(--color-accent-bright)] no-underline hover:underline"
        >
          ← {t("back")}
        </Link>
        <h2 className="font-display mb-0.5 px-1 text-lg">{pkg.name}</h2>
        {pkg.version ? (
          <p className="mb-3 px-1 text-xs text-[var(--color-ink-soft)]">v{pkg.version}</p>
        ) : (
          <div className="mb-3" />
        )}
        <ApiSidebarNav
          pkgId={pkg.id}
          activeSlug={slug[0] ? decodeURIComponent(slug[0]) : undefined}
          groups={[...grouped.entries()].map(([kind, items]) => [
            kind,
            items.map((item) => ({
              id: item.id,
              name: item.name,
              kind: item.kind,
              kindString: item.kindString,
            })),
          ])}
          filterLabel={t("filter")}
          emptyLabel={t("filterEmpty")}
        />
      </aside>

      <ApiSymbolView pkg={pkg} symbol={symbol} slug={slug} />
    </div>
  );
}
