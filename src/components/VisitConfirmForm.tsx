"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import { SignaturePad } from "@/components/SignaturePad";
import { useFormDraft } from "@/lib/use-form-draft";
import { getVisitDict, type VisitDict } from "@/lib/visit-i18n";
import { localePath } from "@/lib/routes";
import type { VisitState } from "@/app/[locale]/confirmation-visite/actions";

const inputCls =
  "w-full border border-line bg-white px-3.5 py-3 text-[0.95rem] text-ink outline-none transition-colors focus:border-bordeaux";
const labelCls = "block text-[0.7rem] uppercase tracking-[0.18em] text-mutedbrand mb-2";

export function Field({
  label,
  name,
  type = "text",
  required,
  autoComplete,
  inputMode,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  autoComplete?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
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
        className={inputCls}
      />
    </div>
  );
}

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-line pt-8">
      <h2 className="mb-6 font-display text-2xl text-bordeaux">{title}</h2>
      <div className="grid gap-6 sm:grid-cols-2">{children}</div>
    </div>
  );
}

function SubmitButton({ t, pending }: { t: VisitDict; pending: boolean }) {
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

// A lost connection or server hiccup becomes a "press send again" message
// instead of the "This page couldn't load" crash that wiped the form.
async function sendVisit(_prev: VisitState, fd: FormData): Promise<VisitState> {
  try {
    const res = await fetch("/api/forms/visit", { method: "POST", body: fd });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as VisitState;
  } catch (e) {
    console.error("[visit] submit failed", e);
    return { ok: false, error: "network" };
  }
}

export function VisitConfirmForm({ locale }: { locale: string }) {
  const t = getVisitDict(locale);
  const [state, formAction, pending] = useActionState<VisitState, FormData>(sendVisit, {
    ok: false,
  });
  // Submitted by hand (not <form action>) so React never clears the fields:
  // after an error the client keeps everything and just presses send again.
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pending) return;
    const fd = new FormData(e.currentTarget);
    startTransition(() => formAction(fd));
  };

  // Autosave on the client's device: nothing lost if the tab reloads.
  const formRef = useRef<HTMLFormElement>(null);
  useFormDraft(formRef, state.ok);

  if (state.ok) return <Done t={t} reference={state.reference ?? ""} />;

  const errorText =
    state.error === "missing"
      ? t.errMissing
      : state.error === "terms"
        ? t.errTerms
        : state.error === "signature"
          ? t.errSignature
          : state.error === "network"
            ? t.errNetwork
            : state.error
              ? t.errGeneric
              : null;

  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-10">
      <input type="hidden" name="locale" value={locale} />
      {/* honeypot */}
      <input
        type="text"
        name="fl_trap_x9"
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
        <Field label={t.visitDate} name="visitDate" type="date" />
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

      <SubmitButton t={t} pending={pending} />
    </form>
  );
}
