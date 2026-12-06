import Order from "../models/order.js";
import sendSms from "./sendSms.js";
import sendEmail from "./sendEmail.js";

export const HOUR_MS = 60 * 60 * 1000;
export const CANCEL_WINDOW_MS = 12 * HOUR_MS;

export const recordAndSendSms = async (order, { event, message, subject }) => {
  const phone = order.address?.phone || "";
  let channel = "sms_logged";

  if (phone) {
    const result = await sendSms({ phone, message });
    channel = result.channel || "sms_logged";
    order.smsLogs = order.smsLogs || [];
    order.smsLogs.push({
      phone,
      message,
      event,
      channel,
      sentAt: new Date(),
    });
  }

  if (order.userEmail) {
    sendEmail({
      to: order.userEmail,
      subject: subject || `ElectroMart Order ${order.orderNumber} Update`,
      text: message,
    }).catch(() => {});
  }

  return channel;
};

let processing = false;

/**
 * Auto-cancels any pending cancel_requested orders whose 12-hour admin review deadline has elapsed,
 * and sends a cancellation SMS notification to the customer's mobile number.
 */
export const processExpiredCancelRequests = async () => {
  if (processing) return 0;
  processing = true;
  try {
    const now = new Date();
    const fallbackCutoff = new Date(Date.now() - CANCEL_WINDOW_MS);

    const expiredOrders = await Order.find({
      status: "cancel_requested",
      $or: [
        { cancelAutoAt: { $lte: now } },
        { cancelAutoAt: { $exists: false }, cancelRequestedAt: { $lte: fallbackCutoff } },
      ],
    });

    let updatedCount = 0;
    for (const order of expiredOrders) {
      order.status = "cancelled";
      order.cancelledAt = new Date();
      order.statusHistory.push({
        status: "cancelled",
        note: "Auto-cancelled after 12 hours",
      });

      const reasonPart = order.cancelReason ? ` (Reason: ${order.cancelReason})` : "";
      await recordAndSendSms(order, {
        event: "auto_cancelled_12h",
        subject: `Order ${order.orderNumber} Cancelled`,
        message: `ElectroMart: Your order ${order.orderNumber} has been cancelled after 12 hours${reasonPart}.`,
      });

      await order.save();
      updatedCount += 1;
    }
    return updatedCount;
  } catch (err) {
    console.error("processExpiredCancelRequests error:", err.message);
    return 0;
  } finally {
    processing = false;
  }
};
