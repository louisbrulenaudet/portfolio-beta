export const Subject = {
  GENERAL: "general",
  PARTNERSHIP: "partnership",
  TECHNICAL: "technical",
  OTHER: "other",
} as const;

const labels = {
  general: "Demande générale",
  partnership: "Partenariat",
  technical: "Support technique",
  other: "Autre",
};

export function getSubjectLabel(
  subject: (typeof Subject)[keyof typeof Subject],
): string {
  return labels[subject];
}
export const TURNSTILE_FAILED = "API_TURNSTILE_VERIFICATION_FAILED";
