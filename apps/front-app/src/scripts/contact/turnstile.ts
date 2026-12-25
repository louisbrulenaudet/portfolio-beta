declare global {
  interface Window {
    turnstile?: { reset(): void };
    onTurnstileSuccess?: () => void;
    onTurnstileError?: () => void;
    onTurnstileExpired?: () => void;
  }
}

export function initTurnstile(
  form: HTMLFormElement,
  onChange: (ready: boolean) => void,
) {
  const status = document.getElementById(`${form.id}-verification`);
  const retry = document.getElementById(`${form.id}-retry`);

  function update(ready: boolean, message = "", canRetry = false) {
    onChange(ready);
    if (status) {
      status.textContent = message;
    }
    if (retry) {
      retry.hidden = !canRetry;
    }
  }

  window.onTurnstileSuccess = () => update(true);
  window.onTurnstileExpired = () =>
    update(false, "La vérification a expiré.", true);
  window.onTurnstileError = () =>
    update(
      false,
      "Vérification indisponible. Réessayez ou écrivez à contact@louisbrulenaudet.com.",
      true,
    );

  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        load();
      }
    },
    { rootMargin: "100px" },
  );

  function load() {
    observer.disconnect();
    form.removeEventListener("focusin", load);
    update(false, "Vérification en cours…");
    if (window.turnstile) {
      window.turnstile.reset();
      return;
    }
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js";
    script.async = true;
    script.addEventListener("error", () => {
      script.remove();
      window.onTurnstileError?.();
    });
    document.head.append(script);
  }

  retry?.addEventListener("click", load);
  observer.observe(form);
  form.addEventListener("focusin", load);
  return load;
}
