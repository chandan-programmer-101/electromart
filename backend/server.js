import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import connectDB from "./config/db.js";
import productRoutes from "./routers/productRoutes.js";
import authRoutes from "./routers/authRoutes.js";
import orderRoutes from "./routers/orderRoutes.js";
import adminRoutes from "./routers/adminRoutes.js";
import pincodeRoutes from "./routers/pincodeRoutes.js";
import supportRoutes from "./routers/supportRoutes.js";
import { processExpiredCancelRequests } from "./utils/orderCancellation.js";

dotenv.config();

const app = express();

// --- MIDDLEWARE ---
app.use(cors({
  origin: "*",
  methods: "GET,HEAD,PUT,PATCH,POST,DELETE",
  preflightContinue: false,
  optionsSuccessStatus: 204,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const PORT = process.env.PORT || 8080;

// --- ROUTES ---
app.get("/", (req, res) => {
  res.send("API is running...");
});

app.use("/api", async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    res.status(500).json({ message: "Database connection failed" });
  }
});

app.get("/api/test", (req, res) => {
  res.json({ message: "GET request received" });
});

app.use("/api/products", productRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/pincode", pincodeRoutes);
app.use("/api/support", supportRoutes);

app.use("/api", (req, res) => {
  res.status(404).json({ message: "API endpoint nahi mila" });
});

app.use((err, req, res, next) => {
  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Invalid JSON request body" });
  }
  console.error("Unhandled error:", err);
  res.status(500).json({ message: "Server error" });
});

// --- START SERVER ---
const startServer = async () => {
  if (!process.env.JWT_SECRET) {
    console.error("JWT_SECRET .env me missing hai");
    process.exit(1);
  }
  await connectDB();
  processExpiredCancelRequests();
  setInterval(processExpiredCancelRequests, 60 * 1000);
  app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
  });
};

if (!process.env.VERCEL) {
  startServer();
}

export default app;