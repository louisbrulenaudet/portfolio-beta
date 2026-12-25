import Bluesky from "@/assets/svg/bluesky.svg";
import Discord from "@/assets/svg/discord.svg";
import Docker from "@/assets/svg/docker.svg";
import Facebook from "@/assets/svg/facebook.svg";
import GitHub from "@/assets/svg/github.svg";
import LinkedIn from "@/assets/svg/linkedin.svg";
import Reddit from "@/assets/svg/reddit.svg";
import Threads from "@/assets/svg/threads.svg";
import X from "@/assets/svg/twitter-x.svg";

interface FooterItem {
  href: string;
  text: string;
  target?: string;
  rel?: string;
}

export interface FooterSection {
  title: string;
  items: FooterItem[];
}

export interface FooterBottomLink {
  href: string;
  text: string;
  rel?: string;
}

export const FOOTER_SECTIONS: readonly FooterSection[] = [
  {
    title: "Informations",
    items: [
      {
        href: "/legal/accessibilite",
        text: "Accessibilité",
        target: "_blank",
        rel: "noopener",
      },
      {
        href: "/legal/confidentialite",
        text: "Politique de confidentialité",
        target: "_blank",
        rel: "noopener",
      },
      {
        href: "/legal/cgu",
        text: "Conditions générales d'utilisation",
        target: "_blank",
        rel: "noopener",
      },
      {
        href: "/legal/cookies",
        text: "Cookies et autres technologies",
        target: "_blank",
        rel: "noopener",
      },
    ],
  },
  {
    title: "Contacts",
    items: [
      { href: "/contact", text: "Contact" },
      {
        href: "tel:0613991276",
        text: "Téléphone",
      },
      {
        href: "https://www.snapchat.com/add/brulenaudet",
        text: "Snapchat",
        target: "_blank",
        rel: "noopener",
      },
      {
        href: "https://m.me/louisbrulenaudet",
        text: "Messenger.me",
        target: "_blank",
        rel: "noopener",
      },
      {
        href: "https://telegram.me/louisbrulenaudet",
        text: "Telegram",
        target: "_blank",
        rel: "noopener",
      },
      {
        href: "https://bsky.app/profile/louisbrulenaudet.com",
        text: "Bluesky",
        target: "_blank",
        rel: "noopener",
      },
      {
        href: "https://discord.gg/mhjBQPgUW8",
        text: "Serveur Discord",
        target: "_blank",
        rel: "noopener",
      },
    ],
  },
  {
    title: "Recherche",
    items: [
      {
        href: "https://research.louisbrulenaudet.com",
        text: "Medium",
        target: "_blank",
        rel: "noopener",
      },
      {
        href: "https://www.researchgate.net/profile/Louis-Brule-Naudet",
        text: "ResearchGate",
        target: "_blank",
        rel: "noopener",
      },
      {
        href: "https://dauphine.academia.edu/louisbrulenaudet",
        text: "Academia.edu",
        target: "_blank",
        rel: "noopener",
      },
      {
        href: "https://cv.archives-ouvertes.fr/louis-brule-naudet",
        text: "HAL",
        target: "_blank",
        rel: "noopener",
      },
      {
        href: "https://github.com/louisbrulenaudet",
        text: "GitHub",
        target: "_blank",
        rel: "noopener",
      },
      {
        href: "https://huggingface.co/louisbrulenaudet",
        text: "Hugging Face",
        target: "_blank",
        rel: "noopener",
      },
    ],
  },
  {
    title: "Liens utiles",
    items: [
      {
        href: "https://lydia-app.com/collect/louisbrulenaudet",
        text: "Lydia.me",
        target: "_blank",
        rel: "noopener",
      },
      {
        href: "https://www.paypal.com/paypalme/BruleNaudet",
        text: "PayPal.me",
        target: "_blank",
        rel: "noopener",
      },
      {
        href: "https://revolut.me/louisbrulenaudet",
        text: "Revolut.me",
        target: "_blank",
        rel: "noopener",
      },
      {
        href: "https://www.reddit.com/user/louisbrulenaudet",
        text: "Reddit",
        target: "_blank",
        rel: "noopener",
      },
      {
        href: "https://hub.docker.com/u/louisbrulenaudet",
        text: "Docker hub",
        target: "_blank",
        rel: "noopener",
      },
      {
        href: "https://www.twitch.tv/louisbrulenaudet",
        text: "Twitch",
        target: "_blank",
        rel: "noopener",
      },
      {
        href: "https://www.behance.net/louisbrulenaudet",
        text: "Behance",
        target: "_blank",
        rel: "noopener",
      },
    ],
  },
] as const;

const FOOTER_SOCIAL_LINKS_DATA = [
  { href: "https://x.com/BruleNaudet", title: "X", icon: X },
  {
    href: "https://facebook.com/louisbrulenaudet",
    title: "Facebook",
    icon: Facebook,
  },
  {
    href: "https://www.linkedin.com/in/louisbrulenaudet",
    title: "LinkedIn",
    icon: LinkedIn,
  },
  { href: "https://discord.gg/mhjBQPgUW8", title: "Discord", icon: Discord },
  {
    href: "https://www.reddit.com/user/louisbrulenaudet/",
    title: "Reddit",
    icon: Reddit,
  },
  {
    href: "https://github.com/louisbrulenaudet",
    title: "GitHub",
    icon: GitHub,
  },
  {
    href: "https://hub.docker.com/u/louisbrulenaudet",
    title: "Docker",
    icon: Docker,
  },
  {
    href: "https://bsky.app/profile/louisbrulenaudet.com",
    title: "Bluesky",
    icon: Bluesky,
  },
  {
    href: "https://www.threads.com/@louisbrulenaudet",
    title: "Threads",
    icon: Threads,
  },
] as const;

export type FooterSocialLink = (typeof FOOTER_SOCIAL_LINKS_DATA)[number];

export const FOOTER_SOCIAL_LINKS: readonly FooterSocialLink[] =
  FOOTER_SOCIAL_LINKS_DATA;

export const FOOTER_BOTTOM_LINKS: readonly FooterBottomLink[] = [
  {
    href: "/legal/mentions-legales",
    text: "Mentions légales",
    rel: "noopener",
  },
  { href: "/legal/accessibilite", text: "Accessibilité", rel: "noopener" },
  { href: "/sitemap-index.xml", text: "Plan du site", rel: "noopener" },
];
