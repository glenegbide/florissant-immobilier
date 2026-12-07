"use server";

import { headers } from "next/headers";
import { createCrmRecord, uploadCrmAttachment, type AirtableFields } from "@/lib/airtable";
import { visitTermsFr } from "@/lib/visit-i18n";

// Airtable table "Confirmations de visite" in the Florissant CRM base.
const VISIT_TABLE = process.env.AIRTABLE_VISIT_TABLE || "Confirmations de visite";

export type VisitState = {
  ok: boolean;
  error?: "missing" | "terms" | "signature" | "rate" | "generic";
  reference?: string;
};

const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const isPng = (v: string) =>
  v.startsWith("data:image/png;base64,") && v.length > 200 && v.length < 1_500_000;

// Max 5 submissions per IP per 10 minutes (in memory, like the other forms).
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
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

export async function submitVisitConfirmation(
  _prev: VisitState,
  formData: FormData
): Promise<VisitState> {
  const str = (k: string, max = 300) => String(formData.get(k) || "").trim().slice(0, max);

  // Honeypot: bots fill this hidden field; humans never see it.
  if (str("company") !== "") return { ok: true, reference: "CV-00000" };

  const firstName = str("firstName", 80);
  const lastName = str("lastName", 80);
  const phone = str("phone", 40);
  const email = str("email", 160);
  const address = str("address", 200);
  const visitDate = /^\d{4}-\d{2}-\d{2}$/.test(str("visitDate")) ? str("visitDate") : "";
  if (!firstName || !lastName || phone.length < 6 || !isEmail(email) || !address || !visitDate) {
    return { ok: false, error: "missing" };
  }

  if (visitTermsFr.some((t) => formData.get(t.name) !== "on") || formData.get("consent") !== "on") {
    return { ok: false, error: "terms" };
  }

  const signedName = str("signName", 120);
  const signature = str("signature", 1_500_000);
  if (signedName.length < 3 || !isPng(signature)) return { ok: false, error: "signature" };

  const h = await headers();
  const ip =
    (h.get("x-forwarded-for") || "").split(",")[0].trim() || h.get("x-real-ip") || "unknown";
  if (rateLimited(ip)) return { ok: false, error: "rate" };

  const reference = makeReference();
  const signedAt = new Date();
  const rentRaw = str("rent").replace(/['’\s]/g, "").replace(",", ".");
  const rent = rentRaw && Number.isFinite(Number(rentRaw)) ? Math.round(Number(rentRaw)) : undefined;

  // Field names must match the "Confirmations de visite" table.
  const fields: AirtableFields = {
    "Nom complet": `${firstName} ${lastName}`,
    "Téléphone": phone,
    "E-mail": email,
    "Adresse du bien visité": address,
    "Date de la visite": visitDate,
    "Accepte la commission": true,
    "Accepte le non-contournement": true,
    "Accepte la confidentialité": true,
    "Signature (nom et prénom)": signedName,
    "Date de signature": signedAt.toISOString(),
    Source: "Site florissantimmobilier.ch",
    Notes: [
      `Référence : ${reference}`,
      `Signé en ligne le ${signedAt.toLocaleString("fr-CH", { timeZone: "Europe/Zurich" })}`,
      `Langue : ${str("locale") === "en" ? "EN" : "FR"} — IP : ${ip}`,
      "",
      "Conditions acceptées (version française) :",
      ...visitTermsFr.map((t) => `${t.title} — ${t.text}`),
    ].join("\n"),
  };
  const put = (name: string, value: string | number | undefined) => {
    if (value !== undefined && value !== "") fields[name] = value;
  };
  put("Régie / propriétaire", str("landlord", 160));
  put("Nombre de pièces", str("rooms", 20));
  put("Loyer mensuel", rent);
  put("Lieu", str("place", 80));

  const id = await createCrmRecord(fields, VISIT_TABLE);
  if (!id) return { ok: false, error: "generic" };

  // The drawn signature goes into the "Signature manuscrite" attachment field.
  const png = Uint8Array.from(Buffer.from(signature.split(",")[1] ?? "", "base64"));
  await uploadCrmAttachment(id, "Signature manuscrite", {
    name: `signature-${reference}.png`,
    type: "image/png",
    bytes: png,
  });

  return { ok: true, reference };
}
