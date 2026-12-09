"use client";

import { useState } from "react";
import { PRESTATIONS, PRESTATION_WHO, PRESTATIONS_TEXT } from "@/lib/prestations";

const inputCls =
  "w-full border border-line bg-white px-3.5 py-2.5 text-[0.95rem] text-ink outline-none transition-colors focus:border-bordeaux";
const labelCls = "block text-[0.7rem] uppercase tracking-[0.18em] text-mutedbrand mb-2";

/** Income & benefits questions (inscription forms). Oui → who + amount. */
export function PrestationsSection({ locale, hasSecond }: { locale: string; hasSecond: boolean }) {
  const l = locale === "en" ? "en" : "fr";
  const t = PRESTATIONS_TEXT[l];
  const who = PRESTATION_WHO[l];
  const [yes, setYes] = useState<Record<string, boolean>>({});

  return (
    <fieldset className="border-t border-line pt-8">
      <legend className="float-left mb-2 w-full font-display text-2xl text-bordeaux">{t.title}</legend>
      <p className="clear-both mb-6 text-sm font-light leading-relaxed text-mutedbrand">{t.hint}</p>
      <div className="divide-y divide-line border-y border-line">
        {PRESTATIONS.map((p) => {
          const name = `prest_${p.key}`;
          return (
            <div key={p.key} className="py-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-[0.95rem] font-light text-ink">
                  {p[l]} <span className="text-bordeaux">*</span>
                </p>
                <div className="flex gap-6">
                  {(
                    [
                      ["no", t.no],
                      ["yes", t.yes],
                    ] as const
                  ).map(([v, label]) => (
                    <label key={v} className="flex cursor-pointer items-center gap-2 text-[0.95rem] font-light">
                      <input
                        type="radio"
                        name={name}
                        value={v}
                        required
                        onChange={() => setYes((s) => ({ ...s, [p.key]: v === "yes" }))}
                        className="h-4 w-4 accent-[#521f26]"
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </div>
              {yes[p.key] && (
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelCls} htmlFor={`${name}_who`}>
                      {t.who}
                    </label>
                    <select id={`${name}_who`} name={`${name}_who`} defaultValue="c1" className={inputCls}>
                      <option value="c1">{who.c1}</option>
                      {hasSecond && <option value="c2">{who.c2}</option>}
                      <option value="child">{who.child}</option>
                    </select>
                  </div>
                  <div>
                    <label className={labelCls} htmlFor={`${name}_amount`}>
                      {t.amount}
                    </label>
                    <input id={`${name}_amount`} name={`${name}_amount`} inputMode="decimal" className={inputCls} />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}
