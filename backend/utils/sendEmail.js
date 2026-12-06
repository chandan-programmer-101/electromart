import nodemailer from "nodemailer";

const BREVO_SMTP_URL = "https://api.brevo.com/v3/smtp/email";
const BREVO_SENDERS_URL = "https://api.brevo.com/v3/senders";

const cleanEnv = (val = "") => String(val).trim().replace(/^["']|["']$/g, "");

const isPlaceholderValue = (val = "") =>
  !val ||
  val === "aapka_gmail@gmail.com" ||
  val === "your_gmail@gmail.com" ||
  val === "gmail_app_password" ||
  val === "your_gmail_app_password";

let cachedBrevoSender = null;

const resolveBrevoSender = async (apiKey) => {
  const configuredEmail = cleanEnv(
    process.env.BREVO_SENDER_EMAIL || process.env.ADMIN_EMAIL || process.env.EMAIL_USER
  );
  const configuredName = cleanEnv(process.env.BREVO_SENDER_NAME || process.env.ADMIN_NAME);

  if (!isPlaceholderValue(configuredEmail)) {
    return {
      name: configuredName || "ElectroMart",
      email: configuredEmail,
    };
  }

  if (cachedBrevoSender) {
    return {
      name: configuredName || cachedBrevoSender.name || "ElectroMart",
      email: cachedBrevoSender.email,
    };
  }

  const res = await fetch(BREVO_SENDERS_URL, {
    headers: { "api-key": apiKey },
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) return null;

  const data = await res.json().catch(() => ({}));
  const senders = Array.isArray(data.senders) ? data.senders : [];
  const activeSender = senders.find((s) => s.active && s.email) || senders.find((s) => s.email);
  if (!activeSender?.email) return null;

  cachedBrevoSender = {
    name: activeSender.name || "ElectroMart",
    email: activeSender.email,
  };

  return {
    name: configuredName || cachedBrevoSender.name,
    email: cachedBrevoSender.email,
  };
};

const sendViaBrevo = async ({ apiKey, to, subject, text, html, replyTo }) => {
  const sender = await resolveBrevoSender(apiKey);
  if (!sender?.email) {
    return {
      delivered: false,
      mode: "brevo_config_missing",
      reason: "ADMIN_EMAIL (verified Brevo sender) is not configured in backend/.env",
    };
  }

  const normalizedReplyTo =
    typeof replyTo === "string"
      ? { email: replyTo }
      : replyTo?.email
        ? { email: replyTo.email, ...(replyTo.name ? { name: replyTo.name } : {}) }
        : null;

  const emailData = {
    sender,
    to: [{ email: to }],
    subject,
    ...(normalizedReplyTo ? { replyTo: normalizedReplyTo } : {}),
    ...(html ? { htmlContent: html } : {}),
    ...(text ? { textContent: text } : {}),
  };

  const res = await fetch(BREVO_SMTP_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "api-key": apiKey,
    },
    body: JSON.stringify(emailData),
    signal: AbortSignal.timeout(7000),
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errMsg = payload?.message || res.statusText || `HTTP ${res.status}`;
    throw new Error(errMsg);
  }

  console.log(`[BREVO EMAIL SENT] ${to} | ${subject}`);
  return { delivered: true, mode: "brevo", messageId: payload?.messageId };
};

const sendEmail = async ({ to, subject, text, html, replyTo }) => {
  const brevoApiKey = cleanEnv(process.env.BREVO_API_KEY || process.env.BREVO_API);

  if (brevoApiKey) {
    try {
      const brevoResult = await sendViaBrevo({ apiKey: brevoApiKey, to, subject, text, html, replyTo });
      if (brevoResult.delivered) return brevoResult;
      console.error("Brevo config warning:", brevoResult.reason);
      return brevoResult;
    } catch (error) {
      console.error("Brevo email failed:", error.message);
      console.log(`[DEV OTP] ${to}: ${text}`);
      return { delivered: false, mode: "brevo_error", reason: error.message };
    }
  }

  const emailUser = cleanEnv(process.env.EMAIL_USER);
  const rawPass = cleanEnv(process.env.EMAIL_PASS);
  const emailPass = rawPass.replace(/\s+/g, "");

  const smtpHost = cleanEnv(process.env.SMTP_HOST);
  const smtpPort = Number(cleanEnv(process.env.SMTP_PORT)) || 587;
  const smtpUser = cleanEnv(process.env.SMTP_USER) || emailUser;
  const smtpPass = cleanEnv(process.env.SMTP_PASS) || emailPass;

  const hasCustomSmtp = Boolean(smtpHost && smtpUser && smtpPass);
  const hasGmail = !isPlaceholderValue(emailUser) && !isPlaceholderValue(emailPass);

  if (!hasCustomSmtp && !hasGmail) {
    console.log(`[DEV OTP] ${to}: ${text}`);
    return {
      delivered: false,
      mode: "dev_terminal",
      reason: "BREVO_API / BREVO_API_KEY or SMTP credentials are not configured in backend/.env",
    };
  }

  try {
    const transporter = hasCustomSmtp
      ? nodemailer.createTransport({
          host: smtpHost,
          port: smtpPort,
          secure: smtpPort === 465,
          auth: { user: smtpUser, pass: smtpPass },
        })
      : nodemailer.createTransport({
          service: "gmail",
          auth: { user: emailUser, pass: emailPass },
        });

    const replyAddress = typeof replyTo === "string" ? replyTo : replyTo?.email;
    await transporter.sendMail({
      from: `"ElectroMart" <${smtpUser}>`,
      to,
      subject,
      text,
      ...(replyAddress ? { replyTo: replyAddress } : {}),
      ...(html ? { html } : {}),
    });

    console.log(`[EMAIL SENT] ${to} | ${subject}`);
    return { delivered: true, mode: hasCustomSmtp ? "smtp" : "gmail" };
  } catch (error) {
    console.error("Email send failed:", error.message);
    console.log(`[DEV OTP] ${to}: ${text}`);
    return { delivered: false, mode: "dev_terminal", reason: error.message };
  }
};

export default sendEmail;
