export interface NavItem {
  href: string;
  text: string;
  target?: string;
  rel?: string;
  title?: string;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/blog", text: "Blog" },
  {
    href: "https://github.com/louisbrulenaudet",
    text: "GitHub",
    target: "_blank",
    rel: "noopener",
    title: "GitHub",
  },
  {
    href: "https://www.linkedin.com/in/louisbrulenaudet",
    text: "LinkedIn",
    target: "_blank",
    rel: "noopener",
    title: "LinkedIn",
  },
  {
    href: "https://huggingface.co/louisbrulenaudet",
    text: "Hugging Face",
    target: "_blank",
    rel: "noopener",
    title: "Hugging Face",
  },
  {
    href: "https://x.com/BruleNaudet",
    text: "X (ex-Twitter)",
    target: "_blank",
    rel: "noopener",
    title: "X",
  },
];

const BASE_BUTTON_CLASSES =
  "inline-flex text-sm whitespace-nowrap cursor-pointer items-center justify-center rounded-full text-foreground px-6 py-4 h-10 transition-colors duration-200 w-full sm:w-auto";

export interface AuthButton {
  href: string;
  text: string;
  classes: string;
}

export const AUTH_BUTTONS: AuthButton[] = [
  {
    href: "/contact",
    text: "Contact",
    classes: `${BASE_BUTTON_CLASSES} bg-black/5 hover:bg-black/10 text-foreground dark:bg-white/10 dark:hover:bg-white/20 dark:text-white`,
  },
];

export const NAV_LINK_CLASSES =
  "hover-underline-animated text-xl lg:text-sm focus-visible:ring-2 focus-visible:ring-black text-foreground dark:focus-visible:ring-white outline-none";
