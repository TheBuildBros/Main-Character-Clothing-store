import nodemailer from "nodemailer";

const port = Number(process.env.SMTP_PORT);

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port,
  secure: port === 465,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
});

export async function sendOtpEmail(
  to: string,
  code: string,
  purpose: "signup" | "reset",
) {
  const subject =
    purpose === "signup" ? "Your verification code" : "Reset your password";
  const intro =
    purpose === "signup"
      ? "Use this code to finish creating your account."
      : "Use this code to reset your password.";

  await transporter.sendMail({
    from: process.env.MAIL_FROM,
    to,
    subject,
    text: `${intro}\n\nYour code: ${code}\n\nIt expires in 10 minutes. If you did not request this, ignore this email.`,
    html: `
      <p>${intro}</p>
      <p style="font-size:28px;letter-spacing:6px;font-weight:bold">${code}</p>
      <p>It expires in 10 minutes. If you did not request this, ignore this email.</p>`,
  });
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function sendContactInquiryEmail(params: {
  name: string;
  email: string;
  topic: string;
  message: string;
}): Promise<{ delivered: boolean }> {
  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const recipient =
    process.env.CONTACT_TO_EMAIL?.trim() ||
    process.env.MAIL_FROM?.trim() ||
    user;

  if (!host || !user || !recipient) {
    console.warn("[contact] SMTP not configured; inquiry accepted without email dispatch.");
    return { delivered: false };
  }

  try {
    await transporter.sendMail({
      from: process.env.MAIL_FROM || user,
      to: recipient,
      replyTo: params.email,
      subject: `[主人公 Studio] ${params.topic} — ${params.name}`,
      text: `Name: ${params.name}\nEmail: ${params.email}\nTopic: ${params.topic}\n\n${params.message}`,
      html: `
        <h2 style="margin:0 0 12px;font-family:sans-serif">New Studio Inquiry</h2>
        <p style="margin:4px 0;font-family:sans-serif"><strong>Name:</strong> ${escapeHtml(params.name)}</p>
        <p style="margin:4px 0;font-family:sans-serif"><strong>Email:</strong> ${escapeHtml(params.email)}</p>
        <p style="margin:4px 0;font-family:sans-serif"><strong>Topic:</strong> ${escapeHtml(params.topic)}</p>
        <hr style="margin:14px 0;border:none;border-top:1px solid #e5e8ef" />
        <p style="white-space:pre-wrap;font-family:sans-serif">${escapeHtml(params.message)}</p>`,
    });
    return { delivered: true };
  } catch (err) {
    console.warn(
      "[contact] Email delivery failed transiently:",
      err instanceof Error ? err.message : "unknown error"
    );
    return { delivered: false };
  }
}
