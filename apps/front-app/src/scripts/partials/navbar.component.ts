const toggle = document.getElementById("menu-toggle");
const menu = document.getElementById("mobile-menu");

if (toggle instanceof HTMLButtonElement && menu instanceof HTMLDialogElement) {
  toggle.addEventListener("click", () => {
    menu.showModal();
    toggle.setAttribute("aria-expanded", "true");
  });
  menu.addEventListener("close", () => {
    toggle.setAttribute("aria-expanded", "false");
  });
  const first = menu.querySelector("button");
  const last = menu.querySelector<HTMLAnchorElement>("a:last-child");
  menu.addEventListener("keydown", (event) => {
    if (event.key !== "Tab" || !first || !last) {
      return;
    }
    if (event.shiftKey && event.target === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && event.target === last) {
      event.preventDefault();
      first.focus();
    }
  });
  menu.addEventListener("click", (event) => {
    if (
      event.target instanceof Element &&
      (event.target.closest("button, a") || event.target === menu)
    ) {
      menu.close();
    }
  });
  window
    .matchMedia("(min-width: 48rem)")
    .addEventListener("change", (event) => {
      if (event.matches) {
        menu.close();
      }
    });
}

const sectionLinks = document.querySelectorAll<HTMLAnchorElement>(
  '#main-header a[href^="/#"]',
);
function markSection() {
  for (const link of sectionLinks) {
    if (location.pathname === "/" && link.hash === location.hash) {
      link.setAttribute("aria-current", "location");
    } else {
      link.removeAttribute("aria-current");
    }
  }
}
markSection();
window.addEventListener("hashchange", markSection);
