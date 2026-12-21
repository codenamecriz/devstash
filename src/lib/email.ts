import { Resend } from "resend";

// Resend only delivers from onboarding@resend.dev until a domain is verified
const DEFAULT_EMAIL_FROM = "DevStash <onboarding@resend.dev>";
const DEFAULT_APP_URL = "http://localhost:3000";

interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

let resend: Resend | undefined;

function getResend() {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error("RESEND_API_KEY is not set. Add it to your .env file.");
  }
  resend ??= new Resend(apiKey);
  return resend;
}

export function getAppUrl() {
  return (process.env.APP_URL ?? process.env.AUTH_URL ?? DEFAULT_APP_URL).replace(/\/+$/, "");
}

export async function sendEmail(message: EmailMessage) {
  const { error } = await getResend().emails.send({
    from: process.env.EMAIL_FROM ?? DEFAULT_EMAIL_FROM,
    ...message,
  });
  if (error) {
    throw new Error(`Failed to send email: ${error.message}`);
  }
}
