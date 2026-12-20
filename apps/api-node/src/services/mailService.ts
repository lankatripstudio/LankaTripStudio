import nodemailer from "nodemailer";

const host = process.env.SMTP_HOST;
const from = process.env.SMTP_FROM || process.env.SMTP_USER;
export const smtpConfigured = Boolean(host && from);

export async function sendMail(to: string, subject: string, text: string, attachment?: { filename: string; content: Buffer }): Promise<boolean> {
  if (!smtpConfigured) return false;
  try {
    const transport = nodemailer.createTransport({ host, port: Number(process.env.SMTP_PORT || 587), secure: false,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } : undefined });
    await transport.sendMail({ from, to, subject, text, attachments: attachment ? [attachment] : undefined });
    return true;
  } catch { return false; }
}
export async function sendInquiry(agencyEmail: string, subject: string, body: string): Promise<{ agencySent: boolean; operationsSent: boolean }> {
  const agencySent = await sendMail(agencyEmail, subject, body);
  const operationsSent = await sendMail(process.env.SMTP_OPERATIONS_EMAIL || from || "", subject, body);
  return { agencySent, operationsSent };
}
