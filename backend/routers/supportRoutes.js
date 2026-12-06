import express from "express";
import jwt from "jsonwebtoken";
import Product from "../models/product.js";
import Order from "../models/order.js";
import ContactMessage from "../models/contactMessage.js";
import asyncHandler from "../utils/asyncHandler.js";
import sendEmail from "../utils/sendEmail.js";

const router = express.Router();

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

const CATEGORY_PATTERNS = [
  { cat: "mobile", re: /\b(phone|phones|mobile|mobiles|smartphone|smartphones|5g|iphone|galaxy|redmi|realme|vivo|oppo|oneplus|moto|motorola|nothing|cmf)\b/i },
  { cat: "laptop", re: /\b(laptop|laptops|notebook|macbook|thinkpad|chromebook|ideapad|vivobook|pavilion|inspiron)\b/i },
  { cat: "audio", re: /\b(audio|headphone|headphones|earphone|earphones|earbuds|buds|airpods|speaker|speakers|tws|neckband|anc|bose|jbl|boat|sony|sennheiser)\b/i },
  { cat: "tv", re: /\b(tv|tvs|television|oled|qled|4k tv|smart tv)\b/i },
  { cat: "fridge", re: /\b(fridge|fridges|refrigerator|refrigerators|freezer|double door|single door)\b/i },
  { cat: "wearables", re: /\b(watch|watches|smartwatch|smartwatches|band|fitness|wearable|wearables)\b/i },
];

const extractBudget = (text) => {
  const underMatch = text.match(/(?:under|below|less than|within|max|budget|ke andar|ke niche|se kam)\s*₹?\s*(\d+(?:,\d+)*)\s*(k)?/i);
  if (underMatch) {
    const raw = Number(underMatch[1].replace(/,/g, ""));
    return { max: underMatch[2] ? raw * 1000 : raw };
  }
  const aroundMatch = text.match(/(?:around|near|approx|ke aas paas)\s*₹?\s*(\d+(?:,\d+)*)\s*(k)?/i);
  if (aroundMatch) {
    const mid = Number(aroundMatch[1].replace(/,/g, "")) * (aroundMatch[2] ? 1000 : 1);
    return { min: Math.round(mid * 0.75), max: Math.round(mid * 1.25) };
  }
  const plainK = text.match(/\b(\d{1,3})\s*k\b/i);
  if (plainK) {
    const val = Number(plainK[1]) * 1000;
    return { max: val };
  }
  return null;
};

const extractCategory = (text) => CATEGORY_PATTERNS.find((entry) => entry.re.test(text))?.cat || "";

const toSuggestionCard = (p) => ({
  id: String(p._id),
  name: p.name,
  category: p.category,
  price: p.price,
  oldPrice: p.oldPrice || 0,
  rating: p.rating || 0,
  image: p.image || "",
  specsSummary: p.specs
    ? Object.values(p.specs).slice(0, 3).join(" · ")
    : "",
});

const lookupIndiaPincode = async (pin) => {
  try {
    const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`);
    if (!res.ok) return null;
    const data = await res.json();
    const first = Array.isArray(data) ? data[0] : null;
    if (first?.Status === "Success" && first?.PostOffice?.length) {
      const po = first.PostOffice[0];
      return {
        found: true,
        area: po.Name,
        city: po.District,
        state: po.State,
      };
    }
    return { found: false };
  } catch {
    return null;
  }
};

const tryExternalLLM = async ({ message, history, contextText }) => {
  const geminiKey = process.env.GEMINI_API_KEY;
  if (geminiKey) {
    try {
      const contents = [
        ...(Array.isArray(history) ? history.slice(-6) : []).map((m) => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: String(m.text || "") }],
        })),
        {
          role: "user",
          parts: [
            {
              text: `You are ElectroMart AI Support Assistant. Answer concisely, warmly, and solve the customer's question accurately using the store context below. Reply in the same language (English or Hinglish) the customer used. Do not invent order numbers or prices outside context.\n\nSTORE CONTEXT:\n${contextText}\n\nCUSTOMER MESSAGE: ${message}`,
            },
          ],
        },
      ];
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contents }),
        }
      );
      if (res.ok) {
        const json = await res.json();
        const replyText = json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (replyText) return replyText;
      }
    } catch {
      // Fallback to built-in smart assistant below
    }
  }

  const openaiKey = process.env.OPENAI_API_KEY;
  if (openaiKey) {
    try {
      const messages = [
        {
          role: "system",
          content: `You are ElectroMart AI Support Assistant. Solve the customer's question concisely using the live store context. Reply in the customer's language (English or Hinglish).\n\nSTORE CONTEXT:\n${contextText}`,
        },
        ...(Array.isArray(history) ? history.slice(-6) : []).map((m) => ({
          role: m.role === "assistant" ? "assistant" : "user",
          content: String(m.text || ""),
        })),
        { role: "user", content: message },
      ];
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${openaiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ model: "gpt-4o-mini", messages, max_tokens: 350 }),
      });
      if (res.ok) {
        const json = await res.json();
        const replyText = json?.choices?.[0]?.message?.content?.trim();
        if (replyText) return replyText;
      }
    } catch {
      // Fallback to built-in smart assistant below
    }
  }

  return null;
};

// POST /api/support/chat
router.post(
  "/chat",
  asyncHandler(async (req, res) => {
    const message = String(req.body?.message || "").trim();
    const history = Array.isArray(req.body?.history) ? req.body.history : [];

    if (!message) {
      return res.status(400).json({ message: "Please type your question" });
    }

    const viewer = getOptionalUser(req);
    const viewerEmail = String(viewer?.email || "").toLowerCase();
    const qLower = message.toLowerCase();

    let userOrders = [];
    if (viewerEmail) {
      userOrders = await Order.find({ userEmail: viewerEmail })
        .sort({ createdAt: -1 })
        .limit(5);
    }

    // Check specific order number in query (e.g. EM466603)
    const orderNumMatch = message.match(/\bEM\d{4,10}\b/i);
    let matchedOrder = null;
    if (orderNumMatch && viewerEmail) {
      matchedOrder = await Order.findOne({
        orderNumber: orderNumMatch[0].toUpperCase(),
        userEmail: viewerEmail,
      });
    } else if (userOrders.length > 0) {
      matchedOrder = userOrders[0];
    }

    // Check 6-digit Indian pincode in query
    const pinMatch = message.match(/\b([1-9]\d{5})\b/);
    const pinInfo = pinMatch ? await lookupIndiaPincode(pinMatch[1]) : null;

    // Search matching products for recommendations / price / specs
    const budget = extractBudget(message);
    const category = extractCategory(message);
    const stopWords = new Set([
      "i", "me", "my", "need", "want", "looking", "for", "best", "good", "top", "suggest", "recommend",
      "show", "find", "price", "specs", "specification", "review", "under", "below", "above", "between",
      "with", "and", "or", "the", "a", "an", "is", "are", "please", "can", "you", "tell", "about",
      "batao", "chahiye", "ka", "ki", "ke", "hai", "se", "kam", "mein", "me", "kaunsa", "konsa",
      "phone", "mobile", "laptop", "tv", "fridge", "watch", "audio", "headphone", "headphones",
    ]);
    const searchTokens = qLower
      .replace(/[^\w\s]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length >= 2 && !stopWords.has(t) && !/^\d+k?$/.test(t));

    const prodFilter = {};
    if (category) prodFilter.category = category;
    if (budget) {
      prodFilter.price = {};
      if (budget.min) prodFilter.price.$gte = budget.min;
      if (budget.max) prodFilter.price.$lte = budget.max;
    }

    let candidateProducts = await Product.find(prodFilter).limit(400);
    if (searchTokens.length > 0) {
      const scored = candidateProducts
        .map((p) => {
          const hay = `${p.name} ${p.category} ${Object.values(p.specs || {}).join(" ")}`.toLowerCase();
          const hits = searchTokens.reduce((acc, tok) => acc + (hay.includes(tok) ? 1 : 0), 0);
          return { p, hits };
        })
        .filter((x) => x.hits > 0)
        .sort((a, b) => b.hits - a.hits || (b.p.rating || 0) - (a.p.rating || 0));
      candidateProducts = scored.map((x) => x.p);
    } else if (/\b(deal|deals|offer|discount|sale|sasta)\b/i.test(message)) {
      candidateProducts = candidateProducts
        .filter((p) => p.isDeal === true || (p.oldPrice > p.price))
        .sort((a, b) => (b.rating || 0) - (a.rating || 0));
    } else if (/\b(camera|selfie|photo)\b/i.test(message)) {
      candidateProducts = candidateProducts.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    } else {
      candidateProducts = candidateProducts.sort(
        (a, b) => (b.rating || 0) - (a.rating || 0) || (b.reviews || 0) - (a.reviews || 0)
      );
    }

    const topProducts = candidateProducts.slice(0, 3).map(toSuggestionCard);

    const contextSummary = [
      "Policies: Cancel request (with reason) within 12 hours of placing order (auto-cancels in 12h if unresolved + SMS). Return Request opens after 12 hours (7-day replacement). 1-year brand warranty. Free delivery on orders ₹999+ (₹49 below ₹999). 5% instant cashback on select credit cards (up to ₹1,500) & 6-month No-Cost EMI above ₹3,000. Only verified buyers can submit reviews and only the author can edit/delete their review.",
      matchedOrder
        ? `User's latest/matched order: ${matchedOrder.orderNumber}, status: ${matchedOrder.status}, total: ₹${matchedOrder.total}, placedAt: ${matchedOrder.createdAt.toISOString()}`
        : viewerEmail
          ? "Logged-in user has no matching orders."
          : "User is not logged in.",
      pinInfo?.found
        ? `Pincode ${pinMatch[1]}: Deliverable to ${pinInfo.area}, ${pinInfo.city}, ${pinInfo.state} in 3-5 business days with COD.`
        : pinMatch
          ? `Pincode ${pinMatch[1]} could not be verified via post lookup.`
          : "",
      topProducts.length
        ? `Matching catalog items: ${topProducts.map((p) => `${p.name} (₹${p.price}, ${p.rating}★, ${p.specsSummary})`).join(" | ")}`
        : "",
    ]
      .filter(Boolean)
      .join("\n");

    const llmReply = await tryExternalLLM({ message, history, contextText: contextSummary });
    if (llmReply) {
      return res.json({
        reply: llmReply,
        products: topProducts,
        actions: matchedOrder ? [{ label: "View My Orders", to: "/my-orders" }] : [],
      });
    }

    // Built-in Intelligent ElectroMart Support Solver
    let reply = "";
    const actions = [];
    let replyProducts = [];

    if (/^(hi|hello|hey|namaste|hii+|good morning|good evening)\b/i.test(message)) {
      reply =
        "Hi! Welcome to ElectroMart AI Support. Ask me anything — order tracking, cancellations or returns, pincode delivery checks, payment help, warranty, or finding the best product for your budget!";
      actions.push({ label: "Explore Deals", to: "/deals" }, { label: "Compare Phones", to: "/compare" });
    } else if (pinMatch) {
      if (pinInfo?.found) {
        reply = `Good news! We deliver to **${pinInfo.area}, ${pinInfo.city}, ${pinInfo.state} (${pinMatch[1]})**. Standard delivery takes **3–5 business days**, and **Cash on Delivery (COD)** is available.`;
      } else {
        reply = `I couldn't verify pincode **${pinMatch[1]}** right now, or it may be non-serviceable. Standard 3–5 day delivery applies on valid 6-digit Indian pincodes.`;
      }
      actions.push({ label: "Browse Products", to: "/" });
    } else if (/\b(cancel|cancle|cancell|cancellation)\b/i.test(message)) {
      if (matchedOrder) {
        const hoursElapsed = (Date.now() - matchedOrder.createdAt.getTime()) / (60 * 60 * 1000);
        if (matchedOrder.status === "cancelled") {
          reply = `Order **${matchedOrder.orderNumber}** is already **Cancelled**. Prepaid refunds are initiated within 5–7 working days.`;
        } else if (matchedOrder.status === "cancel_requested") {
          reply = `Order **${matchedOrder.orderNumber}** already has an active cancellation request (Reason: "${matchedOrder.cancelReason || "Submitted"}"). If not processed within 12 hours, it will auto-cancel and send an SMS.`;
        } else if (hoursElapsed < 12) {
          const leftHrs = Math.max(1, Math.ceil(12 - hoursElapsed));
          reply = `You can cancel **Order ${matchedOrder.orderNumber}** right now! Go to **My Orders**, click **Cancel Order**, pick a reason, and submit. You have ~${leftHrs}h left in the 12-hour window.`;
        } else {
          reply = `Order **${matchedOrder.orderNumber}** is past the 12-hour cancellation window, so the **Return Request** button is now available instead in **My Orders**.`;
        }
      } else {
        reply =
          "You can cancel any order within **12 hours** of placing it from **My Orders**: expand the order → click **Cancel Order** → select a reason and submit. If not processed within 12 hours, it auto-cancels with an SMS notification. After 12 hours, the **Return Request** button appears automatically.";
      }
      actions.push({ label: "Open My Orders", to: "/my-orders" });
    } else if (/\b(return|refund|replace|replacement|damaged|defective|broken)\b/i.test(message)) {
      reply =
        "Here's how returns & replacements work on ElectroMart:\n1. **Within 12 hours** of ordering: use **Cancel Order** (with reason) in My Orders.\n2. **After 12 hours**: the **Return Request** button appears in **My Orders** (7-day replacement policy applies for damaged/defective/incorrect items).\n3. **Refunds**: processed within **5–7 working days** after pickup & inspection.";
      actions.push({ label: "Open My Orders", to: "/my-orders" }, { label: "Returns Policy", to: "/returns" });
    } else if (/\b(order|track|where|status|delivery|ship|packed|delivered)\b/i.test(message) && !category) {
      if (!viewerEmail) {
        reply =
          "Please log in first to check live status for your orders. Once logged in, you can also track any Order ID (like `EM466603`) directly on the Track Order page.";
        actions.push({ label: "Login", to: "/login" }, { label: "Track Order", to: "/track-order" });
      } else if (matchedOrder) {
        reply = `Your order **${matchedOrder.orderNumber}** (Total: ₹${matchedOrder.total.toLocaleString("en-IN")}) is currently **${matchedOrder.status.replace(/_/g, " ").toUpperCase()}**.`;
        actions.push({ label: "View Order Details", to: "/my-orders" }, { label: "Track Order", to: `/track-order?id=${matchedOrder.orderNumber}` });
      } else {
        reply =
          "I couldn't find any orders on your account yet. Once you place an order, you can track every step (Placed → Packed → Shipped → Out for Delivery → Delivered) in **My Orders**.";
        actions.push({ label: "Shop Now", to: "/" });
      }
    } else if (/\b(pay|payment|upi|utr|card|cod|cash on delivery|emi|cashback|offer)\b/i.test(message) && !category) {
      reply =
        "ElectroMart payment & offers guide:\n• **Cash on Delivery (COD)**: Available on eligible orders.\n• **UPI**: Scan the QR code & submit your 12-digit UTR for verification.\n• **Credit Card / EMI**: 5% instant cashback (up to ₹1,500) + 6-month No-Cost EMI on orders ₹3,000+.\n• **Shipping**: Free delivery on ₹999+ (₹49 below ₹999).";
      actions.push({ label: "View Deals", to: "/deals" });
    } else if (/\b(warranty|guarantee|original|genuine|fake)\b/i.test(message) && !category) {
      reply =
        "Every product sold on ElectroMart is **100% genuine** and backed by a **1-year official brand warranty** plus our **7-day replacement policy** if anything arrives damaged or defective.";
      actions.push({ label: "Returns & Warranty", to: "/returns" });
    } else if (/\b(review|rating|edit review|delete review)\b/i.test(message)) {
      reply =
        "Only verified buyers who purchased a product can submit a review on that product's page. Once posted, **only you** can **Edit** or **Delete** your own review anytime directly under Ratings & Reviews.";
    } else if (/\b(login|otp|password|account|email|address)\b/i.test(message)) {
      reply =
        "For login/account issues:\n• Make sure your email is valid — if Email SMTP isn't configured in development, check the backend terminal for `[DEV OTP]`.\n• You can update your name, verified email, saved delivery addresses, or language (`English`, `हिन्दी`, `मराठी`) inside **My Account**.";
      actions.push({ label: "Open Account", to: "/account" });
    } else if (/\b(compare|comparison|vs|better)\b/i.test(message)) {
      replyProducts = topProducts;
      reply = topProducts.length
        ? "Here are top matching options from our catalog. You can also use our **Compare** tool to pick your budget & priority and get the best Top 3 side-by-side comparison!"
        : "Use our **Compare** tool to select your budget and priority (Daily use, Gaming, Camera, or Battery) to compare the best Top 3 phones side-by-side!";
      actions.push({ label: "Open Compare Tool", to: "/compare" });
    } else if (topProducts.length > 0) {
      replyProducts = topProducts;
      const budgetNote = budget?.max ? ` under ₹${budget.max.toLocaleString("en-IN")}` : "";
      const catNote = category ? ` in ${category}` : "";
      reply = `Here are top-rated picks${catNote}${budgetNote} from our live ElectroMart catalog:`;
      if (category === "mobile") actions.push({ label: "Compare Phones", to: "/compare" });
      if (category) actions.push({ label: `Browse all ${category}`, to: `/category/${category}` });
    } else if (/\b(thank|thanks|thx|ok|okay|bye|nice|great)\b/i.test(message)) {
      reply = "You're welcome! Happy to help anytime. Enjoy shopping on ElectroMart!";
    } else {
      reply =
        "I didn't quite catch a specific product or order in that question, but I can help right away with:\n• **Product suggestions** (e.g. *\"Best phone under 25000\"*, *\"MacBook specs\"*)\n• **Order status, cancel & returns** (e.g. *\"How to cancel my order?\"*)\n• **Delivery pincode check** (e.g. *\"Delivery in 421004\"*)\n• **Payment, UPI, EMI & Warranty**";
      actions.push({ label: "Browse Store", to: "/" }, { label: "Contact Form", to: "/contact" });
    }

    res.json({ reply, products: replyProducts, actions });
  })
);

const escapeHtml = (str = "") =>
  String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

// POST /api/support/contact → save customer message + send directly to ElectroMart email
router.post(
  "/contact",
  asyncHandler(async (req, res) => {
    const companyEmail = String(
      process.env.COMPANY_CONTACT_EMAIL || process.env.ADMIN_EMAIL || "electromart607@gmail.com"
    ).trim().toLowerCase();

    const viewer = getOptionalUser(req);
    const name = String(req.body?.name || "").trim();
    const rawSender = String(viewer?.email || req.body?.senderEmail || req.body?.email || companyEmail)
      .trim()
      .toLowerCase();
    const customerEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawSender) ? rawSender : companyEmail;
    const subject = String(req.body?.subject || "").trim();
    const message = String(req.body?.message || "").trim();

    if (name.length < 2) {
      return res.status(400).json({ message: "Please enter your full name" });
    }
    if (subject.length < 2) {
      return res.status(400).json({ message: "Please enter a subject" });
    }
    if (message.length < 5) {
      return res.status(400).json({ message: "Please enter a detailed message (min 5 characters)" });
    }

    const saved = await ContactMessage.create({ name, email: customerEmail, subject, message });
    console.log(`[CONTACT MESSAGE] From ${name} <${customerEmail}> | ${subject}: ${message}`);

    const safeName = escapeHtml(name);
    const safeSender = escapeHtml(customerEmail);
    const safeSubject = escapeHtml(subject);
    const safeMessage = escapeHtml(message).replace(/\r?\n/g, "<br />");
    const hasCustomerReply = customerEmail !== companyEmail;

    const companyResult = await sendEmail({
      to: companyEmail,
      ...(hasCustomerReply ? { replyTo: { email: customerEmail, name } } : {}),
      subject: `[ElectroMart Contact] ${subject}`,
      text: `New customer inquiry on ElectroMart\n\nFrom: ${name} (${customerEmail})\nSubject: ${subject}\n\nMessage:\n${message}`,
      html: `<div style="font-family:Arial,sans-serif;max-width:560px;padding:24px;border:1px solid #e2e8f0;border-radius:14px;background:#ffffff;">
        <h2 style="margin:0 0 12px;color:#041E42;">New Inquiry — Electro<span style="color:#FF9F0A;">Mart</span> Contact</h2>
        <p style="margin:4px 0;color:#334155;font-size:14px;"><strong>From:</strong> ${safeName} (${safeSender})</p>
        <p style="margin:4px 0 14px;color:#334155;font-size:14px;"><strong>Subject:</strong> ${safeSubject}</p>
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px 16px;color:#0f172a;font-size:14px;line-height:1.6;">
          ${safeMessage}
        </div>
        ${hasCustomerReply ? `<p style="margin:14px 0 0;color:#64748b;font-size:12px;">Reply directly to this email to respond to ${safeName}.</p>` : ""}
      </div>`,
    });

    if (hasCustomerReply) {
      sendEmail({
        to: customerEmail,
        subject: `We received your message: ${subject}`,
        text: `Hi ${name},\n\nThank you for contacting ElectroMart. Our support team received your message and will reply soon.\n\nSubject: ${subject}\nMessage: ${message}`,
      }).catch(() => {});
    }

    res.status(201).json({
      id: saved.id,
      emailDelivered: Boolean(companyResult?.delivered),
      message: "Your message has been sent to ElectroMart successfully!",
    });
  })
);

export default router;
