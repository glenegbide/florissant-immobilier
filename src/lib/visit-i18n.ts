// Texts for the visit confirmation page (/fr/confirmation-visite, /en/visit-confirmation).
// The French terms are the binding version; they are also what is stored in Airtable.

const fr = {
  metaTitle: "Confirmation de visite — Florissant Immobilier",
  eyebrow: "Confirmation de visite",
  title: "Confirmez votre visite",
  intro:
    "Aucun document n'est demandé. Indiquez vos coordonnées, lisez les trois conditions, puis signez. Cela prend une minute.",
  sYou: "Vos coordonnées",
  firstName: "Prénom",
  lastName: "Nom",
  phone: "Téléphone",
  email: "E-mail",
  visitDate: "Date de la visite",
  sTerms: "Conditions",
  termsIntro:
    "Ces conditions s'appliquent à tous les biens et à toutes les informations que Florissant Immobilier vous communique, par WhatsApp, e-mail, téléphone ou lors d'une visite.",
  terms: [
    {
      name: "termFee",
      title: "1. Commission d'un mois de loyer",
      text:
        "Si un bail est conclu à mon nom (seul ou avec d'autres personnes) pour un bien que Florissant Immobilier International m'a présenté, je lui verse une commission égale à un mois de loyer, charges comprises, payable à la signature du bail. Aucun frais n'est dû si je ne loue aucun de ces biens.",
    },
    {
      name: "termNoBypass",
      title: "2. Non-contournement",
      text:
        "Je ne contacte pas et ne traite pas directement, ni par un tiers (proche, ami, autre agence), avec la régie ou le propriétaire d'un bien présenté par Florissant Immobilier sans passer par elle. Si un bail est conclu pour un tel bien dans les 12 mois suivant sa présentation, par moi ou par une personne de mon ménage, la commission reste due, même sans l'intervention de Florissant Immobilier.",
    },
    {
      name: "termConfidential",
      title: "3. Confidentialité",
      text:
        "Toutes les informations que Florissant Immobilier me transmet, par quelque moyen que ce soit (adresses, photos, annonces, noms et contacts des régies ou des propriétaires, conditions, documents), sont strictement confidentielles. Je ne les transmets à personne et je ne les utilise qu'avec Florissant Immobilier.",
    },
  ],
  accept: "J'ai lu et j'accepte",
  sSign: "Signature",
  signName: "Signature : prénom et nom",
  place: "Lieu",
  sign: "Signez dans le cadre",
  signHint: "Avec le doigt sur téléphone, ou la souris.",
  clear: "Effacer",
  consent:
    "J'accepte que Florissant Immobilier conserve ces informations pour le suivi de ma recherche.",
  privacyLink: "Politique de confidentialité",
  send: "Je confirme et je signe",
  sending: "Envoi…",
  errTerms: "Merci d'accepter les trois conditions.",
  errSignature: "Merci de signer dans le cadre et de taper votre prénom et votre nom.",
  errMissing: "Merci de remplir les champs obligatoires (prénom, nom, téléphone, e-mail).",
  errRate: "Trop d'envois en peu de temps. Réessayez dans quelques minutes.",
  errGeneric: "L'envoi n'a pas fonctionné. Réessayez ou écrivez-nous sur WhatsApp.",
  errNetwork:
    "La connexion a été interrompue pendant l'envoi. Vos réponses sont conservées : appuyez à nouveau sur le bouton pour renvoyer.",
  doneTitle: "Merci, votre visite est confirmée",
  doneText:
    "Nous avons bien reçu votre confirmation signée. Pour toute question, contactez Glen Egbide au +41 76 452 10 91.",
  doneRef: "Référence",
};

export type VisitDict = typeof fr;

const en: VisitDict = {
  metaTitle: "Visit confirmation — Florissant Immobilier",
  eyebrow: "Visit confirmation",
  title: "Confirm your visit",
  intro:
    "No documents needed. Enter your details, read the three conditions, then sign. It takes one minute.",
  sYou: "Your details",
  firstName: "First name",
  lastName: "Last name",
  phone: "Phone",
  email: "E-mail",
  visitDate: "Date of the visit",
  sTerms: "Conditions",
  termsIntro:
    "These conditions apply to every property and every piece of information Florissant Immobilier shares with you, by WhatsApp, e-mail, phone or during a visit. In case of doubt, the French version prevails.",
  terms: [
    {
      name: "termFee",
      title: "1. Fee of one month's rent",
      text:
        "If a lease is signed in my name (alone or with others) for a property that Florissant Immobilier International presented to me, I pay it a fee equal to one month's rent, charges included, due when the lease is signed. Nothing is owed if I rent none of these properties.",
    },
    {
      name: "termNoBypass",
      title: "2. No bypassing",
      text:
        "I will not contact or deal with the agency or owner of a property presented by Florissant Immobilier directly, or through someone else (relative, friend, other agency), without going through Florissant Immobilier. If a lease is signed for such a property within 12 months of it being presented, by me or a member of my household, the fee is still owed, even without Florissant Immobilier's involvement.",
    },
    {
      name: "termConfidential",
      title: "3. Confidentiality",
      text:
        "All information Florissant Immobilier sends me, by any means (addresses, photos, listings, names and contacts of agencies or owners, conditions, documents), is strictly confidential. I will not pass it on to anyone and will only use it with Florissant Immobilier.",
    },
  ],
  accept: "I have read and accept",
  sSign: "Signature",
  signName: "Signature: first and last name",
  place: "Place",
  sign: "Sign in the box",
  signHint: "With your finger on a phone, or the mouse.",
  clear: "Clear",
  consent:
    "I agree that Florissant Immobilier keeps this information to follow up on my search.",
  privacyLink: "Privacy policy",
  send: "I confirm and sign",
  sending: "Sending…",
  errTerms: "Please accept the three conditions.",
  errSignature: "Please sign in the box and type your first and last name.",
  errMissing: "Please fill in the required fields (first name, last name, phone, e-mail).",
  errRate: "Too many submissions in a short time. Please try again in a few minutes.",
  errGeneric: "Sending failed. Please try again or message us on WhatsApp.",
  errNetwork:
    "The connection dropped while sending. Your answers are kept: press the button again to resend.",
  doneTitle: "Thank you, your visit is confirmed",
  doneText:
    "We have received your signed confirmation. For any question, contact Glen Egbide on +41 76 452 10 91.",
  doneRef: "Reference",
};

export function getVisitDict(locale: string): VisitDict {
  return locale === "en" ? en : fr;
}

/** French wording of the terms: the binding version, stored with every confirmation. */
export const visitTermsFr = fr.terms;
