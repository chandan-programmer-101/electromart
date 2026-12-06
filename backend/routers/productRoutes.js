import express from "express";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import Product from "../models/product.js";
import Order from "../models/order.js";
import Review from "../models/review.js";
import User from "../models/user.js";
import requireAuth from "../middleware/authMiddleware.js";
import asyncHandler from "../utils/asyncHandler.js";

const router = express.Router();

const CATEGORY_ALIASES = {
  phone: "mobile",
  phones: "mobile",
  smartphone: "mobile",
  smartphones: "mobile",
  mob: "mobile",
  mobile: "mobile",
  mobiles: "mobile",
  cell: "mobile",
  lap: "laptop",
  laps: "laptop",
  laptop: "laptop",
  laptops: "laptop",
  notebook: "laptop",
  notebooks: "laptop",
  headphone: "audio",
  headphones: "audio",
  earphone: "audio",
  earphones: "audio",
  earbud: "audio",
  earbuds: "audio",
  buds: "audio",
  neckband: "audio",
  speaker: "audio",
  speakers: "audio",
  tws: "audio",
  audio: "audio",
  fridge: "fridge",
  fridges: "fridge",
  refrigerator: "fridge",
  refrigerators: "fridge",
  tv: "tv",
  tvs: "tv",
  television: "tv",
  televisions: "tv",
  watch: "wearables",
  watches: "wearables",
  smartwatch: "wearables",
  smartwatches: "wearables",
  wearable: "wearables",
  wearables: "wearables",
};

const BRAND_ALIASES = {
  moto: ["moto", "motorola"],
  motorola: ["motorola", "moto"],
  motorala: ["motorola", "moto"],
  motrola: ["motorola", "moto"],
  sam: ["samsung", "galaxy"],
  samsang: ["samsung", "galaxy"],
  samsung: ["samsung", "galaxy"],
  galaxy: ["galaxy", "samsung"],
  gal: ["galaxy", "samsung"],
  apple: ["apple", "iphone", "macbook", "airpods"],
  ip: ["iphone"],
  iph: ["iphone"],
  iphone: ["iphone", "apple"],
  mb: ["macbook"],
  mac: ["macbook", "apple"],
  mba: ["macbook air"],
  mbp: ["macbook pro"],
  op: ["oneplus"],
  oneplus: ["oneplus"],
  mi: ["xiaomi", "redmi", "mi"],
  redmi: ["redmi", "xiaomi", "mi"],
  xiaomi: ["xiaomi", "redmi", "mi"],
  nothing: ["nothing", "cmf"],
  cmf: ["cmf", "nothing"],
  audiotechnica: ["audio-technica"],
  whirpool: ["whirlpool"],
  senheiser: ["sennheiser"],
};

const compact = (text = "") => String(text).toLowerCase().replace(/[^a-z0-9]/g, "");

const isSubsequence = (needle, haystack) => {
  if (!needle || needle.length > haystack.length) return false;
  let i = 0;
  for (let j = 0; j < haystack.length && i < needle.length; j += 1) {
    if (needle[i] === haystack[j]) i += 1;
  }
  return i === needle.length;
};

const scoreProduct = (product, q) => {
  const query = q.trim().toLowerCase();
  const compactQuery = compact(query);
  const tokens = query.split(/\s+/).filter(Boolean);
  if (!tokens.length) return 0;

  const nameLower = String(product.name || "").toLowerCase();
  const compactName = compact(nameLower);
  const category = String(product.category || "").toLowerCase();
  const specsText = Object.values(product.specs || {}).join(" ").toLowerCase();
  const fullText = `${nameLower} ${category} ${String(product.badge || "").toLowerCase()} ${specsText}`;

  const tokenMatches = (token) => {
    const cTok = compact(token);
    if (nameLower.includes(token)) return 4;
    if (cTok && compactName.includes(cTok)) return 3;
    if (CATEGORY_ALIASES[token] === category || category.includes(token)) return 2;
    const expanded = BRAND_ALIASES[token] || BRAND_ALIASES[cTok];
    if (expanded?.some((alias) => nameLower.includes(alias) || compactName.includes(compact(alias)))) {
      return 3;
    }
    if (fullText.includes(token)) return 1;
    // Handle prefixed short tokens like "ip16" -> "ip" + "16"
    const splitMatch = token.match(/^([a-z]+)(\d+[a-z]*)$/);
    if (splitMatch && BRAND_ALIASES[splitMatch[1]]) {
      const [, prefix, rest] = splitMatch;
      if (BRAND_ALIASES[prefix].some((alias) => compactName.includes(compact(alias) + rest))) {
        return 3;
      }
    }
    return 0;
  };

  const scores = tokens.map(tokenMatches);
  if (scores.every((s) => s > 0)) {
    let total = scores.reduce((a, b) => a + b, 0);
    if (nameLower.startsWith(query)) total += 10;
    else if (nameLower.includes(query)) total += 6;
    else if (compactQuery && compactName.includes(compactQuery)) total += 5;
    return total;
  }

  return 0;
};

// GET /api/products                    → sab products
// GET /api/products?category=laptop    → category wise
// GET /api/products?q=iphone           → smart short-name / category / spec search
router.get("/", async (req, res) => {
  try {
    const filter = {};
    if (req.query.category) {
      filter.category = req.query.category.toLowerCase();
    }

    const products = await Product.find(filter).sort({ category: 1, name: 1 });

    if (req.query.q && req.query.q.trim()) {
      const q = req.query.q.trim();
      const tier1 = products
        .map((p) => ({ product: p, score: scoreProduct(p, q) }))
        .filter((entry) => entry.score > 0)
        .sort((a, b) => b.score - a.score || a.product.name.localeCompare(b.product.name))
        .map((entry) => entry.product);

      if (tier1.length > 0) return res.json(tier1);

      const compactQuery = compact(q);
      const tier2 =
        compactQuery.length >= 2
          ? products.filter((p) => isSubsequence(compactQuery, compact(p.name)))
          : [];
      return res.json(tier2);
    }

    res.json(products);
  } catch {
    res.status(500).json({ message: "Failed to load products" });
  }
});

// GET /api/products/:id → single product details with specs
router.get("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid product ID" });
    }

    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.json(product);
  } catch {
    res.status(500).json({ message: "Failed to load product" });
  }
});

// ----- PRODUCT REVIEWS (Verified buyers write; strictly owner-only edit/delete) -----

const getOptionalUser = (req) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return null;
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return null;
  }
};

const serializeReview = (r, currentEmail = "") => ({
  id: String(r._id),
  productId: String(r.productId),
  userName: r.userName,
  rating: r.rating,
  comment: r.comment,
  verifiedPurchase: true,
  isOwner: Boolean(currentEmail && r.userEmail === currentEmail.toLowerCase()),
  edited: Boolean(r.updatedAt && r.createdAt && r.updatedAt.getTime() - r.createdAt.getTime() > 2000),
  createdAt: r.createdAt,
  updatedAt: r.updatedAt,
});

const hasPurchasedProduct = async (email, productId) =>
  Boolean(
    await Order.exists({
      userEmail: email,
      "items.productId": String(productId),
      status: { $ne: "cancelled" },
    })
  );

// GET /api/products/:id/reviews
router.get(
  "/:id/reviews",
  asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid product ID" });
    }

    const viewer = getOptionalUser(req);
    const viewerEmail = String(viewer?.email || "").toLowerCase();

    const rows = await Review.find({ productId: req.params.id }).sort({ createdAt: -1 });
    const reviews = rows.map((r) => serializeReview(r, viewerEmail));
    const hasReviewed = Boolean(viewerEmail && rows.some((r) => r.userEmail === viewerEmail));
    const hasPurchased = viewerEmail ? await hasPurchasedProduct(viewerEmail, req.params.id) : false;

    res.json({
      reviews,
      canReview: Boolean(viewerEmail && hasPurchased && !hasReviewed),
      hasPurchased,
      hasReviewed,
    });
  })
);

// POST /api/products/:id/reviews -> verified buyer only
router.post(
  "/:id/reviews",
  requireAuth,
  asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid product ID" });
    }

    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    const userEmail = String(req.user.email || "").toLowerCase();
    const purchased = await hasPurchasedProduct(userEmail, req.params.id);
    if (!purchased) {
      return res.status(403).json({ message: "Only customers who bought this product can write a review" });
    }

    const existing = await Review.findOne({ productId: req.params.id, userEmail });
    if (existing) {
      return res.status(400).json({ message: "You have already reviewed this product. You can edit your review below." });
    }

    const rating = Number(req.body?.rating);
    const comment = String(req.body?.comment || "").trim();
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ message: "Rating must be between 1 and 5 stars" });
    }
    if (comment.length < 3) {
      return res.status(400).json({ message: "Please write a review comment (at least 3 characters)" });
    }

    const dbUser = await User.findOne({ email: userEmail }).select("name");
    const orderMatch = await Order.findOne({
      userEmail,
      "items.productId": String(req.params.id),
      status: { $ne: "cancelled" },
    }).select("address.fullName customerName");

    const candidates = [req.user.name, dbUser?.name, orderMatch?.customerName, orderMatch?.address?.fullName];
    const cleanName =
      candidates.find((n) => n && String(n).trim() && !String(n).includes("@")) || "Verified Customer";

    const review = await Review.create({
      productId: req.params.id,
      userId: String(req.user.id || ""),
      userEmail,
      userName: String(cleanName).trim(),
      rating,
      comment,
    });

    res.status(201).json(serializeReview(review, userEmail));
  })
);

// PATCH /api/products/:id/reviews/:reviewId -> strictly review owner only
router.patch(
  "/:id/reviews/:reviewId",
  requireAuth,
  asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id) || !mongoose.isValidObjectId(req.params.reviewId)) {
      return res.status(400).json({ message: "Invalid review or product ID" });
    }

    const review = await Review.findOne({ _id: req.params.reviewId, productId: req.params.id });
    if (!review) {
      return res.status(404).json({ message: "Review not found" });
    }

    const userEmail = String(req.user.email || "").toLowerCase();
    if (review.userEmail !== userEmail) {
      return res.status(403).json({ message: "You can only edit your own review" });
    }

    const rating = Number(req.body?.rating);
    const comment = String(req.body?.comment || "").trim();
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ message: "Rating must be between 1 and 5 stars" });
    }
    if (comment.length < 3) {
      return res.status(400).json({ message: "Review comment must be at least 3 characters" });
    }

    review.rating = rating;
    review.comment = comment;
    await review.save();

    res.json(serializeReview(review, userEmail));
  })
);

// DELETE /api/products/:id/reviews/:reviewId -> strictly review owner only
router.delete(
  "/:id/reviews/:reviewId",
  requireAuth,
  asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id) || !mongoose.isValidObjectId(req.params.reviewId)) {
      return res.status(400).json({ message: "Invalid review or product ID" });
    }

    const review = await Review.findOne({ _id: req.params.reviewId, productId: req.params.id });
    if (!review) {
      return res.status(404).json({ message: "Review not found" });
    }

    const userEmail = String(req.user.email || "").toLowerCase();
    if (review.userEmail !== userEmail) {
      return res.status(403).json({ message: "You can only delete your own review" });
    }

    await review.deleteOne();
    res.json({ message: "Review deleted" });
  })
);

export default router;
