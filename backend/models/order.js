import mongoose from "mongoose";

export const ORDER_STATUSES = [
  "placed",
  "packed",
  "shipped",
  "out_for_delivery",
  "delivered",
  "cancel_requested",
  "cancelled",
  "return_requested",
  "returned",
];

const itemSchema = new mongoose.Schema(
  {
    productId: String,
    name: String,
    image: String,
    price: Number,
    qty: Number,
  },
  { _id: false }
);

const historySchema = new mongoose.Schema(
  {
    status: { type: String, enum: ORDER_STATUSES },
    note: { type: String, default: "" },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const smsLogSchema = new mongoose.Schema(
  {
    phone: { type: String, default: "" },
    message: { type: String, required: true },
    event: { type: String, default: "" },
    channel: { type: String, default: "sms_logged" },
    sentAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true, index: true },
    userEmail: { type: String, required: true, index: true },
    customerName: { type: String, default: "" },
    items: [itemSchema],
    subtotal: Number,
    delivery: Number,
    total: Number,
    payment: { type: String, enum: ["cod", "upi", "card"] },
    paymentRef: { type: String, default: "" },
    paymentStatus: { type: String, default: "cod" },
    address: {
      fullName: String,
      phone: String,
      address: String,
      city: String,
      pincode: String,
    },
    status: { type: String, enum: ORDER_STATUSES, default: "placed" },
    statusHistory: [historySchema],
    cancelReason: { type: String, default: "" },
    cancelRequestedAt: Date,
    cancelAutoAt: Date,
    cancelRejectedReason: { type: String, default: "" },
    cancelledAt: Date,
    returnReason: { type: String, default: "" },
    returnRequestedAt: Date,
    smsLogs: [smsLogSchema],
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (doc, ret) => {
        ret.id = ret._id;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Frontend ke purane code se match karne ke liye
orderSchema.virtual("placedAt").get(function () {
  return this.createdAt;
});

export default mongoose.model("Order", orderSchema);