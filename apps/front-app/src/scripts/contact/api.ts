import type {
  SendEmailRequest,
  SendEmailResponse,
} from "@repo/dtos-common/api";
import { SendEmailResponseSchema } from "@repo/dtos-common/api";
import { CONTACT_FORM_ENDPOINT } from "@/constants/contact";

export async function submitContactForm(
  data: SendEmailRequest,
): Promise<SendEmailResponse> {
  const response = await fetch(CONTACT_FORM_ENDPOINT, {
    method: "POST",
    signal: AbortSignal.timeout(20_000),
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  const parsed = SendEmailResponseSchema.safeParse(await response.json());
  if (parsed.success && parsed.data.success === response.ok) {
    return parsed.data;
  }
  return { success: false };
}
