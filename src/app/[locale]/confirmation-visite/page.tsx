import type { Metadata } from "next";
import { isLocale } from "@/lib/i18n";
import { getVisitDict } from "@/lib/visit-i18n";
import { pageAlternates } from "@/lib/routes";
import { VisitConfirmForm } from "@/components/VisitConfirmForm";

// Visit confirmation (bon de visite): no documents and no property details. The client
// accepts the one-month fee, no-bypass and confidentiality terms, which cover every
// property and piece of information Florissant sends, then signs.
// Not in the menu or sitemap: Glen sends the link to clients.
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = getVisitDict(locale);
  return {
    title: t.metaTitle,
    description: t.intro,
    alternates: pageAlternates(locale, "visitConfirm"),
    robots: { index: false, follow: false },
  };
}

export default async function VisitConfirmPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const l = isLocale(locale) ? locale : "fr";
  const t = getVisitDict(l);
  return (
    <section className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
      <p className="eyebrow">{t.eyebrow}</p>
      <h1 className="mt-4 font-display text-4xl text-ink lg:text-[3rem]">{t.title}</h1>
      <p className="mt-5 max-w-xl text-[1.05rem] font-light leading-relaxed text-mutedbrand">{t.intro}</p>
      <div className="mt-10">
        <VisitConfirmForm locale={l} />
      </div>
    </section>
  );
}
