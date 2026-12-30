import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { createCrmRecord, uploadCrmAttachment, type AirtableFields } from "@/lib/airtable";
import { AGREEMENT_VERSION, agreementTextFr, introducerDomainsFr } from "@/lib/introducer-i18n";

// Airtable table "Apporteurs d'affaires" in the Florissant CRM base.
const INTRODUCER_TABLE = process.env.AIRTABLE_INTRODUCER_TABLE || "Apporteurs d'affaires";

export type IntroducerState = {
  ok: boolean;
  error?: "missing" | "terms" | "signature" | "generic" | "network";
  reference?: string;
};

const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const isPng = (v: string) =>
  v.startsWith("data:image/png;base64,") && v.length > 200 && v.length < 1_500_000;

function makeReference(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(5));
  return "AP-" + Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

const PROBLEM_LABEL = {
  missing: "prénom, nom, téléphone, e-mail ou adresse manquant ou invalide",
  terms: "accord non coché",
  signature: "signature (nom tapé ou signature dessinée) manquante",
} as const;

/** Every submission is saved in Airtable, complete or not: nothing is ever
 *  thrown away. An incomplete one is saved with Statut "Incomplet" and the
 *  person sees what to fix. If Airtable is down, a copy goes to the admin inbox. */
export async function submitIntroducer(formData: FormData, h: Headers): Promise<IntroducerState> {
  const str = (k: string, max = 300) => String(formData.get(k) || "").trim().slice(0, max);
  const ticked = (k: string) => formData.get(k) === "on";

  const firstName = str("firstName", 80);
  const lastName = str("lastName", 80);
  const phone = str("phone", 40);
  const email = str("email", 160);
  const address = str("address", 250);
  const birthDate = /^\d{4}-\d{2}-\d{2}$/.test(str("birthDate")) ? str("birthDate") : "";
  const signedName = str("signName", 120);
  const signature = str("signature", 1_500_000);
  // The form sends the position in the list, the same in French and English.
  const domains = formData
    .getAll("domains")
    .map((v) => introducerDomainsFr[Number(v)])
    .filter(Boolean);

  const problem: keyof typeof PROBLEM_LABEL | null =
    !firstName || !lastName || phone.length < 6 || !isEmail(email) || address.length < 5
      ? "missing"
      : !ticked("acceptPenalty") || !ticked("acceptAll") || !ticked("consent")
        ? "terms"
        : signedName.length < 3 || !isPng(signature)
          ? "signature"
          : null;

  const ip =
    (h.get("x-forwarded-for") || "").split(",")[0].trim() || h.get("x-real-ip") || "inconnue";
  const reference = makeReference();
  const sentAt = new Date().toLocaleString("fr-CH", { timeZone: "Europe/Zurich" });

  const fields: AirtableFields = {
    "Prénom et nom": `${firstName} ${lastName}`.trim() || signedName || phone || email || "Apporteur inconnu",
    Statut: problem ? "Incomplet" : "Nouveau",
    Référence: reference,
    "Preuve de signature": [
      problem ? `⚠ NON SIGNÉ VALABLEMENT : ${PROBLEM_LABEL[problem]}` : `Signé en ligne le ${sentAt}`,
      `Référence : ${reference}`,
      `Envoyé le ${sentAt} depuis florissantimmobilier.ch`,
      `Langue affichée : ${str("locale") === "en" ? "anglais" : "français"}. Adresse IP : ${ip}`,
      `${ticked("acceptPenalty") ? "✔" : "✘"} Article 5 (pénalité de CHF 5'000)`,
      `${ticked("acceptAll") ? "✔" : "✘"} Tout l'accord de confidentialité`,
      "",
      `Texte de l'accord (version du ${AGREEMENT_VERSION}) :`,
      "",
      agreementTextFr,
    ].join("\n"),
  };
  if (problem) {
    fields.Notes = `⚠ ENVOI INCOMPLET : ${PROBLEM_LABEL[problem]}. La personne a vu un message d'erreur et a peut-être renvoyé le formulaire (vérifier les doublons).`;
  }
  const put = (name: string, value: string) => {
    if (value) fields[name] = value;
  };
  put("Téléphone", phone);
  if (isEmail(email)) put("E-mail", email);
  put("Adresse complète", address);
  put("Date de naissance", birthDate);
  put("Signature (nom et prénom)", signedName);
  put("Lieu", str("place", 80));
  if (domains.length) fields.Domaines = domains;
  if (ticked("acceptPenalty")) {
    fields["Article 5 (pénalité)"] = "Oui, j'ai lu et j'accepte la pénalité de CHF 5'000";
  }
  if (ticked("acceptAll")) {
    fields["Accord de confidentialité"] = "Oui, j'accepte tout l'accord de confidentialité";
  }

  const id = await createCrmRecord(fields, INTRODUCER_TABLE);

  if (id && isPng(signature)) {
    await uploadCrmAttachment(
      id,
      "Signature manuscrite",
      {
        name: `signature-${reference}.png`,
        type: "image/png",
        bytes: Uint8Array.from(Buffer.from(signature.split(",")[1] ?? "", "base64")),
      },
      INTRODUCER_TABLE
    );
  }

  let saved = Boolean(id);
  if (!id) {
    // Airtable unreachable: keep a full copy, drawn signature included, in the admin inbox.
    try {
      await prisma.message.create({
        data: {
          type: "introducer",
          name: String(fields["Prénom et nom"]),
          email: isEmail(email) ? email : "inconnu@florissantimmobilier.ch",
          phone: phone || null,
          reference,
          subject: `Apporteur d'affaires ${reference}${problem ? " — ⚠ incomplet" : ""} — ⚠ non transmis à Airtable`,
          body:
            Object.entries(fields)
              .map(([k, v]) => `${k} : ${Array.isArray(v) ? v.join(", ") : v}`)
              .join("\n") + (isPng(signature) ? `\n\nSignature dessinée (image) :\n${signature}` : ""),
          preferredContact: "whatsapp",
          locale: str("locale") === "en" ? "en" : "fr",
        },
      });
      revalidatePath("/admin/messages");
      revalidatePath("/admin", "layout");
      saved = true;
    } catch (e) {
      console.error("[introducer] backup save failed", e);
    }
  }

  if (problem) return { ok: false, error: problem };
  if (!saved) return { ok: false, error: "generic" };
  return { ok: true, reference };
}
