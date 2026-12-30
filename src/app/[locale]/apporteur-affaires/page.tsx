import type { Metadata } from "next";
import { isLocale } from "@/lib/i18n";
import { getIntroducerDict } from "@/lib/introducer-i18n";
import { pageAlternates } from "@/lib/routes";
import { IntroducerForm } from "@/components/IntroducerForm";

// Business introducers (apporteurs d'affaires): confidentiality agreement signed online.
// Not in the menu or sitemap: Glen sends the link himself.
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = getIntroducerDict(locale);
  return {
    title: t.metaTitle,
    description: t.intro,
    alternates: pageAlternates(locale, "introducer"),
    robots: { index: false, follow: false },
  };
}

export default async function IntroducerPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const l = isLocale(locale) ? locale : "fr";
  const t = getIntroducerDict(l);
  return (
    <section className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
      <p className="eyebrow">{t.eyebrow}</p>
      <h1 className="mt-4 font-display text-4xl text-ink lg:text-[3rem]">{t.title}</h1>
      <p className="mt-5 max-w-xl text-[1.05rem] font-light leading-relaxed text-mutedbrand print:hidden">{t.intro}</p>
      <div className="mt-10">
        <IntroducerForm locale={l} />
      </div>
    </section>
  );
}
