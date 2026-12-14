import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { CodeBlock } from "@/components/docs/CodeBlock";
import { ApiHashLink } from "@/components/docs/ApiHashLink";
import { ApiHashScroll } from "@/components/docs/ApiHashScroll";
import { ApiMemberCard } from "@/components/docs/ApiMemberCard";
import { ApiPackageIndex } from "@/components/docs/ApiPackageIndex";
import {
  formatHeritage,
  formatSignature,
  formatType,
  kindLabel,
  memberSections,
  primarySource,
  summarizeComment,
  symbolPath,
  type ApiPackage,
  type ApiSymbol,
} from "@/lib/api-docs";
import { guidesForSymbol } from "@/lib/api-guide-links";

type Props = {
  pkg: ApiPackage;
  symbol: ApiSymbol | null;
  slug: string[];
};

function sectionAnchor(title: string): string {
  return `section-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
}

export async function ApiSymbolView({ pkg, symbol, slug }: Props) {
  const t = await getTranslations("api");
  const locale = await getLocale();
  const sections = memberSections(symbol, pkg.children);
  const source = primarySource(symbol);
  const summary = summarizeComment(symbol);
  const guideLinks = guidesForSymbol(symbol?.name);
  const exportLine = symbol
    ? symbol.signatures?.length
      ? `export ${kindLabel(symbol).toLowerCase()} ${formatSignature(symbol)}`
      : symbol.typeParameters?.length
        ? `export ${kindLabel(symbol).toLowerCase()} ${symbol.name}<${symbol.typeParameters
            .map((param) => {
              const constraint = param.type ? ` extends ${formatType(param.type)}` : "";
              const def = param.default ? ` = ${formatType(param.default)}` : "";
              return `${param.name}${constraint}${def}`;
            })
            .join(", ")}>${
            symbol.extendedTypes?.length ? ` extends ${formatHeritage(symbol.extendedTypes)}` : ""
          }`
        : `export ${kindLabel(symbol).toLowerCase()} ${symbol.name}${
            symbol.extendedTypes?.length ? ` extends ${formatHeritage(symbol.extendedTypes)}` : ""
          }${symbol.type ? ` = ${formatType(symbol.type)}` : ""}`
    : null;

  if (!symbol) {
    return (
      <article className="panel space-y-8 p-6 sm:p-8">
        <header className="space-y-3 border-b border-[var(--color-line)] pb-6">
          <p className="text-xs tracking-[0.14em] text-[var(--color-accent)] uppercase">
            {kindLabel(null)}
          </p>
          <h1 className="font-display text-4xl tracking-tight text-[var(--color-accent-bright)] sm:text-5xl">
            {pkg.name}
          </h1>
          <p className="text-sm text-[var(--color-ink-soft)]">
            {t("symbolsCount", {
              count: pkg.children.length,
              version: pkg.version || "local",
            })}
          </p>
          <p className="max-w-2xl text-base text-[var(--color-ink-soft)]">{t("browseLead")}</p>
        </header>

        <ApiPackageIndex
          pkgId={pkg.id}
          sections={sections.map((section) => ({
            title: section.title,
            members: section.members.map((member) => ({
              id: member.id,
              name: member.name,
              kind: member.kind,
              kindString: member.kindString,
            })),
          }))}
          filterLabel={t("filter")}
          emptyLabel={t("filterEmpty")}
          jumpLabel={t("jumpSections")}
        />
      </article>
    );
  }

  return (
    <article className="panel space-y-8 p-6 sm:p-8">
      <ApiHashScroll />
      <header className="space-y-4 border-b border-[var(--color-line)] pb-6">
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-xs tracking-[0.14em] text-[var(--color-accent)] uppercase">
            {kindLabel(symbol)}
          </p>
          {source?.url ? (
            <a
              href={source.url}
              target="_blank"
              rel="noreferrer"
              className="rounded-lg border border-[var(--color-line)] px-2 py-1 font-mono text-[0.65rem] text-[var(--color-ink-soft)] no-underline hover:border-[var(--color-accent)] hover:text-[var(--color-accent-bright)]"
            >
              {t("source")}
            </a>
          ) : null}
        </div>

        <h1 className="font-display text-4xl tracking-tight text-[var(--color-accent-bright)] sm:text-5xl">
          {symbol.name}
        </h1>

        <p className="text-xs text-[var(--color-ink-soft)]">
          <Link href={symbolPath(pkg.id)} className="text-[var(--color-accent-bright)]">
            {pkg.name}
          </Link>
          {slug.map((part, index) => (
            <span key={`${part}-${index}`}>
              {" / "}
              <Link
                href={symbolPath(pkg.id, slug.slice(0, index + 1))}
                className="text-[var(--color-accent-bright)]"
              >
                {decodeURIComponent(part)}
              </Link>
            </span>
          ))}
        </p>

        {summary ? <p className="max-w-3xl text-base text-[var(--color-ink-soft)]">{summary}</p> : null}

        {symbol.extendedTypes?.length ? (
          <p className="font-mono text-sm text-[var(--color-ink-soft)]">
            {t("extends")}{" "}
            <span className="text-[var(--color-accent-bright)]">
              {formatHeritage(symbol.extendedTypes)}
            </span>
          </p>
        ) : null}

        {symbol.implementedTypes?.length ? (
          <p className="font-mono text-sm text-[var(--color-ink-soft)]">
            {t("implements")}{" "}
            <span className="text-[var(--color-accent-bright)]">
              {formatHeritage(symbol.implementedTypes)}
            </span>
          </p>
        ) : null}

        {exportLine ? (
          <CodeBlock code={exportLine} language="typescript" filename="declaration.ts" />
        ) : null}

        {guideLinks.length ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[0.65rem] tracking-[0.14em] text-[var(--color-ink-soft)] uppercase">
              {t("guides")}
            </span>
            {guideLinks.map((item) => (
              <Link
                key={item.slug}
                href={`/docs/${item.slug}`}
                className="docs-path-step inline-flex px-2.5 py-1 text-sm no-underline"
              >
                {locale === "nl" ? item.nl : item.en}
              </Link>
            ))}
          </div>
        ) : null}
      </header>

      {sections.length > 0 ? (
        <section className="space-y-2">
          <p className="text-[0.65rem] tracking-[0.14em] text-[var(--color-ink-soft)] uppercase">
            {t("toc")}
          </p>
          <div className="flex flex-wrap gap-2">
            {sections.map((section) => (
              <ApiHashLink
                key={section.title}
                id={sectionAnchor(section.title)}
                className="docs-path-step inline-flex px-2.5 py-1 text-sm no-underline"
              >
                {section.title}
                <span className="ml-1.5 text-[var(--color-ink-soft)] tabular-nums">
                  {section.members.length}
                </span>
              </ApiHashLink>
            ))}
          </div>
        </section>
      ) : null}

      {symbol.typeParameters?.length ? (
        <section className="space-y-3">
          <h2 className="font-display text-xl">{t("typeParams")}</h2>
          <ul className="divide-y divide-[var(--color-line)] overflow-hidden rounded-2xl border border-[var(--color-line)]">
            {symbol.typeParameters.map((param) => (
              <li key={param.name} className="px-4 py-3 font-mono text-sm">
                <span className="text-[var(--color-accent-bright)]">{param.name}</span>
                {param.type ? (
                  <span className="text-[var(--color-ink-soft)]">
                    {" "}
                    extends {formatType(param.type)}
                  </span>
                ) : null}
                {param.default ? (
                  <span className="text-[var(--color-ink-soft)]">
                    {" "}
                    = {formatType(param.default)}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {symbol.signatures?.length ? (
        <section className="space-y-3">
          <h2 className="font-display text-xl">{t("signatures")}</h2>
          {symbol.signatures.map((sig, index) => (
            <div key={sig.id ?? index} className="space-y-3">
              <CodeBlock
                code={formatSignature(symbol, sig)}
                language="typescript"
                filename="signature.ts"
              />
              {summarizeComment({ comment: sig.comment } as ApiSymbol) ? (
                <p className="text-sm text-[var(--color-ink-soft)]">
                  {summarizeComment({ comment: sig.comment } as ApiSymbol)}
                </p>
              ) : null}
              {sig.parameters?.length ? (
                <ul className="divide-y divide-[var(--color-line)] overflow-hidden rounded-2xl border border-[var(--color-line)]">
                  {sig.parameters.map((param) => (
                    <li key={param.name} className="px-4 py-3">
                      <div className="font-mono text-sm">
                        <span className="text-[var(--color-accent-bright)]">{param.name}</span>
                        {param.flags?.isOptional ? "?" : ""}
                        <span className="text-[var(--color-ink-soft)]">
                          : {formatType(param.type)}
                        </span>
                      </div>
                      {summarizeComment({ comment: param.comment } as ApiSymbol) ? (
                        <p className="mt-1 text-sm text-[var(--color-ink-soft)]">
                          {summarizeComment({ comment: param.comment } as ApiSymbol)}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ))}
        </section>
      ) : null}

      {sections.length > 0 ? (
        sections.map((section) => (
          <section
            key={section.title}
            id={sectionAnchor(section.title)}
            className="scroll-mt-28 space-y-3"
          >
            <h2 className="font-display text-xl">{section.title}</h2>
            <ul className="divide-y divide-[var(--color-line)] overflow-hidden rounded-2xl border border-[var(--color-line)]">
              {section.members.map((member) => (
                <ApiMemberCard
                  key={member.id}
                  pkgId={pkg.id}
                  parentSlug={slug.map(decodeURIComponent)}
                  member={member}
                  nested
                />
              ))}
            </ul>
          </section>
        ))
      ) : (
        <p className="text-sm text-[var(--color-ink-soft)]">{t("noMembers")}</p>
      )}
    </article>
  );
}
