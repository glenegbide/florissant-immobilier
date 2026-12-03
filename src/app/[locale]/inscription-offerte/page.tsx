import type { Metadata } from "next";
import { isLocale } from "@/lib/i18n";
import { getInscriptionDict } from "@/lib/inscription-i18n";
import { pageAlternates } from "@/lib/routes";
import { DossierForm } from "@/components/DossierForm";

// No-fee registration: same form and checks as /inscription, without the
// CHF 360 file-opening fee. Not in the menu or sitemap: the link is only
// sent to chosen clients.
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = getInscriptionDict(locale, true);
  return {
    title: t.metaTitle,
    description: t.intro,
    alternates: pageAlternates(locale, "inscriptionOffer"),
    robots: { index: false, follow: false },
  };
}

export default async function InscriptionOfferPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const l = isLocale(locale) ? locale : "fr";
  const t = getInscriptionDict(l, true);

  return (
    <section className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
      <p className="eyebrow">{t.eyebrow}</p>
      <h1 className="mt-4 font-display text-4xl text-ink lg:text-[3rem]">{t.title}</h1>
      <p className="mt-5 max-w-xl text-[1.05rem] font-light leading-relaxed text-mutedbrand">{t.intro}</p>
      <div className="mt-10">
        <DossierForm locale={l} mode="offer" />
      </div>
    </section>
  );
}
