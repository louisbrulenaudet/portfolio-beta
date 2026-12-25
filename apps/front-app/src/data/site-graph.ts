import type { Config } from "@/config";
import { buildSitePersonNode } from "./site-graph-person";

export function getSiteGraph(config: Config) {
  const { siteUrl } = config;
  return [
    buildSitePersonNode(config),
    {
      "@type": "ProfilePage",
      "@id": `${siteUrl}/#profilepage`,
      mainEntity: {
        "@type": "Person",
        "@id": `${siteUrl}/#person`,
      },
      url: siteUrl,
      name: config.homeTitle,
      inLanguage: "fr",
      isPartOf: {
        "@id": `${siteUrl}/#website`,
      },
    },
    {
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      name: config.siteTitle,
      url: siteUrl,
      description: config.siteDescription,
      inLanguage: ["fr", "en"],
      author: {
        "@id": `${siteUrl}/#person`,
      },
      publisher: {
        "@id": `${siteUrl}/#person`,
      },
      hasPart: { "@id": `${siteUrl}/blog#blog` },
    },
  ];
}
