"use client";

import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { SignaturePad } from "@/components/SignaturePad";
import { getVisitDict, type VisitDict } from "@/lib/visit-i18n";
import { localePath } from "@/lib/routes";
import {
  submitVisitConfirmation,
  type VisitState,
} from "@/app/[locale]/confirmation-visite/actions";

const inputCls =
  "w-full border border-line bg-white px-3.5 py-3 text-[0.95rem] text-ink outline-none transition-colors focus:border-bordeaux";
const labelCls = "block text-[0.7rem] uppercase tracking-[0.18em] text-mutedbrand mb-2";

export type VisitPrefill = {
  address?: string;
  landlord?: string;
  rooms?: string;
  rent?: string;
  date?: string;
};

function Field({
  label,
  name,
  type = "text",
  required,
  autoComplete,
  inputMode,
  defaultValue,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  autoComplete?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  defaultValue?: string;
}) {
  return (
    <div>
      <label className={labelCls} htmlFor={name}>
        {label}
        {required ? " *" : ""}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        required={required}
        autoComplete={autoComplete}
        inputMode={inputMode}
        defaultValue={defaultValue}
        className={inputCls}
      />
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-line pt-8">
      <h2 className="mb-6 font-display text-2xl text-bordeaux">{title}</h2>
      <div className="grid gap-6 sm:grid-cols-2">{children}</div>
    </div>
  );
}

function SubmitButton({ t }: { t: VisitDict }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="arrow-link w-full bg-bordeaux px-8 py-4 text-[0.75rem] uppercase tracking-[0.2em] text-white transition-colors hover:bg-bordeaux-soft disabled:opacity-60 sm:w-auto"
    >
      {pending ? t.sending : t.send} <span className="arrow ml-1">→</span>
    </button>
  );
}

function Done({ t, reference }: { t: VisitDict; reference: string }) {
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => {
    top.current?.scrollIntoView({ block: "start" });
  }, []);
  return (
    <div ref={top} className="scroll-mt-28 border border-bordeaux/30 bg-white p-8">
      <h2 className="font-display text-2xl text-bordeaux">{t.doneTitle}</h2>
      <p className="mt-3 text-[1.05rem] font-light leading-relaxed text-ink">{t.doneText}</p>
      <p className="mt-5 text-sm text-mutedbrand">
        {t.doneRef} : <span className="font-mono text-ink">{reference}</span>
      </p>
    </div>
  );
}

export function VisitConfirmForm({ locale, prefill }: { locale: string; prefill: VisitPrefill }) {
  const t = getVisitDict(locale);
  const [state, formAction] = useActionState<VisitState, FormData>(submitVisitConfirmation, {
    ok: false,
  });

  if (state.ok) return <Done t={t} reference={state.reference ?? ""} />;

  const errorText =
    state.error === "missing"
      ? t.errMissing
      : state.error === "terms"
        ? t.errTerms
        : state.error === "signature"
          ? t.errSignature
          : state.error === "rate"
            ? t.errRate
            : state.error
              ? t.errGeneric
              : null;

  return (
    <form action={formAction} className="space-y-10">
      <input type="hidden" name="locale" value={locale} />
      {/* honeypot */}
      <input
        type="text"
        name="company"
        tabIndex={-1}
        autoComplete="off"
        className="absolute left-[-9999px] h-0 w-0"
        aria-hidden="true"
      />

      <Section title={t.sYou}>
        <Field label={t.firstName} name="firstName" required autoComplete="given-name" />
        <Field label={t.lastName} name="lastName" required autoComplete="family-name" />
        <Field label={t.phone} name="phone" type="tel" required autoComplete="tel" />
        <Field label={t.email} name="email" type="email" required autoComplete="email" />
      </Section>

      <Section title={t.sProperty}>
        <div className="sm:col-span-2">
          <Field label={t.address} name="address" required defaultValue={prefill.address} />
        </div>
        <div className="sm:col-span-2">
          <Field label={t.landlord} name="landlord" defaultValue={prefill.landlord} />
        </div>
        <Field label={t.rooms} name="rooms" defaultValue={prefill.rooms} />
        <Field label={t.rent} name="rent" inputMode="numeric" defaultValue={prefill.rent} />
        <Field label={t.visitDate} name="visitDate" type="date" required defaultValue={prefill.date} />
      </Section>

      <div className="border-t border-line pt-8">
        <h2 className="font-display text-2xl text-bordeaux">{t.sTerms}</h2>
        <p className="mt-3 text-sm font-light leading-relaxed text-mutedbrand">{t.termsIntro}</p>
        <div className="mt-6 space-y-4">
          {t.terms.map((term) => (
            <label
              key={term.name}
              className="flex cursor-pointer gap-4 border border-line bg-white p-5 transition-colors has-[:checked]:border-bordeaux has-[:checked]:bg-stone"
            >
              <input
                type="checkbox"
                name={term.name}
                required
                className="mt-1 h-4 w-4 shrink-0 accent-[#521f26]"
              />
              <span>
                <span className="block font-medium text-ink">{term.title}</span>
                <span className="mt-1.5 block text-sm font-light leading-relaxed text-ink">{term.text}</span>
                <span className="mt-2 block text-[0.7rem] uppercase tracking-[0.15em] text-bordeaux">
                  {t.accept}
                </span>
              </span>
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
        <input type="checkbox" name="consent" required className="mt-1 h-4 w-4 shrink-0 accent-[#521f26]" />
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

      <SubmitButton t={t} />
    </form>
  );
}
