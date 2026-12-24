const toggleElement = document.getElementById("menu-toggle");
const mainHeaderElement = document.getElementById("main-header");
const mobileMenuElement = document.getElementById("mobile-menu");

if (
  !toggleElement ||
  !mainHeaderElement ||
  !mobileMenuElement ||
  !(toggleElement instanceof HTMLButtonElement)
) {
  if (import.meta.env.DEV) {
    console.warn("Required navigation elements not found for navbar script.");
  }
} else {
  const toggle = toggleElement;
  const mainHeader = mainHeaderElement;
  const mobileMenu = mobileMenuElement;

  function isMenuOpen(): boolean {
    return toggle.getAttribute("aria-expanded") === "true";
  }

  function setMenuOpen(open: boolean): void {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute(
      "aria-label",
      open ? "Fermer le menu" : "Ouvrir le menu",
    );
    document.body.classList.toggle("overflow-hidden", open);
    mainHeader.classList.toggle("h-full", open);
    if (open) {
      mobileMenu.classList.remove("hidden");
      mobileMenu.classList.add("flex");
    } else {
      mobileMenu.classList.add("hidden");
      mobileMenu.classList.remove("flex");
    }
  }

  function handleToggleClick(): void {
    setMenuOpen(!isMenuOpen());
  }

  toggle.addEventListener("click", handleToggleClick);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && isMenuOpen()) {
      setMenuOpen(false);
      toggle.focus();
    }
  });

  document.addEventListener("click", (event: MouseEvent) => {
    if (!isMenuOpen()) {
      return;
    }

    const target = event.target;
    if (!(target instanceof HTMLElement)) {
      return;
    }
    const isClickOnToggle = target === toggle || toggle.contains(target);
    const isClickInMenu = mobileMenu.contains(target);

    if (!isClickOnToggle && !isClickInMenu) {
      setMenuOpen(false);
    }
  });

  const mediaQuery = window.matchMedia("(min-width: 1024px)");
  function handleMediaChange(e: MediaQueryListEvent): void {
    if (e.matches && isMenuOpen()) {
      setMenuOpen(false);
    }
  }

  if (mediaQuery.matches && isMenuOpen()) {
    setMenuOpen(false);
  }

  mediaQuery.addEventListener("change", handleMediaChange);
}
