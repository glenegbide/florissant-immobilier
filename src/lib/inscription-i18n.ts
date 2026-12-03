// Extra texts for the "Inscription relocation" page (/fr/inscription, /en/registration).
const fr = {
  metaTitle: "Inscription relocation — Florissant Immobilier",
  eyebrow: "Inscription relocation",
  title: "Lancez votre recherche de logement",
  intro:
    "Inscrivez-vous en 8 minutes depuis votre téléphone : vos critères, votre situation, vos documents et votre signature. Nous démarrons votre recherche dès réception.",
  conditionTitle: "Avant de commencer",
  condition:
    "Les régies genevoises demandent un revenu net d'au moins 3 fois le loyer, sans poursuites ni aide sociale. Un garant qui remplit ces conditions peut compléter votre dossier.",
  welfare: "Aide sociale (Hospice général) *",
  welfareC2: "Aide sociale (Hospice général) *",
  checkOk: (r: number) => `Vos revenus représentent ${r}× le loyer maximum : votre dossier est recevable.`,
  checkLow: (r: number) =>
    `Vos revenus représentent ${r}× le loyer maximum. Il faut au moins 3× : baissez le loyer maximum ou ajoutez un co-titulaire ou un garant.`,
  checkBlock: "Avec des poursuites ou l'aide sociale, nous ne pouvons pas présenter votre dossier aux régies.",
  sDocs: "Vos documents",
  docsHint: "Photo ou PDF depuis votre téléphone, 15 Mo maximum par fichier. Ils sont transmis uniquement aux régies concernées.",
  docId: "Pièce d'identité ou permis de séjour (de chaque personne)",
  docDebts: "Attestation de non-poursuite de moins de 3 mois",
  docDebtsHint: "À commander auprès de l'Office cantonal des poursuites de Genève (en ligne).",
  docIncome: "3 dernières fiches de salaire (ou attestation de rentes, dernier bilan)",
  sMandate: "Mandat de recherche",
  mandateTerms: [
    "Mandat de 3 mois, canton de Genève et 10 km alentour, Nyon inclus.",
    "CHF 360.– TVA comprise de frais d'ouverture de dossier, payables maintenant, acquis et non déduits de la commission.",
    "Commission : un mois de loyer charges comprises, due uniquement à la signature d'un bail pour un bien que nous vous présentons.",
    "Vous nous informez de toute candidature déposée ailleurs, et immédiatement de tout retrait d'une candidature déposée par nos soins.",
  ],
  sSign: "Signature",
  place: "Lieu",
  sign1: "Votre signature *",
  sign2: "Signature de la 2e personne *",
  signHint: "Signez avec le doigt dans le cadre",
  clear: "Effacer",
  mandateA: "J'ai lu et j'accepte le ",
  mandateLink: "mandat de recherche",
  mandateB: " et ses conditions ci-dessus.",
  send: "Signer et envoyer mon inscription",
  errSignature: "Merci de signer dans le cadre prévu.",
  errDocuments: "Merci d'ajouter les trois documents obligatoires (PDF ou photo).",
  errMissing: "Merci de compléter le loyer maximum, vos revenus, et les questions sur les poursuites et l'aide sociale.",
  blockedTitle: "Merci pour votre inscription",
  blockedText:
    "Votre situation ne nous permet malheureusement pas de présenter votre dossier aux régies pour le moment : elles demandent un revenu net d'au moins 3 fois le loyer, sans poursuites ni aide sociale. Aucun paiement ne vous est demandé.",
  blockedHint: "Si votre situation évolue ou si vous pouvez présenter un garant, contactez-nous sur WhatsApp.",
  doneTitle: "Inscription reçue",
  doneText: "Votre mandat signé et votre dossier nous ont bien été transmis.",
  payTitle: "Réglez les frais d'ouverture de dossier",
  payIntro: "Votre recherche démarre dès réception des CHF 360.–.",
  payOnline: "Payer CHF 360.– par TWINT ou carte",
  payOr: "Ou par virement bancaire :",
  paidTitle: "Paiement reçu, merci !",
  paidText: "Votre recherche démarre. Nous vous contactons sous 24 heures.",
  cancelledText: "Le paiement n'a pas abouti. Vous pouvez réessayer ou payer par virement : contactez-nous sur WhatsApp.",
};

const en: typeof fr = {
  metaTitle: "Relocation registration — Florissant Immobilier",
  eyebrow: "Relocation registration",
  title: "Start your home search",
  intro:
    "Register in 8 minutes from your phone: your criteria, your situation, your documents and your signature. We start your search as soon as we receive it.",
  conditionTitle: "Before you start",
  condition:
    "Geneva agencies require net income of at least 3 times the rent, with no debt enforcement and no social assistance. A guarantor who meets these conditions can support your application.",
  welfare: "Social assistance (Hospice général) *",
  welfareC2: "Social assistance (Hospice général) *",
  checkOk: (r: number) => `Your income is ${r}× the maximum rent: your application is eligible.`,
  checkLow: (r: number) =>
    `Your income is ${r}× the maximum rent. At least 3× is required: lower the maximum rent or add a co-tenant or guarantor.`,
  checkBlock: "With debt enforcement or social assistance, we cannot present your application to agencies.",
  sDocs: "Your documents",
  docsHint: "Photo or PDF from your phone, 15 MB max per file. They are only shared with the agencies concerned.",
  docId: "ID or residence permit (for each person)",
  docDebts: "Debt enforcement certificate (attestation de non-poursuite) under 3 months old",
  docDebtsHint: "Order it online from the Geneva debt enforcement office (Office cantonal des poursuites).",
  docIncome: "Last 3 pay slips (or pension statement, latest accounts)",
  sMandate: "Search mandate",
  mandateTerms: [
    "3-month mandate, canton of Geneva and 10 km around, Nyon included.",
    "CHF 360.– incl. VAT file-opening fee, payable now, non-refundable and not deducted from the commission.",
    "Commission: one month's rent including charges, due only when you sign a lease for a property we presented.",
    "You tell us about any application made elsewhere, and immediately about withdrawing an application we submitted.",
  ],
  sSign: "Signature",
  place: "Place",
  sign1: "Your signature *",
  sign2: "Second person's signature *",
  signHint: "Sign with your finger in the box",
  clear: "Clear",
  mandateA: "I have read and accept the ",
  mandateLink: "search mandate",
  mandateB: " and its terms above.",
  send: "Sign and send my registration",
  errSignature: "Please sign in the box.",
  errDocuments: "Please add the three required documents (PDF or photo).",
  errMissing: "Please fill in the maximum rent, your income, and the debt enforcement and social assistance questions.",
  blockedTitle: "Thank you for registering",
  blockedText:
    "Unfortunately we cannot present your application to agencies at the moment: they require net income of at least 3 times the rent, with no debt enforcement or social assistance. No payment is due.",
  blockedHint: "If your situation changes or you can provide a guarantor, contact us on WhatsApp.",
  doneTitle: "Registration received",
  doneText: "We have received your signed mandate and your application.",
  payTitle: "Pay the file-opening fee",
  payIntro: "Your search starts as soon as we receive the CHF 360.–.",
  payOnline: "Pay CHF 360.– with TWINT or card",
  payOr: "Or by bank transfer:",
  paidTitle: "Payment received, thank you!",
  paidText: "Your search is starting. We will contact you within 24 hours.",
  cancelledText: "The payment did not go through. You can try again or pay by transfer: contact us on WhatsApp.",
};

export type InscriptionDict = typeof fr;

// "Sans frais" variant (/fr/inscription-offerte, /en/registration-offer):
// no file-opening fee, one month's rent on success, CHF 25 per visit if the
// mandate ends without a home found. Only sent to chosen clients.
const frOffer: InscriptionDict = {
  ...fr,
  metaTitle: "Inscription relocation sans frais — Florissant Immobilier",
  eyebrow: "Inscription relocation — offre sans frais",
  intro:
    "Inscrivez-vous en 8 minutes depuis votre téléphone : vos critères, votre situation, vos documents et votre signature. Aucuns frais d'ouverture de dossier : nous démarrons votre recherche dès réception.",
  mandateTerms: [
    "Mandat de 3 mois, canton de Genève et 10 km alentour, Nyon inclus.",
    "Aucuns frais d'ouverture de dossier.",
    "Commission : un mois de loyer charges comprises, due uniquement à la signature d'un bail pour un bien que nous vous présentons.",
    "Si, après avoir accepté par écrit (e-mail, WhatsApp, SMS) que nous déposions votre dossier pour un bien, vous refusez le bail qui vous est attribué, la commission d'un mois de loyer charges comprises est due.",
    "Si le mandat prend fin ou si vous y mettez fin sans que nous vous ayons trouvé un logement, chaque visite effectuée vous est facturée CHF 25.–.",
    "Vous nous informez de toute candidature déposée ailleurs, et immédiatement de tout retrait d'une candidature déposée par nos soins.",
  ],
  blockedText:
    "Votre situation ne nous permet malheureusement pas de présenter votre dossier aux régies pour le moment : elles demandent un revenu net d'au moins 3 fois le loyer, sans poursuites ni aide sociale.",
  doneText:
    "Votre mandat signé et votre dossier nous ont bien été transmis. Aucun paiement n'est demandé : votre recherche démarre et nous vous contactons sous 24 heures.",
};

const enOffer: InscriptionDict = {
  ...en,
  metaTitle: "Relocation registration, no fee — Florissant Immobilier",
  eyebrow: "Relocation registration — no-fee offer",
  intro:
    "Register in 8 minutes from your phone: your criteria, your situation, your documents and your signature. No file-opening fee: we start your search as soon as we receive it.",
  mandateTerms: [
    "3-month mandate, canton of Geneva and 10 km around, Nyon included.",
    "No file-opening fee.",
    "Commission: one month's rent including charges, due only when you sign a lease for a property we presented.",
    "If, after agreeing in writing (e-mail, WhatsApp, SMS) that we submit your application for a property, you turn down the lease you are offered, the commission of one month's rent including charges is due.",
    "If the mandate ends, or you end it, without us finding you a home, each visit carried out is charged CHF 25.–.",
    "You tell us about any application made elsewhere, and immediately about withdrawing an application we submitted.",
  ],
  blockedText:
    "Unfortunately we cannot present your application to agencies at the moment: they require net income of at least 3 times the rent, with no debt enforcement or social assistance.",
  doneText:
    "We have received your signed mandate and your application. No payment is due: your search is starting and we will contact you within 24 hours.",
};

export function getInscriptionDict(locale: string, offer = false): InscriptionDict {
  if (offer) return locale === "en" ? enOffer : frOffer;
  return locale === "en" ? en : fr;
}
