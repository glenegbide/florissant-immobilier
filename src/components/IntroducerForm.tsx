"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import { SignaturePad } from "@/components/SignaturePad";
import { Field, Section } from "@/components/VisitConfirmForm";
import { useFormDraft } from "@/lib/use-form-draft";
import { getIntroducerDict, type IntroducerDict } from "@/lib/introducer-i18n";
import { localePath } from "@/lib/routes";
import type { IntroducerState } from "@/lib/introducer-submit";

type Signed = { name: string; date: string; image: string };
type State = IntroducerState & { signed?: Signed };

const labelCls = "block text-[0.7rem] uppercase tracking-[0.18em] text-mutedbrand mb-3";
const boxCls = "mt-1 h-4 w-4 shrink-0 accent-[#521f26]";

function Agreement({ t }: { t: IntroducerDict }) {
  return (
    <div className="space-y-5 text-sm font-light leading-relaxed text-ink">
      <p>{t.parties}</p>
      {t.articles.map((a) => (
        <div key={a.title}>
          <h3 className="font-medium text-ink">{a.title}</h3>
          {a.before?.map((p) => (
            <p key={p} className="mt-1.5">
              {p}
            </p>
          ))}
          {a.list && (
            <ul className="mt-1.5 list-disc space-y-1 pl-5">
              {a.list.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          )}
        </div>
      ))}
      <p className="text-mutedbrand">{t.version}</p>
    </div>
  );
}

function Done({ t, reference, signed }: { t: IntroducerDict; reference: string; signed?: Signed }) {
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => {
    top.current?.scrollIntoView({ block: "start" });
  }, []);
  return (
    <div ref={top} className="scroll-mt-28 space-y-8">
      <div className="border border-bordeaux/30 bg-white p-8 print:hidden">
        <h2 className="font-display text-2xl text-bordeaux">{t.doneTitle}</h2>
        <p className="mt-3 text-[1.05rem] font-light leading-relaxed text-ink">{t.doneText}</p>
        <button
          type="button"
          onClick={() => window.print()}
          className="mt-6 border border-bordeaux px-6 py-3 text-[0.75rem] uppercase tracking-[0.15em] text-bordeaux transition-colors hover:bg-bordeaux hover:text-white"
        >
          {t.print}
        </button>
      </div>
      <Agreement t={t} />
      <div className="break-inside-avoid border-t border-line pt-6 text-sm text-ink">
        <p>
          {t.signedBy} {signed?.name} {t.signedOn} {signed?.date}
        </p>
        <p className="mt-1">
          {t.doneRef} : <span className="font-mono">{reference}</span>
        </p>
        {signed?.image && (
          // eslint-disable-next-line @next/next/no-img-element -- local data URL, nothing to optimise
          <img src={signed.image} alt={t.sSign} className="mt-4 h-28 w-auto" />
        )}
      </div>
    </div>
  );
}

// A lost connection becomes a "press send again" message; the form keeps its answers.
async function send(_prev: State, fd: FormData): Promise<State> {
  try {
    const res = await fetch("/api/forms/introducer", { method: "POST", body: fd });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const state = (await res.json()) as State;
    if (!state.ok) return state;
    return {
      ...state,
      signed: {
        name: String(fd.get("signName") || ""),
        date: new Date().toLocaleString("fr-CH", { timeZone: "Europe/Zurich" }),
        image: String(fd.get("signature") || ""),
      },
    };
  } catch (e) {
    console.error("[introducer] submit failed", e);
    return { ok: false, error: "network" };
  }
}

export function IntroducerForm({ locale }: { locale: string }) {
  const t = getIntroducerDict(locale);
  const [state, formAction, pending] = useActionState<State, FormData>(send, { ok: false });
  // Submitted by hand (not <form action>) so React never clears the fields.
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pending) return;
    const fd = new FormData(e.currentTarget);
    startTransition(() => formAction(fd));
  };

  const formRef = useRef<HTMLFormElement>(null);
  useFormDraft(formRef, state.ok);

  if (state.ok) return <Done t={t} reference={state.reference ?? ""} signed={state.signed} />;

  const errorText = !state.error
    ? null
    : {
        missing: t.errMissing,
        terms: t.errTerms,
        signature: t.errSignature,
        network: t.errNetwork,
        generic: t.errGeneric,
      }[state.error];

  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-10">
      <input type="hidden" name="locale" value={locale} />

      <Section title={t.sYou}>
        <Field label={t.firstName} name="firstName" required autoComplete="given-name" />
        <Field label={t.lastName} name="lastName" required autoComplete="family-name" />
        <Field label={t.phone} name="phone" type="tel" required autoComplete="tel" />
        <Field label={t.email} name="email" type="email" required autoComplete="email" />
        <Field label={t.address} name="address" required autoComplete="street-address" />
        <Field label={t.birthDate} name="birthDate" type="date" autoComplete="bday" />
        <fieldset className="sm:col-span-2">
          <legend className={labelCls}>{t.domainsLabel}</legend>
          <div className="flex flex-wrap gap-3">
            {t.domains.map((d, i) => (
              <label
                key={d}
                className="flex cursor-pointer items-center gap-2.5 border border-line bg-white px-4 py-3 text-sm text-ink has-[:checked]:border-bordeaux has-[:checked]:bg-stone"
              >
                <input type="checkbox" name="domains" value={i} className="h-4 w-4 accent-[#521f26]" />
                {d}
              </label>
            ))}
          </div>
        </fieldset>
      </Section>

      <div className="border-t border-line pt-8">
        <h2 className="mb-6 font-display text-2xl text-bordeaux">{t.sAgreement}</h2>
        <Agreement t={t} />
        <div className="mt-8 space-y-4">
          {[
            ["acceptPenalty", t.checkPenalty],
            ["acceptAll", t.checkAll],
          ].map(([name, text]) => (
            <label
              key={name}
              className="flex cursor-pointer gap-4 border border-line bg-white p-5 text-ink transition-colors has-[:checked]:border-bordeaux has-[:checked]:bg-stone"
            >
              <input type="checkbox" name={name} required className={boxCls} />
              <span>{text}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="border-t border-line pt-8">
        <h2 className="mb-6 font-display text-2xl text-bordeaux">{t.sSign}</h2>
        <div className="grid gap-6">
          <div className="grid gap-6 sm:grid-cols-2">
            <Field label={t.signName} name="signName" required autoComplete="name" />
            <Field label={t.place} name="place" />
          </div>
          <SignaturePad name="signature" label={t.sign} hint={t.signHint} clearLabel={t.clear} />
        </div>
      </div>

      <label className="flex cursor-pointer items-start gap-3 text-sm font-light leading-relaxed text-mutedbrand">
        <input type="checkbox" name="consent" required className={boxCls} />
        <span>
          {t.consent}{" "}
          <a
            href={localePath(locale, "privacy")}
            target="_blank"
            rel="noopener noreferrer"
            className="text-bordeaux underline underline-offset-2"
          >
            {t.privacyLink}
          </a>
        </span>
      </label>

      {errorText && (
        <p className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
          {errorText}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="arrow-link w-full bg-bordeaux px-8 py-4 text-[0.75rem] uppercase tracking-[0.2em] text-white transition-colors hover:bg-bordeaux-soft disabled:opacity-60 sm:w-auto"
      >
        {pending ? t.sending : t.send} <span className="arrow ml-1">→</span>
      </button>
    </form>
  );
}
