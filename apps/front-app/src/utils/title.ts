import { config } from "@/config";

export function formatPageTitle(pageTitle: string): string {
  return `${pageTitle} — ${config.siteTitle}`;
}
