// "Revenus et prestations": the extra questions Geneva régies ask
// (chômage, AVS, AI, pensions, allocations…). Same list on the online
// inscription, the signed PDF, Airtable and the paper form.
// Hospice général is not repeated here: it is already asked (and checked)
// in the "Situation professionnelle" section.

export type Prestation = { key: string; fr: string; en: string };

export const PRESTATIONS: Prestation[] = [
  { key: "chomage", fr: "Indemnités chômage", en: "Unemployment benefits" },
  { key: "avs", fr: "A.V.S. (rente de vieillesse)", en: "AVS (old-age pension)" },
  { key: "lpp", fr: "Pension 2e pilier", en: "Occupational pension (2nd pillar)" },
  { key: "ai", fr: "Prestation assurance invalidité (AI)", en: "Disability insurance (AI) benefits" },
  { key: "spc", fr: "Prestations complémentaires (SPC)", en: "Supplementary benefits (SPC)" },
  { key: "subside", fr: "Subside du groupe familial", en: "Family health-insurance subsidy" },
  { key: "allocFam", fr: "Allocations familiales / études", en: "Family / study allowances" },
  { key: "pensionVersee", fr: "Pension alimentaire versée", en: "Alimony / child support paid" },
  { key: "pensionRecue", fr: "Pension alimentaire reçue / aide familiale reçue", en: "Alimony / family support received" },
  { key: "bourse", fr: "Bourse d'études", en: "Study grant" },
  { key: "allocLogement", fr: "Allocation logement", en: "Housing allowance" },
];

export const PRESTATION_WHO = {
  fr: { c1: "Moi", c2: "2e personne", child: "Enfant" },
  en: { c1: "Me", c2: "Second person", child: "Child" },
} as const;

export const PRESTATIONS_TEXT = {
  fr: {
    title: "Revenus et prestations",
    hint: "Les régies le demandent : indiquez si quelqu'un du ménage reçoit ou verse l'un de ces montants. Joignez les justificatifs avec vos documents.",
    yes: "Oui",
    no: "Non",
    who: "Pour qui",
    amount: "Montant (CHF / mois)",
  },
  en: {
    title: "Income and benefits",
    hint: "Agencies ask for this: tell us if anyone in your household receives or pays any of these amounts. Add the proofs with your documents.",
    yes: "Yes",
    no: "No",
    who: "For whom",
    amount: "Amount (CHF / month)",
  },
} as const;

/** Reads the answers from a submitted form. `rows` are for the signed PDF. */
export function readPrestations(fd: FormData): { text: string; rows: [string, string][]; answered: number } {
  const get = (k: string) => String(fd.get(k) || "").trim().slice(0, 120);
  const who = PRESTATION_WHO.fr;
  const rows: [string, string][] = [];
  const lines: string[] = [];
  let answered = 0;
  for (const p of PRESTATIONS) {
    const v = get(`prest_${p.key}`);
    if (v) answered++;
    if (v === "yes") {
      const w = get(`prest_${p.key}_who`);
      const amount = get(`prest_${p.key}_amount`);
      const value = [
        "Oui",
        w ? (who as Record<string, string>)[w] ?? w : "",
        amount ? `CHF ${amount} / mois` : "montant non indiqué",
      ]
        .filter(Boolean)
        .join(" — ");
      rows.push([p.fr, value]);
      lines.push(`${p.fr} : ${value}`);
    } else if (v === "no") {
      rows.push([p.fr, "Non"]);
    }
  }
  const text = !answered
    ? ""
    : lines.length
      ? lines.join("\n")
      : "Aucune (toutes les réponses : non)";
  return { text, rows, answered };
}
