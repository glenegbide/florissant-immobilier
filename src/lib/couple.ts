// Couples: régies need both people on the file. If the client is married,
// in a registered partnership, or the household has 2+ adults, the second
// person's details (including their phone) are required.

const COUPLE_STATUSES = new Set(["Marié·e", "Partenariat", "Married", "Registered partnership"]);

export function needsSecondPerson(civilStatus: unknown, adults: unknown): boolean {
  const n = Number(String(adults ?? "").replace(/[^\d]/g, ""));
  return COUPLE_STATUSES.has(String(civilStatus ?? "").trim()) || (Number.isFinite(n) && n >= 2);
}

export const COUPLE_TEXT = {
  fr: {
    notice:
      "Vous êtes marié·e, en partenariat ou 2 adultes : les régies demandent les informations de l'autre personne. Cochez la case ci-dessous et remplissez ses coordonnées (nom, téléphone, revenus…).",
    error:
      "Il manque la 2e personne : comme vous êtes en couple ou 2 adultes, ajoutez ses informations, y compris son numéro de téléphone.",
  },
  en: {
    notice:
      "You are married, in a partnership or 2 adults: agencies need the other person's details. Tick the box below and fill in their details (name, phone, income…).",
    error:
      "The second person is missing: as you are a couple or 2 adults, please add their details, including their phone number.",
  },
} as const;
