// Couples: régies need both people on the file. If the client is married,
// in a registered partnership, or the household has 2+ adults, the second
// person's details (including their phone) are required.

const COUPLE_STATUSES = new Set(["Marié·e", "Partenariat", "Married", "Registered partnership"]);

/** "Vous emménagez…": couple (married or not) and flat-share need the 2nd person. */
export const HOUSEHOLD = {
  fr: {
    label: "Vous emménagez",
    options: [
      ["alone", "Seul·e"],
      ["couple", "En couple (marié·e ou non)"],
      ["flatshare", "En colocation"],
      ["single_parent", "Seul·e avec enfant(s)"],
    ],
  },
  en: {
    label: "You are moving in",
    options: [
      ["alone", "Alone"],
      ["couple", "As a couple (married or not)"],
      ["flatshare", "As flatmates"],
      ["single_parent", "Alone with child(ren)"],
    ],
  },
} as const;

export const HOUSEHOLD_LABEL_FR: Record<string, string> = Object.fromEntries(HOUSEHOLD.fr.options);

export function needsSecondPerson(civilStatus: unknown, adults: unknown, household?: unknown): boolean {
  const n = Number(String(adults ?? "").replace(/[^\d]/g, ""));
  const h = String(household ?? "");
  return (
    h === "couple" ||
    h === "flatshare" ||
    COUPLE_STATUSES.has(String(civilStatus ?? "").trim()) ||
    (Number.isFinite(n) && n >= 2)
  );
}

export const COUPLE_TEXT = {
  fr: {
    notice:
      "Vous emménagez à deux (couple marié ou non, partenariat, colocation ou 2 adultes) : les régies demandent les informations de l'autre personne. Cochez la case ci-dessous et remplissez ses coordonnées (nom, téléphone, revenus…).",
    error:
      "Il manque la 2e personne : comme vous emménagez à deux (couple, colocation ou 2 adultes), ajoutez ses informations, y compris son numéro de téléphone.",
  },
  en: {
    notice:
      "You are moving in with someone (couple married or not, partnership, flatmates or 2 adults): agencies need the other person's details. Tick the box below and fill in their details (name, phone, income…).",
    error:
      "The second person is missing: as you are moving in with someone (couple, flatmates or 2 adults), please add their details, including their phone number.",
  },
} as const;


/** Never refuse a client: list what is missing so we can ask for it. */
export function missingItems(fd: FormData, lang: "fr" | "en" = "fr"): string[] {
  const g = (k: string) => String(fd.get(k) || "").trim();
  const files = (k: string) => fd.getAll(k).filter((v) => typeof v !== "string" && v.size > 0).length;
  const fr = lang === "fr";
  const out: string[] = [];
  const hasSecond = fd.get("hasSecond") === "on" && g("c2LastName") !== "";
  if (needsSecondPerson(fd.get("civilStatus"), fd.get("adults"), fd.get("household")) && !hasSecond)
    out.push(fr ? "Informations de la 2e personne (couple / colocation / 2 adultes), avec son téléphone" : "Second person's details (couple / flatmates / 2 adults), including their phone");
  if (hasSecond && g("c2Phone").replace(/[^\d+]/g, "").length < 6)
    out.push(fr ? "Téléphone de la 2e personne" : "Second person's phone number");
  if (!g("maxRent")) out.push(fr ? "Loyer maximum" : "Maximum rent");
  if (!g("income")) out.push(fr ? "Revenu mensuel net" : "Net monthly income");
  if (!g("debts") || !g("welfare")) out.push(fr ? "Réponses poursuites / aide sociale" : "Debt enforcement / social assistance answers");
  if (hasSecond && (!g("c2Debts") || !g("c2Welfare"))) out.push(fr ? "Réponses poursuites / aide sociale de la 2e personne" : "Second person's debt enforcement / social assistance answers");
  if (!files("docId")) out.push(fr ? "Pièce d'identité / permis de séjour" : "ID / residence permit");
  if (!files("docDebts")) out.push(fr ? "Attestation de non-poursuite (moins de 3 mois)" : "Debt enforcement certificate (less than 3 months old)");
  if (!files("docIncome")) out.push(fr ? "3 dernières fiches de salaire" : "Last 3 payslips");
  if (!g("household")) out.push(fr ? "Situation du ménage (seul·e, couple, colocation…)" : "Household (alone, couple, flatmates…)");
  return out;
}

export const MISSING_TEXT = {
  fr: {
    title: "À compléter",
    intro: "Votre inscription est bien enregistrée. Pour présenter votre dossier aux régies, envoyez-nous encore par WhatsApp (076 452 10 91) ou par e-mail :",
  },
  en: {
    title: "Still needed",
    intro: "Your registration is saved. To present your file to agencies, please still send us by WhatsApp (+41 76 452 10 91) or e-mail:",
  },
} as const;
