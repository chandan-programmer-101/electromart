import express from "express";
import mongoose from "mongoose";
import Product from "../models/product.js";
import Order, { ORDER_STATUSES } from "../models/order.js";
import User from "../models/user.js";
import ContactMessage from "../models/contactMessage.js";
import requireAuth from "../middleware/authMiddleware.js";
import requireAdmin from "../middleware/adminMiddleware.js";
import asyncHandler from "../utils/asyncHandler.js";
import { processExpiredCancelRequests, recordAndSendSms } from "../utils/orderCancellation.js";

const router = express.Router();

// Is router ke sab routes ke liye: login + admin
router.use(requireAuth, requireAdmin);

const CATEGORIES = ["mobile", "laptop", "audio", "fridge", "tv", "wearables"];

const parseProduct = (body = {}) => {
  const name = String(body.name || "").trim();
  const category = String(body.category || "").toLowerCase();
  const price = Number(body.price);

  if (!name) return { error: "Product name is required" };
  if (!CATEGORIES.includes(category)) return { error: "Invalid category" };
  if (!(price > 0)) return { error: "Price must be greater than 0" };

  return {
    data: {
      name,
      category,
      price,
      oldPrice: Number(body.oldPrice) || 0,
      rating: Number(body.rating) || 0,
      reviews: Number(body.reviews) || 0,
      image: String(body.image || ""),
      badge: String(body.badge || ""),
      ...(typeof body.isDeal === "boolean" ? { isDeal: body.isDeal } : {}),
      specs: body.specs && typeof body.specs === "object" ? body.specs : {},
    },
  };
};

const validId = (id, res) => {
  if (mongoose.isValidObjectId(id)) return true;
  res.status(400).json({ message: "Invalid id" });
  return false;
};

// Order (ya orders ki list) me customerName jodta hai: naam User collection se
const attachNames = async (orders) => {
  const list = Array.isArray(orders) ? orders : [orders];
  const emails = [...new Set(list.map((o) => o.userEmail))];
  const users = await User.find({ email: { $in: emails } }).select("name email");
  const nameByEmail = new Map(users.map((u) => [u.email, u.name]));

  const result = list.map((o) => ({
    ...o.toJSON(),
    customerName:
      o.customerName || nameByEmail.get(o.userEmail) || o.address?.fullName || o.userEmail,
  }));

  return Array.isArray(orders) ? result : result[0];
};

// ----- PRODUCTS -----

// POST /api/admin/products → naya product (database me save)
router.post(
  "/products",
  asyncHandler(async (req, res) => {
    const { data, error } = parseProduct(req.body);
    if (error) return res.status(400).json({ message: error });

    const product = await Product.create(data);
    res.status(201).json(product);
  })
);

// PUT /api/admin/products/:id → product edit
router.put(
  "/products/:id",
  asyncHandler(async (req, res) => {
    if (!validId(req.params.id, res)) return;

    const { data, error } = parseProduct(req.body);
    if (error) return res.status(400).json({ message: error });

    const product = await Product.findByIdAndUpdate(req.params.id, data, {
      returnDocument: "after",
      runValidators: true,
    });
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.json(product);
  })
);

// DELETE /api/admin/products → delete all products
router.delete(
  "/products",
  asyncHandler(async (req, res) => {
    const result = await Product.deleteMany({});
    res.json({
      message: `Deleted ${result.deletedCount || 0} products`,
      deletedCount: result.deletedCount || 0,
    });
  })
);

// DELETE /api/admin/products/:id → delete product
router.delete(
  "/products/:id",
  asyncHandler(async (req, res) => {
    if (!validId(req.params.id, res)) return;

    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.json({ message: "Product deleted" });
  })
);

// ----- ORDERS -----

// GET /api/admin/orders?status=shipped → customer orders
router.get(
  "/orders",
  asyncHandler(async (req, res) => {
    await processExpiredCancelRequests();
    const adminEmails = await User.find({ role: "admin" }).distinct("email");

    const filter = { userEmail: { $nin: adminEmails } };
    if (ORDER_STATUSES.includes(req.query.status)) {
      filter.status = req.query.status;
    }

    const orders = await Order.find(filter).sort({ createdAt: -1 });
    res.json(await attachNames(orders));
  })
);

// GET /api/admin/orders/:id → single order details
router.get(
  "/orders/:id",
  asyncHandler(async (req, res) => {
    if (!validId(req.params.id, res)) return;
    await processExpiredCancelRequests();

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found" });
    res.json(await attachNames(order));
  })
);

// PATCH /api/admin/orders/:id/status → status update + history
router.patch(
  "/orders/:id/status",
  asyncHandler(async (req, res) => {
    if (!validId(req.params.id, res)) return;

    const { status, note = "" } = req.body;
    if (!ORDER_STATUSES.includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found" });

    const prevStatus = order.status;
    order.status = status;
    if (status === "cancelled") {
      order.cancelledAt = new Date();
      if (prevStatus !== "cancelled") {
        await recordAndSendSms(order, {
          event: "cancelled_by_admin",
          subject: `Order ${order.orderNumber} Cancelled`,
          message: `ElectroMart: Your order ${order.orderNumber} has been cancelled.${String(note).trim() ? ` Note: ${String(note).trim()}` : ""}`,
        });
      }
    }
    if (status === "return_requested") order.returnRequestedAt = new Date();

    order.statusHistory.push({
      status,
      note: String(note).trim() || "Status updated by admin",
    });

    await order.save();
    res.json(await attachNames(order));
  })
);

// PATCH /api/admin/orders/:id/cancel-decision → approve or reject customer cancel request
router.patch(
  "/orders/:id/cancel-decision",
  asyncHandler(async (req, res) => {
    if (!validId(req.params.id, res)) return;

    const { action, note = "" } = req.body;
    if (!["approve", "reject"].includes(action)) {
      return res.status(400).json({ message: "Action must be 'approve' or 'reject'" });
    }

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found" });
    if (order.status !== "cancel_requested") {
      return res.status(400).json({ message: "No pending cancellation request on this order" });
    }

    const cleanNote = String(note).trim();

    if (action === "approve") {
      order.status = "cancelled";
      order.cancelledAt = new Date();
      order.statusHistory.push({
        status: "cancelled",
        note: cleanNote || `Cancellation request approved${order.cancelReason ? ` (${order.cancelReason})` : ""}`,
      });
      await recordAndSendSms(order, {
        event: "cancelled_by_admin",
        subject: `Order ${order.orderNumber} Cancelled`,
        message: `ElectroMart: Your cancellation request for Order ${order.orderNumber} has been approved and your order is now cancelled.`,
      });
    } else {
      const priorStep = [...(order.statusHistory || [])]
        .reverse()
        .find((h) => ["placed", "packed", "shipped", "out_for_delivery", "delivered"].includes(h.status));
      const restoreStatus = priorStep ? priorStep.status : "placed";
      const rejectReason = cleanNote || "Cancellation request declined";

      order.status = restoreStatus;
      order.cancelRejectedReason = rejectReason;
      order.cancelAutoAt = undefined;
      order.statusHistory.push({
        status: restoreStatus,
        note: `Cancellation request declined: ${rejectReason}`,
      });
      await recordAndSendSms(order, {
        event: "cancel_rejected",
        subject: `Cancel Request Update - Order ${order.orderNumber}`,
        message: `ElectroMart: Your cancel request for Order ${order.orderNumber} could not be approved (${rejectReason}). Order remains active.`,
      });
    }

    await order.save();
    res.json(await attachNames(order));
  })
);

// ----- USERS -----

// GET /api/admin/users → customers ki list (naam, email, phone, address latest order se)
router.get(
  "/users",
  asyncHandler(async (req, res) => {
    const users = await User.find({ role: { $ne: "admin" } })
      .sort({ createdAt: -1 })
      .select("name email createdAt");

    const emails = users.map((u) => u.email);
    const orders = await Order.find({ userEmail: { $in: emails } }).sort({ createdAt: -1 });

    const latest = new Map();
    const counts = new Map();
    for (const o of orders) {
      counts.set(o.userEmail, (counts.get(o.userEmail) || 0) + 1);
      if (!latest.has(o.userEmail)) latest.set(o.userEmail, o);
    }

    res.json(
      users.map((u) => {
        const o = latest.get(u.email);
        return {
          id: String(u._id),
          name: u.name,
          email: u.email,
          phone: o?.address?.phone || "",
          address: o?.address?.address || "",
          city: o?.address?.city || "",
          pincode: o?.address?.pincode || "",
          orderCount: counts.get(u.email) || 0,
        };
      })
    );
  })
);

// ----- CONTACT MESSAGES -----

router.get(
  "/messages",
  asyncHandler(async (req, res) => {
    const rows = await ContactMessage.find().sort({ createdAt: -1 });
    res.json(rows);
  })
);

router.patch(
  "/messages/:id",
  asyncHandler(async (req, res) => {
    if (!validId(req.params.id, res)) return;
    const status = req.body?.status === "resolved" ? "resolved" : "new";
    const doc = await ContactMessage.findByIdAndUpdate(
      req.params.id,
      { status },
      { returnDocument: "after" }
    );
    if (!doc) return res.status(404).json({ message: "Message not found" });
    res.json(doc);
  })
);

router.delete(
  "/messages/:id",
  asyncHandler(async (req, res) => {
    if (!validId(req.params.id, res)) return;
    const doc = await ContactMessage.findByIdAndDelete(req.params.id);
    if (!doc) return res.status(404).json({ message: "Message not found" });
    res.json({ message: "Message deleted" });
  })
);

export default router;