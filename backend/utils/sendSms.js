const normalizePhone = (phone = "") => {
  const digits = String(phone).replace(/\D/g, "");
  if (digits.length === 10) return { local10: digits, e164: `+91${digits}` };
  if (digits.length === 12 && digits.startsWith("91")) {
    return { local10: digits.slice(2), e164: `+${digits}` };
  }
  return { local10: digits, e164: digits ? `+${digits}` : "" };
};

/**
 * Sends an SMS notification to the customer's mobile number.
 * Uses Fast2SMS or Twilio when env credentials are provided; otherwise logs cleanly in server terminal.
 */
const sendSms = async ({ phone, message }) => {
  const { local10, e164 } = normalizePhone(phone);
  if (!local10) return { ok: false, channel: "skipped" };

  const fast2smsKey = process.env.FAST2SMS_API_KEY;
  if (fast2smsKey && local10.length === 10) {
    try {
      const res = await fetch("https://www.fast2sms.com/dev/bulkV2", {
        method: "POST",
        headers: {
          authorization: fast2smsKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          route: "q",
          message,
          numbers: local10,
        }),
      });
      if (res.ok) {
        return { ok: true, channel: "fast2sms", phone: e164 };
      }
      console.error("Fast2SMS failed:", res.status);
    } catch (err) {
      console.error("Fast2SMS error:", err.message);
    }
  }

  const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER } = process.env;
  if (TWILIO_ACCOUNT_SID && TWILIO_AUTH_TOKEN && TWILIO_PHONE_NUMBER && e164) {
    try {
      const auth = Buffer.from(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`).toString("base64");
      const params = new URLSearchParams({
        To: e164,
        From: TWILIO_PHONE_NUMBER,
        Body: message,
      });
      const res = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/Messages.json`,
        {
          method: "POST",
          headers: {
            Authorization: `Basic ${auth}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: params.toString(),
        }
      );
      if (res.ok) {
        return { ok: true, channel: "twilio", phone: e164 };
      }
      console.error("Twilio SMS failed:", res.status);
    } catch (err) {
      console.error("Twilio SMS error:", err.message);
    }
  }

  console.log(`[SMS -> ${e164}] ${message}`);
  return { ok: true, channel: "sms_logged", phone: e164 };
};

export default sendSms;
