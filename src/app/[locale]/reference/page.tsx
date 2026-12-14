import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { listGeneratedPackages } from "@/lib/api-docs";

const PREVIEW_BY_PKG: Record<string, string[]> = {
  core: ["Start", "command", "use"],
  discord: ["DiscordClient", "DiscordEmbed", "ChannelHistory"],
  bridge: ["DashboardHandle", "DeskHandle", "appendAudit"],
}

export default async function ReferenceIndexPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("api");
  const packages = listGeneratedPackages();

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-10 space-y-3">
        <p className="text-xs tracking-[0.14em] text-[var(--color-accent)] uppercase">
          {t("packages")}
        </p>
        <h1 className="font-display text-4xl tracking-tight text-[var(--color-accent-bright)] sm:text-5xl">
          {t("title")}
        </h1>
        <p className="max-w-2xl text-lg text-[var(--color-ink-soft)]">{t("lead")}</p>
      </header>

      {packages.length < 1 ? (
        <p className="panel p-5 text-[var(--color-ink-soft)]">{t("empty")}</p>
      ) : (
        <ul className="space-y-3">
          {packages.map((pkg) => {
            const preferred = PREVIEW_BY_PKG[pkg.id] ?? [];
            const available = new Set(pkg.children.map((child) => child.name));
            const preview = preferred
              .filter((name) => available.has(name))
              .concat(
                pkg.children
                  .map((child) => child.name)
                  .filter((name) => !preferred.includes(name))
                  .sort((a, b) => a.localeCompare(b))
              )
              .slice(0, 3);

            return (
              <li key={pkg.id}>
                <Link
                  href={`/reference/${pkg.id}`}
                  className="panel panel-lift group flex flex-col gap-3 p-5 no-underline sm:flex-row sm:items-end sm:justify-between"
                >
                  <div className="min-w-0 space-y-2">
                    <h2 className="font-display text-2xl text-[var(--color-accent-bright)] group-hover:underline">
                      {pkg.name}
                    </h2>
                    <p className="font-mono text-xs text-[var(--color-ink-soft)]">
                      {preview.join(" · ")}
                    </p>
                  </div>
                  <p className="shrink-0 text-sm text-[var(--color-ink-soft)] tabular-nums">
                    {pkg.children.length} symbols
                    {pkg.version ? ` · v${pkg.version}` : ""}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
