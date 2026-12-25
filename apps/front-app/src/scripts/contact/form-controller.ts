import { SendEmailRequestSchema } from "@repo/dtos-common/api";
import { TURNSTILE_FAILED } from "@repo/enums-common";
import { submitContactForm } from "./api";
import { initTurnstile } from "./turnstile";
import {
  TURNSTILE_ERROR_MESSAGE,
  VALIDATION_ERROR_MESSAGE,
} from "./validation";

const DEFAULT_ERROR_MESSAGE =
  "Une erreur est survenue lors de l'envoi. Veuillez réessayer.";
const NETWORK_ERROR_MESSAGE =
  "Une erreur réseau est survenue. Veuillez vérifier votre connexion et réessayer.";
const SUCCESS_MESSAGE = "Votre message a été envoyé avec succès.";

function setFieldError(field: HTMLElement, invalid: boolean) {
  const hint = document.getElementById(`${field.id}-error`);
  if (hint) {
    hint.hidden = !invalid;
    field.setAttribute("aria-invalid", String(invalid));
  }
}

export function initContactForm(formId: string): void {
  const formElement = document.getElementById(formId);
  if (!(formElement instanceof HTMLFormElement)) {
    return;
  }
  const form = formElement;

  const submitButton = form.querySelector<HTMLButtonElement>(
    'button[type="submit"]',
  );
  const errorMessage = document.getElementById(`${formId}-error`);
  const successMessage = document.getElementById(`${formId}-success`);

  if (!submitButton || !errorMessage || !successMessage) {
    return;
  }

  form.addEventListener("input", (event) => {
    if (
      event.target instanceof HTMLElement &&
      event.target.getAttribute("aria-invalid") === "true"
    ) {
      setFieldError(event.target, false);
      errorMessage.hidden = true;
    }
  });

  let sending = false;
  const reset = initTurnstile(form, (ready) => {
    submitButton.disabled = sending || !ready;
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!submitButton.disabled && !sending) {
      void submit();
    }
  });

  const submit = async () => {
    errorMessage.hidden = true;
    successMessage.hidden = true;
    const result = SendEmailRequestSchema.safeParse(
      Object.fromEntries(new FormData(form)),
    );
    if (!result.success) {
      let firstInvalid: HTMLElement | undefined;
      for (const issue of result.error.issues) {
        const name = issue.path[0];
        if (name === "subject" || name === "email" || name === "message") {
          const field = form.elements.namedItem(name);
          if (field instanceof HTMLElement) {
            setFieldError(field, true);
            firstInvalid ??= field;
          }
        }
      }
      if (firstInvalid) {
        firstInvalid.focus();
      } else {
        reset();
      }
      errorMessage.textContent = firstInvalid
        ? VALIDATION_ERROR_MESSAGE
        : TURNSTILE_ERROR_MESSAGE;
      errorMessage.hidden = false;
      return;
    }

    sending = true;
    submitButton.disabled = true;
    submitButton.textContent = "Envoi en cours…";
    try {
      const apiResult = await submitContactForm(result.data);

      if (apiResult.success) {
        successMessage.textContent = SUCCESS_MESSAGE;
        successMessage.hidden = false;
        form.reset();
      } else {
        errorMessage.textContent =
          apiResult.code === TURNSTILE_FAILED
            ? TURNSTILE_ERROR_MESSAGE
            : (apiResult.error ?? DEFAULT_ERROR_MESSAGE);
        errorMessage.hidden = false;
      }
    } catch {
      errorMessage.textContent = NETWORK_ERROR_MESSAGE;
      errorMessage.hidden = false;
    } finally {
      sending = false;
      submitButton.textContent = "Envoyer →";
      reset();
    }
  };
}
