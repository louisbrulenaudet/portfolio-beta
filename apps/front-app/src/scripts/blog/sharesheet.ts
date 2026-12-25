let feedbackTimer: ReturnType<typeof setTimeout>;

async function copyLink(feedback: HTMLElement | null | undefined) {
  const english = document.documentElement.lang === "en";
  let label = english ? "✓ Copied" : "✓ Copié";
  try {
    await navigator.clipboard.writeText(window.location.href);
  } catch {
    label = english ? "Copy failed" : "Échec de la copie";
  }
  if (feedback) {
    clearTimeout(feedbackTimer);
    feedback.textContent = label;
    feedback.classList.replace("opacity-0", "opacity-100");
    feedbackTimer = setTimeout(() => {
      feedback.classList.replace("opacity-100", "opacity-0");
    }, 2000);
  }
}

document.addEventListener("click", (event) => {
  if (event.target instanceof Element) {
    const button = event.target.closest(".copy-link-button");
    if (button) {
      event.preventDefault();
      void copyLink(
        button.parentElement?.querySelector<HTMLElement>(".copy-feedback"),
      );
    }
  }
});
