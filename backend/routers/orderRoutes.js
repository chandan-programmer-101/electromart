import express from "express";
import mongoose from "mongoose";
import Order from "../models/order.js";
import Product from "../models/product.js";
import requireAuth from "../middleware/authMiddleware.js";
import asyncHandler from "../utils/asyncHandler.js";
import {
  CANCEL_WINDOW_MS,
  processExpiredCancelRequests,
  recordAndSendSms,
} from "../utils/orderCancellation.js";

const router = express.Router();

const newOrderNumber = async () => {
  for (let i = 0; i < 5; i += 1) {
    const candidate = `EM${Math.floor(100000 + Math.random() * 900000)}`;
    if (!(await Order.exists({ orderNumber: candidate }))) return candidate;
  }
  return `EM${Date.now().toString().slice(-6)}`;
};

// Logged-in user ka hi order milega
const findOwnOrder = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400).json({ message: "Invalid order id" });
    return null;
  }
  const order = await Order.findOne({ _id: req.params.id, userEmail: req.user.email });
  if (!order) {
    res.status(404).json({ message: "Order not found" });
    return null;
  }
  return order;
};

// POST /api/orders → create new order
router.post(
  "/",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { items, address, payment, paymentRef = "" } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: "Your cart is empty" });
    }
    if (!address?.fullName?.trim() || address.fullName.includes("@")) {
      return res.status(400).json({ message: "Please enter a valid full name for delivery" });
    }
    if (!address?.address?.trim() || !address?.city?.trim()) {
      return res.status(400).json({ message: "Delivery address and city are required" });
    }
    if (!/^\d{10}$/.test(address?.phone || "") || !/^\d{6}$/.test(address?.pincode || "")) {
      return res.status(400).json({ message: "Phone must be 10 digits and pincode must be 6 digits" });
    }
    if (!["cod", "upi", "card"].includes(payment)) {
      return res.status(400).json({ message: "Invalid payment method" });
    }

    const ids = items.map((i) => i.productId);
    if (!ids.every((id) => mongoose.isValidObjectId(id))) {
      return res.status(400).json({
        message: "Cart contains outdated products. Please clear your cart and add them again.",
      });
    }

    const products = await Product.find({ _id: { $in: ids } });
    const byId = new Map(products.map((p) => [String(p._id), p]));
    if (byId.size !== new Set(ids).size) {
      return res.status(400).json({ message: "Some products were not found. Please review your cart." });
    }

    const orderItems = items.map((i) => {
      const p = byId.get(String(i.productId));
      const qty = Math.min(Math.max(parseInt(i.qty, 10) || 1, 1), 10);
      return { productId: String(p._id), name: p.name, image: p.image, price: p.price, qty };
    });

    const subtotal = orderItems.reduce((sum, i) => sum + i.price * i.qty, 0);
    const delivery = subtotal >= 999 ? 0 : 49;

    const order = await Order.create({
      orderNumber: await newOrderNumber(),
      userEmail: req.user.email,
      customerName: req.user.name,
      items: orderItems,
      subtotal,
      delivery,
      total: subtotal + delivery,
      payment,
      paymentRef: String(paymentRef).trim(),
      paymentStatus: payment === "upi" ? "pending_verification" : "cod",
      address: {
        fullName: address.fullName.trim(),
        phone: address.phone,
        address: address.address.trim(),
        city: address.city.trim(),
        pincode: address.pincode,
      },
      statusHistory: [{ status: "placed", note: "Order placed" }],
    });

    res.status(201).json(order);
  })
);

// GET /api/orders/mine → all orders for logged-in user
router.get(
  "/mine",
  requireAuth,
  asyncHandler(async (req, res) => {
    await processExpiredCancelRequests();
    const orders = await Order.find({ userEmail: req.user.email }).sort({ createdAt: -1 });
    res.json(orders);
  })
);

// GET /api/orders/track/:orderNumber → single order status
router.get(
  "/track/:orderNumber",
  requireAuth,
  asyncHandler(async (req, res) => {
    await processExpiredCancelRequests();
    const order = await Order.findOne({
      orderNumber: req.params.orderNumber.toUpperCase(),
      userEmail: req.user.email,
    });
    if (!order) return res.status(404).json({ message: "Order not found" });
    res.json(order);
  })
);

// PATCH /api/orders/:id/cancel → request cancellation within 12 hours (goes to admin; auto-cancels in 12h if admin doesn't act)
router.patch(
  "/:id/cancel",
  requireAuth,
  asyncHandler(async (req, res) => {
    await processExpiredCancelRequests();
    const order = await findOwnOrder(req, res);
    if (!order) return;

    const reason = String(req.body?.reason || "").trim();
    if (reason.length < 3) {
      return res.status(400).json({ message: "Please provide a valid reason for cancellation" });
    }

    const elapsed = Date.now() - order.createdAt.getTime();
    if (elapsed >= CANCEL_WINDOW_MS) {
      return res.status(400).json({ message: "12-hour cancellation window has expired. Return request is now available." });
    }
    if (order.status === "cancel_requested") {
      return res.status(400).json({ message: "Cancellation request has already been submitted" });
    }
    if (["cancelled", "return_requested", "returned"].includes(order.status)) {
      return res.status(400).json({ message: "This order can no longer be cancelled" });
    }

    order.status = "cancel_requested";
    order.cancelReason = reason;
    order.cancelRejectedReason = "";
    order.cancelRequestedAt = new Date();
    order.cancelAutoAt = new Date(Date.now() + CANCEL_WINDOW_MS);
    order.statusHistory.push({
      status: "cancel_requested",
      note: `Cancellation requested: ${reason}`,
    });

    await recordAndSendSms(order, {
      event: "cancel_requested",
      subject: `Cancellation Request Received - Order ${order.orderNumber}`,
      message: `ElectroMart: Cancellation request for Order ${order.orderNumber} (Reason: ${reason}) received. If not processed within 12 hours, the order will auto-cancel and you will receive an SMS confirmation.`,
    });

    await order.save();
    res.json(order);
  })
);

// PATCH /api/orders/:id/return → return request after 12 hours
router.patch(
  "/:id/return",
  requireAuth,
  asyncHandler(async (req, res) => {
    await processExpiredCancelRequests();
    const order = await findOwnOrder(req, res);
    if (!order) return;

    const elapsed = Date.now() - order.createdAt.getTime();
    if (elapsed < CANCEL_WINDOW_MS) {
      return res.status(400).json({ message: "Cancel within 12 hours; return requests open afterward" });
    }
    if (["cancel_requested", "cancelled", "return_requested", "returned"].includes(order.status)) {
      return res.status(400).json({ message: "Return request is not available for this order" });
    }

    const reason = String(req.body?.reason || "").trim();
    order.status = "return_requested";
    order.returnReason = reason;
    order.returnRequestedAt = new Date();
    order.statusHistory.push({
      status: "return_requested",
      note: reason ? `Return requested by customer: ${reason}` : "Return requested by customer",
    });
    await order.save();
    res.json(order);
  })
);

export default router;