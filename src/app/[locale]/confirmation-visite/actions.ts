"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { createCrmRecord, uploadCrmAttachment, type AirtableFields } from "@/lib/airtable";
import { visitTermsFr } from "@/lib/visit-i18n";

// Airtable table "Confirmations de visite" in the Florissant CRM base.
const VISIT_TABLE = process.env.AIRTABLE_VISIT_TABLE || "Confirmations de visite";

export type VisitState = {
  ok: boolean;
  error?: "missing" | "terms" | "signature" | "rate" | "generic" | "network";
  reference?: string;
};

const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const isPng = (v: string) =>
  v.startsWith("data:image/png;base64,") && v.length > 200 && v.length < 1_500_000;

// Too many submissions from one IP are still saved, only flagged in the notes.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 30;
const hits = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (v.every((t) => now - t >= WINDOW_MS)) hits.delete(k);
  }
  return false;
}

function makeReference(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(5));
  return "CV-" + Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

const PROBLEM_LABEL = {
  missing: "prénom, nom, téléphone ou e-mail manquant ou invalide",
  terms: "conditions non cochées",
  signature: "signature (nom tapé ou signature dessinée) manquante",
  rate: "beaucoup d'envois depuis la même connexion",
} as const;

/** Every submission is saved in Airtable, complete or not: nothing is ever
 *  thrown away. An incomplete one is saved with Statut "Incomplet" and the
 *  client sees what to fix. If Airtable is down, a copy goes to the admin inbox. */
export async function submitVisitConfirmation(
  _prev: VisitState,
  formData: FormData
): Promise<VisitState> {
  try {
    return await submitVisitInner(formData);
  } catch (e) {
    console.error("[visit] submit crashed", e);
    return { ok: false, error: "generic" };
  }
}

async function submitVisitInner(formData: FormData): Promise<VisitState> {
  const str = (k: string, max = 300) => String(formData.get(k) || "").trim().slice(0, max);

  const firstName = str("firstName", 80);
  const lastName = str("lastName", 80);
  const phone = str("phone", 40);
  const email = str("email", 160);
  const visitDate = /^\d{4}-\d{2}-\d{2}$/.test(str("visitDate")) ? str("visitDate") : "";
  const signedName = str("signName", 120);
  const signature = str("signature", 1_500_000);

  const termsOk = visitTermsFr.every((t) => formData.get(t.name) === "on") && formData.get("consent") === "on";
  const problem: VisitState["error"] | null =
    !firstName || !lastName || phone.length < 6 || !isEmail(email)
      ? "missing"
      : !termsOk
        ? "terms"
        : signedName.length < 3 || !isPng(signature)
          ? "signature"
          : null;

  const h = await headers();
  const ip =
    (h.get("x-forwarded-for") || "").split(",")[0].trim() || h.get("x-real-ip") || "unknown";
  const manyTries = rateLimited(ip);

  const reference = makeReference();
  const signedAt = new Date();
  const accepted = (name: string) => formData.get(name) === "on";

  const fields: AirtableFields = {
    "Nom complet": `${firstName} ${lastName}`.trim() || signedName || phone || email || "Client inconnu",
    "Accepte la commission": problem ? accepted(visitTermsFr[0]?.name ?? "") : true,
    "Accepte le non-contournement": problem ? accepted(visitTermsFr[1]?.name ?? "") : true,
    "Accepte la confidentialité": problem ? accepted(visitTermsFr[2]?.name ?? "") : true,
    "Date de signature": signedAt.toISOString(),
    Source: "Site florissantimmobilier.ch",
    Notes: [
      ...(problem ? [`⚠ ENVOI INCOMPLET — ${PROBLEM_LABEL[problem as keyof typeof PROBLEM_LABEL]}. Le client a vu un message d'erreur et a peut-être renvoyé le formulaire (vérifier les doublons).`, ""] : []),
      ...(manyTries ? [`⚠ ${PROBLEM_LABEL.rate} (IP ${ip}) — enregistré quand même.`, ""] : []),
      `Référence : ${reference}`,
      `${problem ? "Envoyé" : "Signé en ligne"} le ${signedAt.toLocaleString("fr-CH", { timeZone: "Europe/Zurich" })}`,
      `Langue : ${str("locale") === "en" ? "EN" : "FR"} — IP : ${ip}`,
      "",
      "Conditions acceptées (version française) :",
      ...visitTermsFr.map((t) => `${accepted(t.name) ? "✔" : "✘"} ${t.title} — ${t.text}`),
    ].join("\n"),
  };
  if (problem) fields.Statut = "Incomplet";
  const put = (name: string, value: string | number | undefined) => {
    if (value !== undefined && value !== "") fields[name] = value;
  };
  put("Téléphone", phone);
  if (isEmail(email)) put("E-mail", email);
  put("Signature (nom et prénom)", signedName);
  put("Date de la visite", visitDate);
  put("Lieu", str("place", 80));

  const id = await createCrmRecord(fields, VISIT_TABLE);

  if (id && isPng(signature)) {
    // The drawn signature goes into the "Signature manuscrite" attachment field.
    const png = Uint8Array.from(Buffer.from(signature.split(",")[1] ?? "", "base64"));
    await uploadCrmAttachment(id, "Signature manuscrite", {
      name: `signature-${reference}.png`,
      type: "image/png",
      bytes: png,
    }, VISIT_TABLE);
  }

  let backupOk = Boolean(id);
  if (!id) {
    // Airtable unreachable: keep a full copy in the admin inbox.
    try {
      await prisma.message.create({
        data: {
          type: "visit",
          name: String(fields["Nom complet"]),
          email: isEmail(email) ? email : "inconnu@florissantimmobilier.ch",
          phone: phone || null,
          reference,
          subject: `Confirmation de visite ${reference}${problem ? " — ⚠ incomplète" : ""} — ⚠ non transmise à Airtable`,
          body: Object.entries(fields)
            .map(([k, v]) => `${k} : ${v === true ? "oui" : v === false ? "non" : v}`)
            .join("\n") + (isPng(signature) ? "\n\nSignature dessinée : oui" : ""),
          preferredContact: "whatsapp",
          locale: str("locale") === "en" ? "en" : "fr",
        },
      });
      revalidatePath("/admin/messages");
      revalidatePath("/admin", "layout");
      backupOk = true;
    } catch (e) {
      console.error("[visit] backup save failed", e);
    }
  }

  if (problem) return { ok: false, error: problem };
  if (!backupOk) return { ok: false, error: "generic" };
  return { ok: true, reference };
}
