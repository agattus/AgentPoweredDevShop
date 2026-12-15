import nodemailer from "nodemailer";

export async function sendEmail(notify, { subject, text }) {
  if (!notify.email || !notify.smtpUser || !notify.smtpPass) {
    return { sent: false, reason: "NOTIFY_EMAIL, SMTP_USER or SMTP_PASS is not set" };
  }
  const transport = nodemailer.createTransport({
    host: notify.smtpHost,
    port: notify.smtpPort,
    secure: notify.smtpPort === 465,
    auth: { user: notify.smtpUser, pass: notify.smtpPass },
  });
  await transport.sendMail({ from: notify.smtpUser, to: notify.email, subject, text });
  return { sent: true };
}
