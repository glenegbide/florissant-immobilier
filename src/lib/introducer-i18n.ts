// Texts for the business introducer page (/fr/apporteur-affaires, /en/business-introducer):
// a confidentiality agreement covering all of Glen's activities.
// The French agreement is the binding version; it is also what is stored in Airtable.
// Change AGREEMENT_VERSION whenever the wording changes.
export const AGREEMENT_VERSION = "30 décembre 2026";

export type Article = { title: string; before?: string[]; list?: string[] };

const fr = {
  metaTitle: "Apporteur d'affaires — Florissant Immobilier",
  eyebrow: "Apporteurs d'affaires",
  title: "Accord de confidentialité",
  intro:
    "Pour travailler avec Glen Egbide comme apporteur d'affaires, indiquez vos coordonnées, lisez l'accord, puis signez. Aucun document n'est demandé.",
  sYou: "Vos coordonnées",
  firstName: "Prénom",
  lastName: "Nom",
  phone: "Téléphone",
  email: "E-mail",
  address: "Adresse complète",
  birthDate: "Date de naissance",
  domainsLabel: "Dans quels domaines pouvez-vous apporter des affaires ? (facultatif)",
  domains: ["Location et relocation", "Vente immobilière", "Voitures", "Montres", "Autre"],
  sAgreement: "L'accord",
  parties:
    "Entre Glen Egbide, La Voie Creuse 3C, 1202 Genève, 076 452 10 91, info@florissantimmobilier.ch, pour l'ensemble de ses activités, et la personne qui remplit ce formulaire (« l'Apporteur »).",
  articles: [
    {
      title: "1. But",
      before: [
        "L'Apporteur souhaite apporter des clients ou des affaires à Glen Egbide, ou étudier un projet avec lui. Cet accord couvre toutes les activités de Glen Egbide, actuelles et futures, notamment la location, la relocation et la vente immobilière (Florissant Immobilier International), les voitures (We Love Cars) et les montres (Montres de Luxe).",
      ],
    },
    {
      title: "2. Informations confidentielles",
      before: [
        "Sont confidentielles toutes les informations que Glen Egbide transmet à l'Apporteur sur ses activités et ses projets, par écrit, par oral ou par message, avant ou après la signature. Cela comprend notamment les noms et coordonnées de clients, de propriétaires, de vendeurs et de partenaires, les adresses et dossiers de biens, les propositions et documents, les méthodes de travail et de calcul des prix, ainsi que les marges, commissions et chiffres.",
        "Ne sont pas confidentielles les informations déjà publiques sans faute de l'Apporteur, celles qu'il connaissait déjà, et celles qu'il a reçues légalement d'une autre personne. Les clients que l'Apporteur connaissait déjà restent les siens.",
      ],
    },
    {
      title: "3. Engagements de l'Apporteur",
      before: ["L'Apporteur s'engage à :"],
      list: [
        "ne divulguer ces informations à personne, sous aucune forme, y compris sur les réseaux sociaux ;",
        "ne pas les copier ni les transférer sans l'accord écrit de Glen Egbide ;",
        "ne les utiliser que pour travailler avec Glen Egbide, et jamais pour son propre compte ou celui d'un tiers ;",
        "avertir Glen Egbide sans délai s'il apprend qu'une information a été divulguée.",
      ],
    },
    {
      title: "4. Exceptions",
      before: [
        "L'Apporteur peut communiquer ce qui est nécessaire à son avocat, à sa fiduciaire, à son conseiller financier ou à sa banque, à condition qu'ils soient eux-mêmes tenus au secret ou s'engagent à la confidentialité. Il peut aussi communiquer ce que la loi ou une autorité exige, faire valoir ses droits en justice et signaler un fait illicite à l'autorité compétente.",
      ],
    },
    {
      title: "5. Peine conventionnelle et dommages-intérêts",
      before: [
        "Pour chaque violation fautive de cet accord, l'Apporteur doit à Glen Egbide une peine conventionnelle de CHF 5'000 (cinq mille francs), même si aucun dommage n'est prouvé.",
        "Si le dommage est plus élevé, Glen Egbide peut réclamer en plus des dommages-intérêts pour la part qui dépasse ce montant, dans les conditions de la loi. Le paiement ne libère pas l'Apporteur de son obligation de confidentialité, et Glen Egbide peut demander en justice l'arrêt de la violation.",
      ],
    },
    {
      title: "6. Durée et restitution",
      before: [
        "Cet accord prend effet à l'envoi de ce formulaire. Il s'applique pendant toute la collaboration et trois ans après sa fin. Si aucune collaboration ne commence, il reste valable trois ans dès l'envoi. À la demande de Glen Egbide, l'Apporteur supprime ou rend les documents reçus, sauf ceux que la loi l'oblige à conserver ou qui prouvent ses propres droits.",
      ],
    },
    {
      title: "7. Commissions",
      before: [
        "Cet accord ne fixe aucune commission. La part de l'Apporteur est convenue séparément, par écrit.",
      ],
    },
    {
      title: "8. Dispositions finales",
      before: [
        "Cet accord n'oblige aucune des parties à conclure une affaire ou à investir. Toute modification se fait par écrit. Si une clause n'est pas valable, les autres le restent. Le droit suisse s'applique. Le for est à Genève, sous réserve des fors impératifs prévus par la loi.",
      ],
    },
  ] as Article[],
  checkPenalty: "J'ai lu l'article 5 et j'accepte la pénalité de CHF 5'000 par violation.",
  checkAll: "J'ai lu et j'accepte tout l'accord de confidentialité.",
  sSign: "Signature",
  signName: "Signature : prénom et nom",
  place: "Lieu",
  sign: "Signez dans le cadre",
  signHint: "Avec le doigt sur téléphone, ou la souris.",
  clear: "Effacer",
  consent:
    "J'accepte que mes données, ma signature et l'adresse IP de l'envoi soient conservées pour gérer la collaboration et prouver cet accord.",
  privacyLink: "Politique de confidentialité",
  send: "J'accepte et je signe",
  sending: "Envoi…",
  errTerms: "Merci de cocher les cases d'acceptation.",
  errSignature: "Merci de signer dans le cadre et de taper votre prénom et votre nom.",
  errMissing: "Merci de remplir les champs obligatoires (prénom, nom, téléphone, e-mail, adresse).",
  errGeneric: "L'envoi n'a pas fonctionné. Réessayez ou écrivez-nous sur WhatsApp.",
  errNetwork:
    "La connexion a été interrompue pendant l'envoi. Vos réponses sont conservées : appuyez à nouveau sur le bouton pour renvoyer.",
  doneTitle: "Merci, l'accord est signé",
  doneText:
    "Glen Egbide a bien reçu votre accord signé et vous contactera. Pour toute question : +41 76 452 10 91. Gardez une copie pour vous.",
  doneRef: "Référence",
  signedBy: "Signé par",
  signedOn: "le",
  version: "Version du 30 décembre 2026",
  print: "Imprimer ou enregistrer en PDF",
};

export type IntroducerDict = typeof fr;

const en: IntroducerDict = {
  metaTitle: "Business introducer — Florissant Immobilier",
  eyebrow: "Business introducers",
  title: "Confidentiality agreement",
  intro:
    "To work with Glen Egbide as a business introducer, enter your details, read the agreement, then sign. No documents needed.",
  sYou: "Your details",
  firstName: "First name",
  lastName: "Last name",
  phone: "Phone",
  email: "E-mail",
  address: "Full address",
  birthDate: "Date of birth",
  domainsLabel: "In which areas can you bring business? (optional)",
  domains: ["Rentals and relocation", "Property sales", "Cars", "Watches", "Other"],
  sAgreement: "The agreement",
  parties:
    "Between Glen Egbide, La Voie Creuse 3C, 1202 Geneva, 076 452 10 91, info@florissantimmobilier.ch, for all of his activities, and the person filling in this form (the “Introducer”). In case of doubt, the French version prevails.",
  articles: [
    {
      title: "1. Purpose",
      before: [
        "The Introducer wishes to bring clients or business to Glen Egbide, or to study a project with him. This agreement covers all of Glen Egbide's current and future activities, in particular rentals, relocation and property sales (Florissant Immobilier International), cars (We Love Cars) and watches (Montres de Luxe).",
      ],
    },
    {
      title: "2. Confidential information",
      before: [
        "All information that Glen Egbide gives the Introducer about his activities and projects is confidential, whether in writing, orally or by message, before or after signature. This includes in particular the names and contact details of clients, owners, sellers and partners, property addresses and files, proposals and documents, working and pricing methods, and margins, commissions and figures.",
        "Information is not confidential if it is already public through no fault of the Introducer, if the Introducer already knew it, or if the Introducer lawfully received it from someone else. Clients the Introducer already knew remain the Introducer's own.",
      ],
    },
    {
      title: "3. The Introducer's commitments",
      before: ["The Introducer undertakes to:"],
      list: [
        "disclose this information to no one, in any form, including on social media;",
        "not copy or forward it without Glen Egbide's written consent;",
        "use it only to work with Glen Egbide, and never for the Introducer's own account or that of a third party;",
        "tell Glen Egbide without delay on learning that information has been disclosed.",
      ],
    },
    {
      title: "4. Exceptions",
      before: [
        "The Introducer may share what is necessary with a lawyer, accountant, financial adviser or bank, provided they are themselves bound to secrecy or agree to confidentiality. The Introducer may also disclose what the law or an authority requires, assert rights in court and report unlawful conduct to the competent authority.",
      ],
    },
    {
      title: "5. Contractual penalty and damages",
      before: [
        "For each breach of this agreement through the Introducer's fault, the Introducer owes Glen Egbide a contractual penalty of CHF 5'000 (five thousand francs), even if no damage is proven.",
        "If the damage is higher, Glen Egbide may also claim damages for the part exceeding this amount, as provided by law. Payment does not release the Introducer from the duty of confidentiality, and Glen Egbide may ask a court to stop the breach.",
      ],
    },
    {
      title: "6. Duration and return of documents",
      before: [
        "This agreement takes effect when this form is sent. It applies throughout the collaboration and for three years after it ends. If no collaboration begins, it remains valid for three years from sending. At Glen Egbide's request, the Introducer deletes or returns the documents received, except those the law requires the Introducer to keep or that prove the Introducer's own rights.",
      ],
    },
    {
      title: "7. Commissions",
      before: [
        "This agreement does not set any commission. The Introducer's share is agreed separately, in writing.",
      ],
    },
    {
      title: "8. Final provisions",
      before: [
        "This agreement does not oblige either party to enter into a deal or to invest. Any change must be made in writing. If one clause is invalid, the others remain valid. Swiss law applies. The place of jurisdiction is Geneva, subject to mandatory places of jurisdiction provided by law.",
      ],
    },
  ],
  checkPenalty: "I have read article 5 and accept the penalty of CHF 5'000 per breach.",
  checkAll: "I have read and accept the whole confidentiality agreement.",
  sSign: "Signature",
  signName: "Signature: first and last name",
  place: "Place",
  sign: "Sign in the box",
  signHint: "With your finger on a phone, or the mouse.",
  clear: "Clear",
  consent:
    "I agree that my details, my signature and the IP address used are kept to manage the collaboration and prove this agreement.",
  privacyLink: "Privacy policy",
  send: "I accept and sign",
  sending: "Sending…",
  errTerms: "Please tick the acceptance boxes.",
  errSignature: "Please sign in the box and type your first and last name.",
  errMissing: "Please fill in the required fields (first name, last name, phone, e-mail, address).",
  errGeneric: "Sending failed. Please try again or message us on WhatsApp.",
  errNetwork:
    "The connection dropped while sending. Your answers are kept: press the button again to resend.",
  doneTitle: "Thank you, the agreement is signed",
  doneText:
    "Glen Egbide has received your signed agreement and will contact you. For any question: +41 76 452 10 91. Keep a copy for yourself.",
  doneRef: "Reference",
  signedBy: "Signed by",
  signedOn: "on",
  version: "Version of 30 December 2026",
  print: "Print or save as PDF",
};

export function getIntroducerDict(locale: string): IntroducerDict {
  return locale === "en" ? en : fr;
}

/** Airtable names of the areas, in the same order in both languages. */
export const introducerDomainsFr = fr.domains;

function articlesToText(d: IntroducerDict): string {
  return [
    d.parties,
    ...d.articles.map((a) =>
      [a.title, ...(a.before ?? []), ...(a.list ?? []).map((l) => `- ${l}`)].join("\n")
    ),
  ].join("\n\n");
}

/** Full French agreement as plain text, stored with every signature. */
export const agreementTextFr = articlesToText(fr);
