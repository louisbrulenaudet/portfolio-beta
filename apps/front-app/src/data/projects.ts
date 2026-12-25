export const projects = [
  {
    id: "docutron",
    name: "Docutron",
    description:
      "Extraire les passages utiles d’un document juridique pour constituer un corpus d’entraînement.",
  },
  {
    id: "legalkit-pipeline",
    name: "LegalKit Pipeline",
    description:
      "Retrouver les codes français en données ouvertes sur Hugging Face, du Code civil au Code du travail.",
  },
  {
    id: "ragoon",
    name: "RAGoon",
    description:
      "Comparer des modèles de recherche sémantique et visualiser les liens entre les textes en trois dimensions.",
    article: "ragoon-is-now-available-for-batched-embeddings-generation",
  },
] as const;
