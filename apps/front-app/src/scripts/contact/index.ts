import { initContactForm } from "./form-controller";

if (
  document.querySelector(".cf-turnstile[data-sitekey]:not([data-sitekey=''])")
) {
  initContactForm("contact-form");
}
