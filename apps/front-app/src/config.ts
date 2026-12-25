const authorName = "Louis Brulé Naudet";

export const config = {
  apiOrigin: "https://api.louisbrulenaudet.com",
  siteUrl: "https://louisbrulenaudet.com",
  siteTitle: authorName,
  homeTitle: `${authorName} — Ingénieur produit juridique et IA`,
  siteDescription: `${authorName}, ingénieur produit juridique et IA, développe des outils de recherche et de traitement automatique du langage pour le droit et la fiscalité.`,
  authorName,
  twitterHandle: "BruleNaudet",
} as const;
export type Config = typeof config;
