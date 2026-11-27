import nodemailer, { type Transporter } from "nodemailer";
import { getEnv } from "@/lib/env";
import { logger } from "@/lib/services/logger";

export interface SendEmailPayload {
  to: string;
  subject: string;
  html: string;
  text: string;
}

declare global {
  var __mailTransporter: Transporter | undefined;
}

function getTransporter(): Transporter | null {
  const env = getEnv();
  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS) {
    return null;
  }

  if (!globalThis.__mailTransporter) {
    globalThis.__mailTransporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      pool: true,
      maxConnections: 5,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    });
  }

  return globalThis.__mailTransporter;
}

export async function sendEmail(
  payload: SendEmailPayload
): Promise<{ sent: boolean; skipped?: boolean; messageId?: string }> {
  const env = getEnv();
  const transporter = getTransporter();

  if (!transporter) {
    logger.warn("SMTP not configured; skipping outbound email", {
      subject: payload.subject,
    });
    return { sent: false, skipped: true };
  }

  const info = await transporter.sendMail({
    from: env.EMAIL_FROM,
    to: payload.to,
    subject: payload.subject,
    html: payload.html,
    text: payload.text,
  });

  logger.info("Email delivered", {
    messageId: info.messageId,
    subject: payload.subject,
  });

  return { sent: true, messageId: info.messageId };
}
