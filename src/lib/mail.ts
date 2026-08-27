import nodemailer from "nodemailer";

const APP_URL =
  process.env.BETTER_AUTH_URL?.trim() ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "https://hourline-phi.vercel.app");

export function appUrl() {
  return APP_URL.replace(/\/$/, "");
}

function resendFrom() {
  const raw = process.env.RESEND_FROM?.trim();
  if (raw && !/example\.com/i.test(raw)) return raw;
  return "Hourline <beth.t@example.com>";
}

export async function sendMail(input: { to: string; subject: string; html: string; text: string }) {
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  if (smtpUser && smtpPass) {
    try {
      const from = process.env.MAIL_FROM?.trim() || `Hourline <${smtpUser}>`;
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST?.trim() || "smtp.gmail.com",
        port: Number(process.env.SMTP_PORT || 465),
        secure: true,
        auth: { user: smtpUser, pass: smtpPass.replace(/\s+/g, "") },
      });
      await transporter.sendMail({
        from,
        to: input.to,
        subject: input.subject,
        text: input.text,
        html: input.html,
      });
      return { sent: true as const };
    } catch (err) {
      console.error("[mail] smtp failed", err);
      return { sent: false as const, reason: "provider" as const, detail: "Gmail SMTP rejected the message." };
    }
  }

  const key = process.env.RESEND_API_KEY?.trim();
  if (key) {
    const from = resendFrom();
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject: input.subject,
        html: input.html,
        text: input.text,
      }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      console.error("[mail] resend failed", res.status, body);
      let detail = "Resend rejected the message.";
      try {
        const parsed = JSON.parse(body) as { message?: string };
        if (parsed.message) detail = parsed.message;
      } catch {
        /* keep default */
      }
      if (/only send testing emails|own email/i.test(detail)) {
        detail =
          "Resend without a verified domain can only email the address you signed up with. Use Gmail SMTP to invite employees.";
      }
      if (/not verified|example\.com/i.test(detail)) {
        detail =
          "Resend needs a verified domain to send to employees. Change RESEND_FROM to Hourline <beth.t@example.com> for a self-test, or use Gmail SMTP.";
      }
      return { sent: false as const, reason: "provider" as const, detail };
    }
    return { sent: true as const };
  }

  console.error("[mail] no SMTP_USER/SMTP_PASS or RESEND_API_KEY");
  return { sent: false as const, reason: "no-key" as const };
}

export function inviteEmail(input: { to: string; name: string; inviter: string; department: string }) {
  const url = `${appUrl()}/login`;
  const subject = `You're invited to Pryd on Hourline`;
  const text = `${input.inviter} invited you to Pryd (${input.department}).

Create your account with this email: ${input.to}
${url}

Use email and a password (8+ characters).`;
  const html = `
    <p>${escapeHtml(input.inviter)} invited you to <strong>Pryd</strong> on Hourline.</p>
    <p>Department: ${escapeHtml(input.department)}</p>
    <p>Open <a href="${url}">${url}</a> and create an account with <strong>${escapeHtml(input.to)}</strong>.</p>
    <p>Use email + password (8+ characters).</p>
  `;
  return { subject, text, html };
}

export function resetEmail(input: { to: string; token: string }) {
  const url = `${appUrl()}/reset-password?token=${encodeURIComponent(input.token)}`;
  const subject = "Reset your Hourline password";
  const text = `Reset your Hourline password (valid 1 hour):\n${url}\n\nIf you didn't ask for this, ignore the email.`;
  const html = `
    <p>Reset your Hourline password. This link expires in 1 hour.</p>
    <p><a href="${url}">Choose a new password</a></p>
    <p>If you didn't ask for this, you can ignore the email.</p>
  `;
  return { subject, text, html };
}

function escapeHtml(s: string) {
  return s
    .replaceAll("&", "&" + "amp;")
    .replaceAll("<", "&" + "lt;")
    .replaceAll(">", "&" + "gt;")
    .replaceAll('"', "&" + "quot;");
}