function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}
const header = document.getElementById("main-header");
if (header) {
  const headerEl = header;
  const SCROLL_THRESHOLD = 40;
  const FADE_DURATION = 180;
  let ticking = false;

  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  );

  function updateHeaderBorder(): void {
    const scrollY = window.scrollY;
    const rawProgress =
      scrollY > SCROLL_THRESHOLD
        ? Math.min((scrollY - SCROLL_THRESHOLD) / FADE_DURATION, 1)
        : 0;
    const progress = smoothstep(rawProgress);

    headerEl.style.setProperty("--border-opacity", String(progress));
    if (prefersReducedMotion.matches) {
      headerEl.style.setProperty("--header-image-opacity", "1");
      headerEl.style.setProperty("--header-title-progress", "0");
    } else {
      headerEl.style.setProperty(
        "--header-image-opacity",
        String(1 - progress),
      );
      headerEl.style.setProperty("--header-title-progress", String(progress));
    }
    ticking = false;
  }

  function onScroll(): void {
    if (!ticking) {
      requestAnimationFrame(updateHeaderBorder);
      ticking = true;
    }
  }

  updateHeaderBorder();
  window.addEventListener("scroll", onScroll, { passive: true });
}
