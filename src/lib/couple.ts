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
