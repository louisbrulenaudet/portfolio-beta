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
      errorMessage.textContent = VALIDATION_ERROR_MESSAGE;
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
