import type { Metadata } from "next";
import { isLocale } from "@/lib/i18n";
import { getVisitDict } from "@/lib/visit-i18n";
import { pageAlternates } from "@/lib/routes";
import { VisitConfirmForm, type VisitPrefill } from "@/components/VisitConfirmForm";

// Visit confirmation (bon de visite): no documents, the client accepts the
// one-month fee, no-bypass and confidentiality terms, then signs.
// Not in the menu or sitemap: Glen sends the link to clients. The property can be
// prefilled from the link, e.g. ?adresse=Route+de+Meyrin+12&regie=Tournier&pieces=4&loyer=2020&date=2026-12-08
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
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  const l = isLocale(locale) ? locale : "fr";
  const t = getVisitDict(l);
  const q = await searchParams;
  const one = (...keys: string[]) => {
    for (const k of keys) {
      const v = q[k];
      const s = (Array.isArray(v) ? v[0] : v)?.trim();
      if (s) return s.slice(0, 200);
    }
    return undefined;
  };
  const date = one("date");
  const prefill: VisitPrefill = {
    address: one("adresse", "address"),
    landlord: one("regie", "agency"),
    rooms: one("pieces", "rooms"),
    rent: one("loyer", "rent"),
    date: date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : undefined,
  };

  return (
    <section className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
      <p className="eyebrow">{t.eyebrow}</p>
      <h1 className="mt-4 font-display text-4xl text-ink lg:text-[3rem]">{t.title}</h1>
      <p className="mt-5 max-w-xl text-[1.05rem] font-light leading-relaxed text-mutedbrand">{t.intro}</p>
      <div className="mt-10">
        <VisitConfirmForm locale={l} prefill={prefill} />
      </div>
    </section>
  );
}
