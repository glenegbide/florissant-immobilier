"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { headers } from "next/headers";
import { createCrmRecord, uploadCrmAttachment, type AirtableFields } from "@/lib/airtable";
import { dossierPayment, siteUrl } from "@/lib/site";
import { parseAmount, screen, type ScreeningResult } from "@/lib/screening";
import { readUploads, saveDossierFiles, type StoredFile } from "@/lib/dossier-files";
import { buildSignedPdf } from "@/lib/dossier-pdf";
import { createPaymentLink } from "@/lib/payrexx";
import { readPrestations } from "@/lib/prestations";
import { HOUSEHOLD_LABEL_FR, needsSecondPerson } from "@/lib/couple";

export type DossierState = {
  ok: boolean;
  error?: "generic" | "network" | "consent" | "rate" | "formula" | "signature" | "documents" | "missing";
  reference?: string;
  formula?: "A" | "B" | "R";
  firstName?: string;
  /** Inscription only: refused by the 3× income / debts / welfare check. */
  blocked?: ScreeningResult["reasons"];
  /** Inscription only: TWINT / card payment page (Payrexx), when configured. */
  payLink?: string | null;
};

function isEmail(v: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
}

// Max 30 submissions per IP per 10 minutes (in memory, like the contact form).
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 30; // generous: retries and families on one Wi-Fi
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
    for (const [k, v] of hits) {
      if (v.every((t) => now - t >= WINDOW_MS)) hits.delete(k);
    }
  }
  return false;
}

function makeReference(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(5));
  return "FL-" + Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

const FORMULA_LABEL = {
  A: "A — CHF 360 + 1 mois de loyer",
  B: "B — 12 % du loyer annuel",
  R: "R — Sans frais (1 mois de loyer, CHF 25/visite si échec)",
} as const;

const REASON_LABEL = {
  debts: "poursuites déclarées",
  welfare: "aide sociale (Hospice) déclarée",
  income: "revenus inférieurs à 3× le loyer maximum",
} as const;

// Documents asked on the inscription page → Airtable attachment field.
const DOC_FIELDS = [
  { input: "docId", airtable: "Pièces d'identité", required: true },
  { input: "docDebts", airtable: "Attestation de non-poursuite", required: true },
  { input: "docIncome", airtable: "Fiches de salaire", required: true },
] as const;

const isPng = (v: string) => v.startsWith("data:image/png;base64,") && v.length > 200 && v.length < 1_500_000;

async function submitDossierInner(
  _prev: DossierState,
  formData: FormData
): Promise<DossierState> {
  const str = (k: string, max = 300) =>
    String(formData.get(k) || "").trim().slice(0, max);
  // "5'000.-", "3.500", "5 000 €", "CHF 2500"… all read correctly.
  const num = (k: string): number | undefined => parseAmount(str(k));
  const date = (k: string): string | undefined => {
    const v = str(k);
    return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined;
  };

  // No honeypot drop here: phones auto-filled the old hidden "company" field
  // with the client's employer, and real signed registrations were thrown
  // away. This form needs a drawn signature and documents, so bots are not
  // a real risk; every submission is kept.

  // "offer" = no-fee registration page: same checks as the inscription, no CHF 360.
  const offer = str("mode") === "offer";
  const inscription = str("mode") === "inscription" || offer;

  if (formData.get("consent") !== "on" || formData.get("mandate") !== "on") {
    return { ok: false, error: "consent" };
  }

  // The inscription page always uses formula A (CHF 360 + one month's rent).
  const formula = offer ? "R" : inscription ? "A" : str("formula");
  if (formula !== "A" && formula !== "B" && formula !== "R") return { ok: false, error: "formula" };

  const firstName = str("firstName", 80);
  const lastName = str("lastName", 80);
  const email = str("email", 160);
  const phone = str("phone", 40);
  if (!firstName || !lastName || !isEmail(email) || phone.length < 6) {
    return { ok: false, error: "generic" };
  }

  const hasSecond = formData.get("hasSecond") === "on" && str("c2LastName") !== "";
  const c2Role = str("c2Role") === "guarantor" ? "guarantor" : "co";

  // ── Inscription: required answers, signature(s) and documents ──
  const sig1 = str("signature1", 1_500_000);
  const sig2 = str("signature2", 1_500_000);
  let docs: StoredFile[] = [];
  if (inscription) {
    if (num("maxRent") === undefined || num("income") === undefined || !str("debts") || !str("welfare")) {
      return { ok: false, error: "missing" };
    }
    if (hasSecond && (!str("c2Debts") || !str("c2Welfare"))) return { ok: false, error: "missing" };
    if (!isPng(sig1) || (hasSecond && !isPng(sig2))) return { ok: false, error: "signature" };
    for (const d of DOC_FIELDS) {
      const files = await readUploads(formData, d.input);
      if (d.required && files.length === 0) return { ok: false, error: "documents" };
      docs = docs.concat(files);
    }
  }

  const h = await headers();
  const ip =
    (h.get("x-forwarded-for") || "").split(",")[0].trim() ||
    h.get("x-real-ip") ||
    "unknown";
  if (rateLimited(ip)) return { ok: false, error: "rate" };

  const locale = str("locale") === "en" ? "en" : "fr";
  const reference = makeReference();

  const check = screen({
    maxRent: num("maxRent"),
    income: num("income"),
    debts: str("debts") === "yes",
    welfare: str("welfare") === "yes",
    second: hasSecond
      ? { role: c2Role, income: num("c2Income"), debts: str("c2Debts") === "yes", welfare: str("c2Welfare") === "yes" }
      : null,
  });
  const blocked = inscription && !check.ok;
  const checkText = check.ok
    ? `Conforme — revenus ${check.ratio ?? "?"}× le loyer maximum`
    : `Bloqué — ${check.reasons.map((r) => REASON_LABEL[r]).join(", ")}` +
      (check.ratio !== null ? ` (revenus ${check.ratio}× le loyer)` : "");

  // ── Airtable fields (names must match the "Clients" table) ──
  const fields: AirtableFields = {
    Client: `${lastName} ${firstName}`,
    Statut: "Nouveau",
    "Date de soumission": new Date().toISOString(),
    Langue: locale.toUpperCase(),
    Formule: FORMULA_LABEL[formula],
    "Mandat accepté": true,
    Paiement: formula === "A" && !blocked ? "En attente" : "Non requis",
    "Montant dû": formula === "A" && !blocked ? dossierPayment.amount : 0,
    "Prénom": firstName,
    Nom: lastName,
    "Téléphone": phone,
    "E-mail": email,
    "Référence": reference,
    Source: offer
      ? "Inscription sans frais (site)"
      : inscription
        ? "Inscription relocation (site)"
        : "Formulaire site",
    "Contrôle dossier": check.ok ? "Conforme" : "Bloqué",
    "Motif du contrôle": checkText,
  };
  const put = (name: string, value: string | number | undefined) => {
    if (value !== undefined && value !== "") fields[name] = value;
  };
  put("Revenu / loyer max", check.ratio ?? undefined);
  put("Date de naissance", date("birthDate"));
  put("Nationalité", str("nationality"));
  put("État civil", str("civilStatus"));
  put("Permis de séjour", str("permit"));
  put("Échéance du permis", date("permitExpiry"));
  put("Adresse actuelle", str("address"));
  put("NPA / Localité", str("city"));
  put("Régie ou bailleur actuel", str("landlord"));
  put("Loyer actuel", num("currentRent"));
  put("Dans le logement depuis", str("since"));
  put("Motif du changement", str("reason"));
  put("Statut professionnel", str("workStatus"));
  put("Profession", str("profession"));
  put("Employeur", str("employer"));
  put("Adresse de l'employeur", str("employerAddress"));
  put("En poste depuis", str("employedSince"));
  put("Revenu mensuel net", num("income"));
  put("Autres revenus", num("otherIncome"));
  put("Poursuites", str("debts") === "yes" ? "Oui" : "Non");
  if (str("welfare")) put("Aide sociale (Hospice)", str("welfare") === "yes" ? "Oui" : "Non");
  put("Nombre de pièces", str("rooms"));
  put("Loyer maximum", num("maxRent"));
  put("Secteurs souhaités", str("areas", 1000));
  put("Secteurs exclus", str("excludedAreas", 1000));
  put("Date d'entrée souhaitée", date("moveIn"));
  put("Critères spécifiques", str("criteria", 2000));
  put("Adultes", num("adults"));
  put("Enfants", num("children"));
  put("Animaux", str("pets"));
  put("Véhicules", num("vehicles"));
  // Revenus et prestations (chômage, AVS, AI, pensions, allocations…)
  const prest = readPrestations(formData);
  if (prest.text) put("Prestations et revenus", prest.text);
  const household = HOUSEHOLD_LABEL_FR[str("household")];
  if (household) put("Situation du ménage", household);
  if (hasSecond) {
    put("C2 Rôle", c2Role === "guarantor" ? "Garant" : "Conjoint·e / co-titulaire");
    put("C2 Prénom", str("c2FirstName", 80));
    put("C2 Nom", str("c2LastName", 80));
    put("C2 Téléphone", str("c2Phone", 40));
    put("C2 E-mail", isEmail(str("c2Email")) ? str("c2Email") : "");
    put("C2 Date de naissance", date("c2BirthDate"));
    put("C2 Nationalité", str("c2Nationality"));
    put("C2 Permis de séjour", str("c2Permit"));
    put("C2 Profession", str("c2Profession"));
    put("C2 Employeur", str("c2Employer"));
    put("C2 Revenu mensuel net", num("c2Income"));
    put("C2 Poursuites", str("c2Debts") === "yes" ? "Oui" : "Non");
    if (str("c2Welfare")) put("C2 Aide sociale (Hospice)", str("c2Welfare") === "yes" ? "Oui" : "Non");
  }

  // ── Signed PDF + documents, stored privately on the server ──
  let pdfBytes: Uint8Array | null = null;
  let savedFiles: string[] = [];
  if (inscription) {
    const c2Label = hasSecond ? (c2Role === "guarantor" ? "Garant" : "Co-titulaire") : null;
    const yn = (k: string) => (str(k) === "yes" ? "Oui" : str(k) === "no" ? "Non" : "");
    const money = (k: string) => (num(k) !== undefined ? `CHF ${num(k)}` : "");
    try {
      pdfBytes = await buildSignedPdf({
        reference,
        date: new Date(),
        place: str("place", 80) || "Genève",
        c2Label,
        extra: prest.rows,
        search: [
          ["Pièces", str("rooms")],
          ["Loyer maximum c.c.", money("maxRent")],
          ["Secteurs souhaités", str("areas")],
          ["Secteurs exclus", str("excludedAreas")],
          ["Entrée souhaitée", date("moveIn") ?? ""],
          ["Critères", str("criteria")],
          ["Situation", HOUSEHOLD_LABEL_FR[str("household")] ?? "-"],
          ["Ménage", `${num("adults") ?? "-"} adulte(s), ${num("children") ?? 0} enfant(s), animaux : ${str("pets") || "-"}`],
        ],
        rows: [
          ["Nom, prénom", `${lastName} ${firstName}`, `${str("c2LastName")} ${str("c2FirstName")}`],
          ["Date de naissance", date("birthDate") ?? "", date("c2BirthDate") ?? ""],
          ["Nationalité", str("nationality"), str("c2Nationality")],
          ["Permis", str("permit"), str("c2Permit")],
          ["Téléphone", phone, str("c2Phone")],
          ["E-mail", email, str("c2Email")],
          ["Adresse actuelle", `${str("address")} ${str("city")}`, ""],
          ["Régie actuelle / loyer", `${str("landlord")} ${money("currentRent")}`, ""],
          ["Statut / profession", `${str("workStatus")} ${str("profession")}`, str("c2Profession")],
          ["Employeur", str("employer"), str("c2Employer")],
          ["Revenu mensuel net", money("income"), money("c2Income")],
          ["Poursuites", yn("debts"), yn("c2Debts")],
          ["Aide sociale (Hospice)", yn("welfare"), yn("c2Welfare")],
        ],
        check: checkText,
        terms: [
          "Mandat de recherche de 3 mois, canton de Genève et 10 km, Nyon inclus.",
          ...(offer
            ? [
                "Aucuns frais d'ouverture de dossier.",
                "Commission : un mois de loyer charges comprises (hors TVA), due à la signature d'un bail pour un bien présenté par Florissant Immobilier International.",
                "Si le mandant, après avoir accepté par écrit (e-mail, WhatsApp, SMS) le dépôt de son dossier pour un bien, refuse le bail qui lui est attribué, la commission d'un mois de loyer charges comprises est due.",
                "Si le mandat prend fin ou est résilié sans qu'un logement ait été trouvé, chaque visite effectuée est facturée CHF 25.–.",
              ]
            : [
                "Frais d'ouverture de dossier CHF 360.– TVA comprise, acquis au mandataire et non déduits de la commission.",
                "Commission : un mois de loyer charges comprises (hors TVA), due à la signature d'un bail pour un bien présenté par Florissant Immobilier International.",
              ]),
          "Le mandant informe le mandataire de toute candidature déposée ailleurs et, immédiatement, de tout retrait d'une candidature déposée ; à défaut, un mois de loyer charges comprises est dû.",
          "Le mandant certifie l'exactitude des renseignements et autorise leur transmission aux régies et bailleurs concernés. Conditions complètes : florissantimmobilier.ch/documents/mandat-de-recherche.pdf",
        ],
        signature1: sig1,
        signature2: hasSecond ? sig2 : null,
      });
    } catch (e) {
      console.error("[dossier] pdf failed", e);
    }
    try {
      const all = pdfBytes
        ? [...docs, { field: "mandat-signe", name: `${reference}.pdf`, type: "application/pdf", bytes: pdfBytes }]
        : docs;
      savedFiles = await saveDossierFiles(reference, all);
    } catch (e) {
      console.error("[dossier] file save failed", e);
    }
  }

  const recordId = await createCrmRecord(fields);
  const crmOk = recordId !== null;

  // Attach documents in Airtable after the response (uploads can take a few seconds).
  if (recordId && inscription) {
    after(async () => {
      if (pdfBytes) {
        await uploadCrmAttachment(recordId, "Mandat et fiche signés (PDF)", {
          name: `Inscription-${reference}.pdf`,
          type: "application/pdf",
          bytes: pdfBytes,
        }, undefined, `Copie sur le site : /admin/dossiers/${reference}`);
      }
      for (const f of docs) {
        const target = DOC_FIELDS.find((d) => d.input === f.field)?.airtable;
        if (target) await uploadCrmAttachment(recordId, target, f, undefined, `Copie sur le site : /admin/dossiers/${reference}`);
      }
    });
  }

  // ── Backup copy in the admin inbox (always, even if Airtable is down) ──
  const summary = Object.entries(fields)
    .filter(([k]) => !["Client", "Statut", "Source"].includes(k))
    .map(([k, v]) => `${k} : ${v === true ? "oui" : v}`)
    .join("\n");
  const fileNote = savedFiles.length
    ? `\n\nDocuments (${savedFiles.length}) : /admin/dossiers/${reference}`
    : "";
  let dbOk = true;
  try {
    await prisma.message.create({
      data: {
        type: inscription ? "inscription" : "dossier",
        name: `${firstName} ${lastName}`,
        email,
        phone,
        reference,
        subject: `${offer ? "Inscription sans frais" : inscription ? "Inscription relocation" : "Dossier locataire"} ${reference} — ${
          inscription ? `${offer ? "SANS FRAIS — " : ""}${blocked ? "❌ BLOQUÉ" : "✅ conforme"}` : `Formule ${formula}`
        }${crmOk ? "" : " — ⚠ non transmis à Airtable"}`,
        body: summary + fileNote,
        preferredContact: "whatsapp",
        locale,
      },
    });
    revalidatePath("/admin/messages");
    revalidatePath("/admin", "layout");
  } catch (e) {
    console.error("[dossier] backup save failed", e);
    dbOk = false;
  }

  // The submission must be stored somewhere, otherwise ask the client to retry.
  if (!crmOk && !dbOk) return { ok: false, error: "generic" };

  if (blocked) return { ok: true, reference, formula, firstName, blocked: check.reasons };

  let payLink: string | null = null;
  if (inscription && !offer) {
    const base = `${siteUrl}/${locale}/inscription`;
    payLink = await createPaymentLink({
      reference,
      amountChf: dossierPayment.amount,
      purpose: `Florissant Immobilier — ouverture de dossier ${reference}`,
      email,
      firstName,
      lastName,
      successUrl: `${base}?paiement=ok&ref=${reference}`,
      failedUrl: `${base}?paiement=annule&ref=${reference}`,
    });
  }

  return { ok: true, reference, formula, firstName, payLink };
}

// ─────────────────────────────────────────────────────────────────────────────
// Nothing is ever lost: whatever goes wrong (missing answer, missing signature
// or document, too many tries, server error), everything the client sent is
// saved in Airtable as an "Incomplet" record, plus a copy in the admin inbox.
// The client still sees the error so they can fix it and send again.
// ─────────────────────────────────────────────────────────────────────────────

const FAIL_REASON: Record<string, string> = {
  consent: "conditions / mandat non cochés",
  formula: "formule non choisie",
  generic: "nom, e-mail ou téléphone manquant ou invalide, ou erreur du serveur",
  missing: "réponses obligatoires manquantes (loyer max, revenu, poursuites ou aide sociale)",
  signature: "signature manquante",
  documents: "documents obligatoires manquants",
  rate: "trop d'envois en peu de temps",
  second: "2e personne manquante (couple marié ou non, partenariat, colocation, 2 adultes) ou son téléphone manque",
  network: "erreur pendant l'envoi",
  crash: "erreur du serveur pendant le traitement",
};

async function saveIncompleteDossier(formData: FormData, reason: string): Promise<void> {
  const str = (k: string, max = 2000) => String(formData.get(k) || "").trim().slice(0, max);
  const firstName = str("firstName", 80);
  const lastName = str("lastName", 80);
  const email = str("email", 160);
  const phone = str("phone", 40);
  const reference = makeReference();
  const mode = str("mode") || "dossier";
  const offeredFlag = mode === "offer" || str("offered") === "1";

  const answers: string[] = [];
  const fileLines: string[] = [];
  for (const [k, v] of formData.entries()) {
    if (typeof v === "string") {
      if (!v.trim() || k.startsWith("signature") || k.startsWith("$ACTION") || k === "fl_trap_x9") continue;
      answers.push(`${k} : ${v.trim().slice(0, 500)}`);
    } else if (v.size > 0) {
      fileLines.push(`${k} : ${v.name} (${Math.round(v.size / 1024)} Ko)`);
    }
  }
  const signed = isPng(str("signature1", 1_500_000)) ? "oui" : "non";

  const notes = [
    `⚠ ENVOI NON ABOUTI — ${FAIL_REASON[reason] ?? reason}.`,
    "Le client a vu un message d'erreur : il a peut-être renvoyé le formulaire ensuite (vérifier les doublons).",
    `Signature dessinée : ${signed}`,
    "",
    "Réponses envoyées :",
    ...answers,
    "",
    `Documents envoyés (${fileLines.length}) :`,
    ...(fileLines.length ? fileLines : ["aucun"]),
  ].join("\n");

  const fields: AirtableFields = {
    Client: `${lastName} ${firstName}`.trim() || phone || email || "Client inconnu",
    Statut: "Incomplet",
    "Date de soumission": new Date().toISOString(),
    Langue: str("locale") === "en" ? "EN" : "FR",
    "Référence": reference,
    Source: `⚠ Envoi non abouti (${offeredFlag ? "inscription offerte" : mode === "inscription" ? "inscription" : "dossier"})`,
    Notes: notes,
  };
  if (firstName) fields["Prénom"] = firstName;
  if (lastName) fields.Nom = lastName;
  if (phone) fields["Téléphone"] = phone;
  if (isEmail(email)) fields["E-mail"] = email;

  // Keep the documents on the server too.
  let docs: StoredFile[] = [];
  try {
    for (const d of DOC_FIELDS) docs = docs.concat(await readUploads(formData, d.input));
    await saveDossierFiles(reference, docs);
  } catch (e) {
    console.error("[dossier] incomplete: file save failed", e);
  }

  const recordId = await createCrmRecord(fields);
  if (recordId) {
    const where = `Copie sur le site : /admin/dossiers/${reference}`;
    after(async () => {
      const sig = str("signature1", 1_500_000);
      if (isPng(sig)) {
        await uploadCrmAttachment(recordId, "Mandat et fiche signés (PDF)", {
          name: `signature-${reference}.png`,
          type: "image/png",
          bytes: Uint8Array.from(Buffer.from(sig.split(",")[1] ?? "", "base64")),
        }, undefined, where);
      }
      for (const f of docs) {
        const target = DOC_FIELDS.find((d) => d.input === f.field)?.airtable;
        if (target) await uploadCrmAttachment(recordId, target, f, undefined, where);
      }
    });
  }

  try {
    await prisma.message.create({
      data: {
        type: "inscription",
        name: `${firstName} ${lastName}`.trim() || "Client inconnu",
        email: email || "inconnu@florissantimmobilier.ch",
        phone: phone || null,
        reference,
        subject: `⚠ Envoi non abouti ${reference} — ${FAIL_REASON[reason] ?? reason}${recordId ? "" : " — ⚠ non transmis à Airtable"}`,
        body: notes + (docs.length ? `\n\nDocuments : /admin/dossiers/${reference}` : ""),
        preferredContact: "whatsapp",
        locale: str("locale") === "en" ? "en" : "fr",
      },
    });
    revalidatePath("/admin/messages");
    revalidatePath("/admin", "layout");
  } catch (e) {
    console.error("[dossier] incomplete: backup save failed", e);
  }
}

export async function submitDossier(prev: DossierState, formData: FormData): Promise<DossierState> {
  // Couple / 2 adults: the second person (with a phone number) is required.
  const mode = String(formData.get("mode") || "");
  if (mode === "inscription" || mode === "offer") {
    const hasSecond = formData.get("hasSecond") === "on" && String(formData.get("c2LastName") || "").trim() !== "";
    const c2Phone = String(formData.get("c2Phone") || "").replace(/[^\d+]/g, "");
    if (
      (needsSecondPerson(formData.get("civilStatus"), formData.get("adults"), formData.get("household")) && !hasSecond) ||
      (hasSecond && c2Phone.length < 6)
    ) {
      await saveIncompleteDossier(formData, "second").catch((err) => console.error(err));
      return { ok: false, error: "missing", needSecond: true } as DossierState;
    }
  }
  let result: DossierState;
  try {
    result = await submitDossierInner(prev, formData);
  } catch (e) {
    console.error("[dossier] submit crashed", e);
    result = { ok: false, error: "generic" };
    await saveIncompleteDossier(formData, "crash").catch((err) => console.error(err));
    return result;
  }
  if (!result.ok) {
    await saveIncompleteDossier(formData, result.error ?? "generic").catch((err) => console.error(err));
  }
  return result;
}
