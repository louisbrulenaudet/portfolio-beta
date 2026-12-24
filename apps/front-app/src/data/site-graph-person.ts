import type { Config } from "@/config";

export const certifications = [
  {
    "@type": "Certification",
    name: "Fondamentaux du MCP",
    issuedBy: {
      "@type": "Organization",
      name: "Hugging Face",
      url: "https://huggingface.co",
    },
    datePublished: "2025-06-01",
  },
  {
    "@type": "Certification",
    name: "Fondamentaux des LLM",
    issuedBy: {
      "@type": "Organization",
      name: "Hugging Face",
      url: "https://huggingface.co",
    },
    datePublished: "2025-05-01",
  },
  {
    "@type": "Certification",
    name: "Construire des modèles d'IA qui raisonnent",
    issuedBy: {
      "@type": "Organization",
      name: "Hugging Face",
      url: "https://huggingface.co",
    },
    datePublished: "2025-03-01",
  },
  {
    "@type": "Certification",
    name: "Fondamentaux des agents IA",
    issuedBy: {
      "@type": "Organization",
      name: "Hugging Face",
      url: "https://huggingface.co",
    },
    datePublished: "2025-02-01",
  },
  {
    "@type": "Certification",
    name: "Fondamentaux du marketing numérique",
    issuedBy: {
      "@type": "Organization",
      name: "Google",
      url: "https://grow.google",
    },
    datePublished: "2020-11-01",
  },
];

export function buildSitePersonNode(config: Config) {
  return {
    "@type": "Person",
    "@id": `${config.siteUrl}/#person`,
    name: config.authorName,
    givenName: "Louis",
    familyName: "Brulé Naudet",
    alternateName: "louisbrulenaudet",
    url: config.siteUrl,
    image: {
      "@type": "ImageObject",
      "@id": `${config.siteUrl}/#personimage`,
      url: `${config.siteUrl}/Louis-brule-naudet.webp`,
      caption: `Portrait de ${config.authorName}`,
    },
    jobTitle: "Ingénieur produit juridique et IA",
    description: config.siteDescription,
    knowsAbout: [
      "Droit fiscal",
      "Intelligence artificielle",
      "Traitement automatique du langage naturel",
      "Recherche d’information",
    ],
    hasCertification: certifications,
    hasCredential: [
      {
        "@type": "EducationalOccupationalCredential",
        credentialCategory: "degree",
        name: "Master 221 Fiscalité de l’entreprise",
        recognizedBy: {
          "@type": "CollegeOrUniversity",
          name: "Université Paris-Dauphine PSL",
          url: "https://dauphine.psl.eu/",
        },
      },
    ],
    sameAs: [
      "https://github.com/louisbrulenaudet",
      "https://www.linkedin.com/in/louisbrulenaudet",
      "https://huggingface.co/louisbrulenaudet",
      `https://x.com/${config.twitterHandle}`,
      "https://mastodon.social/@louisbrulenaudet",
      "https://orcid.org/0000-0001-9111-4879",
      "https://www.researchgate.net/profile/Louis-Brule-Naudet",
    ],
  };
}
