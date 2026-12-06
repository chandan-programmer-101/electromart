import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import {
  Star,
  ShoppingCart,
  Zap,
  ArrowRight,
  Heart,
  Share2,
  Check,
  Tag,
  MapPin,
  ShieldCheck,
  RotateCcw,
  Banknote,
  Award,
  ChevronDown,
  ChevronUp,
  Cpu,
  Monitor,
  BatteryCharging,
  Sparkles,
  Loader2,
  MemoryStick,
  Camera,
  Aperture,
  Smartphone,
  HardDrive,
  Wifi,
  Volume2,
  Pencil,
  Trash2,
} from "lucide-react";
import api from "../api/axios";
import { useShop } from "../context/ShopContext";
import { useLanguage } from "../context/LanguageContext";
import { fetchByCategory, fetchProductById, formatPrice } from "../data/products";
import { goToCheckout, isLoggedIn } from "../utils/auth";
import { lookupPincode } from "../utils/pincode";
import ProductCard from "../components/ProductCard";
import LoadingSpinner from "../components/LoadingSpinner";

const reviewNames = [
  "Rahul S.",
  "Priya M.",
  "Amit K.",
  "Neha R.",
  "Vikas T.",
  "Sneha P.",
  "Arjun D.",
  "Kavya N.",
];

const reviewBodies = {
  5: [
    "Great product with smooth everyday performance.",
    "Value for money and delivered right on time.",
    "Clean packaging and 100% genuine product.",
  ],
  4: [
    "Good overall experience; battery life could be slightly better.",
    "Sleek design and solid build quality.",
    "Strong value-for-money choice in this segment.",
  ],
  3: [
    "Decent product that meets basic expectations.",
    "Works well for routine use, though a few details could improve.",
  ],
};

const COLOR_HEX_MAP = {
  "dark blue": "#1E3A8A",
  "midnight black": "#0F172A",
  "emerald green": "#065F46",
  "silver mist": "#CBD5E1",
  "awesome lavender": "#C4B5FD",
  "awesome white": "#F8FAFC",
  "awesome black": "#111827",
  blue: "#2563EB",
  black: "#0F172A",
  white: "#F8FAFC",
  silver: "#CBD5E1",
  grey: "#64748B",
  gray: "#64748B",
  green: "#059669",
  red: "#DC2626",
  gold: "#D97706",
  pink: "#EC4899",
  purple: "#7C3AED",
  orange: "#EA580C",
  titanium: "#94A3B8",
  starlight: "#F1F5F9",
  midnight: "#0F172A",
  lavender: "#C4B5FD",
  mint: "#6EE7B7",
  yellow: "#EAB308",
  bronze: "#92400E",
};

const COLOR_PATTERN = new RegExp(
  `\\b(${Object.keys(COLOR_HEX_MAP)
    .sort((a, b) => b.length - a.length)
    .join("|")})\\b`,
  "i"
);

const extractColorInfo = (item) => {
  const raw = item?.color || item?.specs?.Color || item?.specs?.Colour || "";
  if (raw && String(raw).trim()) {
    const label = String(raw).trim();
    return { label, hex: COLOR_HEX_MAP[label.toLowerCase()] || "#64748B" };
  }
  const match = String(item?.name || "").match(COLOR_PATTERN);
  if (match) {
    const label = match[1].replace(/\b\w/g, (c) => c.toUpperCase());
    return { label, hex: COLOR_HEX_MAP[match[1].toLowerCase()] || "#64748B" };
  }
  return null;
};

const stripColorToken = (name = "") =>
  name
    .replace(new RegExp(COLOR_PATTERN.source, "gi"), "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

const stripStorageToken = (name = "") =>
  name
    .replace(/\b\d+\s?(?:GB|TB)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

const extractStorageToken = (name = "") => {
  const m = name.match(/\b(\d+\s?(?:GB|TB))\b/i);
  return m ? m[1].toUpperCase().replace(/\s+/g, "") : "";
};

const buildReviews = (product) => {
  const seed = String(product.id)
    .split("")
    .reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  const base = Math.round(product.rating);

  return Array.from({ length: 4 }, (_, i) => {
    const rating = Math.min(5, Math.max(3, base - ((seed + i) % 3 === 0 ? 1 : 0)));
    const bodies = reviewBodies[rating];
    return {
      id: i,
      name: reviewNames[(seed + i * 3) % reviewNames.length],
      rating,
      body: bodies[(seed + i) % bodies.length],
      daysAgo: ((seed + i * 7) % 60) + 1,
    };
  });
};

const buildRatingDistribution = (rating) => {
  const r = Math.min(5, Math.max(3, Number(rating) || 4.3));
  const five = Math.round(38 + (r - 3.5) * 24);
  const four = Math.round(28 - (r - 4) * 4);
  const three = Math.max(6, Math.round(18 - (r - 3.5) * 6));
  const two = Math.max(3, Math.round(10 - (r - 3.5) * 4));
  const one = Math.max(2, 100 - (five + four + three + two));
  return [
    { stars: 5, pct: Math.min(82, Math.max(20, five)), color: "bg-emerald-600" },
    { stars: 4, pct: Math.max(10, four), color: "bg-emerald-500" },
    { stars: 3, pct: three, color: "bg-amber-400" },
    { stars: 2, pct: two, color: "bg-orange-400" },
    { stars: 1, pct: one, color: "bg-red-500" },
  ];
};

const getProcessorSubtitle = (processor = "") => {
  if (/A18|A17/i.test(processor)) return "Pro-Level Silicon & Console-Class Efficiency";
  if (/A16|A15|A14|A13/i.test(processor)) return "Fast Bionic Speed & Long-Term Optimization";
  if (/8 Elite|8 Gen|8s Gen|Dimensity 9\d{3}|8400|8350/i.test(processor)) {
    return "Flagship-Grade Gaming, Speed & AI Performance";
  }
  if (/Snapdragon 7|Dimensity 7[2-9]|Dimensity 8|Exynos 2|Exynos 14|Exynos 15|Tensor/i.test(processor)) {
    return "Fast 5G Multitasking & Smooth Frame Rates";
  }
  if (/Snapdragon 6|Snapdragon 4|Dimensity 6|Dimensity 70|Exynos 13|Exynos 12/i.test(processor)) {
    return "Non-Stop & Lag-Free Daily Multitasking";
  }
  return "Smooth Everyday Apps, Video & Browsing";
};

const getRearCameraSubtitle = (rear = "") => {
  if (/200MP/i.test(rear)) return "Ultra-High 200MP Clarity, Zoom & Nightography";
  if (/Periscope|Telephoto/i.test(rear)) return "Optical Zoom, Sharp Portraits & Pro Detail";
  if (/OIS/i.test(rear)) return "No-Shake OIS Videos & Crisp Low-Light Photos";
  if (/108MP|64MP|50MP|48MP/i.test(rear)) return "Sharp Daylight Photos & Detailed Portraits";
  return "Clear Everyday Shots & Full HD Video";
};

const getFrontCameraSubtitle = (front = "") => {
  if (/50MP|32MP/i.test(front)) return "Ultra-Sharp High-Res Selfies & Clear Video Calls";
  if (/TrueDepth/i.test(front)) return "Crisp TrueDepth Selfies & HDR Clarity";
  if (/24MP|20MP|16MP|13MP|12MP/i.test(front)) return "Crisp & Vibrant HDR Selfies";
  return "Natural Selfies & Smooth Video Calls";
};

const getDisplaySubtitle = (display = "") => {
  if (/LTPO/i.test(display)) return "Adaptive 120Hz Pro Visuals & Deep Contrast";
  if (/144Hz/i.test(display)) return "Ultra-Fluid 144Hz Display & Rich Colors";
  if (/AMOLED|OLED|pOLED|XDR/i.test(display) && /120Hz/i.test(display)) {
    return "Immersive 120Hz Vivid AMOLED Viewing";
  }
  if (/AMOLED|OLED|pOLED|XDR/i.test(display)) return "Immersive & Bright AMOLED Viewing";
  if (/120Hz/i.test(display)) return "Smooth 120Hz Scrolling & Wide Screen";
  if (/90Hz/i.test(display)) return "Fluid 90Hz Display for Everyday Viewing";
  return "Bright Large-Screen Entertainment";
};

const getBatterySubtitle = (battery = "", extra = "") => {
  const mahMatch = battery.match(/(\d{4})\s*mAh/i);
  const wattMatch = `${battery} ${extra}`.match(/(\d{2,3})\s*W/i);
  const mah = mahMatch ? Number(mahMatch[1]) : 0;
  const watt = wattMatch ? Number(wattMatch[1]) : 0;

  if (watt >= 65 && mah >= 5000) return `${watt}W Turbo Charging & Multi-Day Power`;
  if (mah >= 6000) return `Massive All-Day Backup${watt ? ` with ${watt}W Charge` : ""}`;
  if (mah >= 5500) return `Extended Battery Life${watt ? ` & ${watt}W Fast Charge` : ""}`;
  if (mah >= 5000) {
    return `${watt ? `${watt}W Fast Charge · ` : ""}Up to 2 Days of Streaming & Daily Use`;
  }
  if (watt) return `${watt}W Fast Charging & All-Day Optimization`;
  return "Optimized Full-Day Power Efficiency";
};

const pickSpecIcon = (label = "") => {
  if (/ram|memory/i.test(label)) return MemoryStick;
  if (/storage|ssd|hdd|rom/i.test(label)) return HardDrive;
  if (/processor|cpu|chip/i.test(label)) return Cpu;
  if (/display|screen|resolution|panel/i.test(label)) return Monitor;
  if (/battery|playtime|backup/i.test(label)) return BatteryCharging;
  if (/camera/i.test(label)) return Camera;
  if (/connect|wifi|bluetooth|network/i.test(label)) return Wifi;
  if (/audio|sound|driver|speaker/i.test(label)) return Volume2;
  return Sparkles;
};

const buildProductHighlights = (product) => {
  const s = product?.specs || {};
  const isDetailedMobile = Boolean(s["RAM & Storage"] || s.Processor || s["Rear Camera"] || s.Battery);

  if (product?.category === "mobile" && isDetailedMobile) {
    const rows = [];
    if (s["RAM & Storage"]) {
      const osText = s.OS || "Android";
      const netText = /\b5G\b/i.test(product.name) ? "5G Connectivity" : null;
      const subtitle = [osText, netText, s.Highlights].filter(Boolean).join(" · ");
      rows.push({ Icon: MemoryStick, top: s["RAM & Storage"], bottom: subtitle || osText });
    }
    if (s.Processor) {
      rows.push({ Icon: Cpu, top: s.Processor, bottom: getProcessorSubtitle(s.Processor) });
    }
    if (s["Rear Camera"]) {
      rows.push({ Icon: Camera, top: s["Rear Camera"], bottom: getRearCameraSubtitle(s["Rear Camera"]) });
    }
    if (s["Front Camera"]) {
      rows.push({ Icon: Aperture, top: s["Front Camera"], bottom: getFrontCameraSubtitle(s["Front Camera"]) });
    }
    if (s.Display) {
      rows.push({ Icon: Smartphone, top: s.Display, bottom: getDisplaySubtitle(s.Display) });
    }
    if (s.Battery) {
      rows.push({
        Icon: BatteryCharging,
        top: s.Battery,
        bottom: getBatterySubtitle(s.Battery, s.Highlights),
      });
    }
    return rows;
  }

  return Object.entries(s).map(([label, value]) => ({
    Icon: pickSpecIcon(label),
    top: label,
    bottom: String(value),
  }));
};

const ProductDetail = () => {
  const { t } = useLanguage();
  const { id } = useParams();
  const navigate = useNavigate();
  const { cart, addToCart, buyNow, toggleWishlist, isInWishlist } = useShop();

  const [state, setState] = useState({ id: null, product: null, related: [] });
  const [copied, setCopied] = useState(false);
  const [showPriceBreakup, setShowPriceBreakup] = useState(false);
  const [showAllOffers, setShowAllOffers] = useState(false);
  const [activeTab, setActiveTab] = useState("specs"); // description | specs | policy
  const [highlightsOpen, setHighlightsOpen] = useState(true);

  // Delivery pincode checker
  const [pincode, setPincode] = useState("");
  const [pincodeCheck, setPincodeCheck] = useState({ loading: false, ok: null, text: "" });

  // Verified-buyer product reviews
  const [reviewState, setReviewState] = useState({
    productId: null,
    reviews: [],
    canReview: false,
    hasPurchased: false,
    hasReviewed: false,
  });
  const [newRating, setNewRating] = useState(5);
  const [newComment, setNewComment] = useState("");
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewFeedback, setReviewFeedback] = useState({ text: "", ok: true });
  const [editingReviewId, setEditingReviewId] = useState(null);
  const [editRating, setEditRating] = useState(5);
  const [editComment, setEditComment] = useState("");

  const refreshReviews = useCallback(async (targetId = id) => {
    try {
      const { data } = await api.get(`/api/products/${targetId}/reviews`);
      setReviewState({
        productId: targetId,
        reviews: data.reviews || [],
        canReview: Boolean(data.canReview),
        hasPurchased: Boolean(data.hasPurchased),
        hasReviewed: Boolean(data.hasReviewed),
      });
    } catch {
      setReviewState((prev) => ({ ...prev, productId: targetId }));
    }
  }, [id]);

  const loading = state.id !== id;
  const product = state.id === id ? state.product : null;
  const categoryItems = useMemo(
    () => (state.id === id ? state.related : []),
    [state.id, state.related, id]
  );

  useEffect(() => {
    let active = true;

    fetchProductById(id)
      .then(async (p) => {
        if (!active) return;
        const related = await fetchByCategory(p.category).catch(() => []);
        if (active) setState({ id, product: p, related });
      })
      .catch(() => {
        if (active) setState({ id, product: null, related: [] });
      });

    api
      .get(`/api/products/${id}/reviews`)
      .then(({ data }) => {
        if (active) {
          setReviewState({
            productId: id,
            reviews: data.reviews || [],
            canReview: Boolean(data.canReview),
            hasPurchased: Boolean(data.hasPurchased),
            hasReviewed: Boolean(data.hasReviewed),
          });
          setEditingReviewId(null);
          setReviewFeedback({ text: "", ok: true });
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [id]);

  // Sibling storage variants + real color variants (only when product/siblings have a color) + similar products
  const { siblingVariants, colorVariants, activeColor, similarProducts } = useMemo(() => {
    if (!product) {
      return { siblingVariants: [], colorVariants: [], activeColor: null, similarProducts: [] };
    }
    const baseName = stripStorageToken(product.name);
    const siblings = categoryItems
      .filter((item) => stripStorageToken(item.name) === baseName && extractStorageToken(item.name))
      .sort((a, b) => a.price - b.price);

    const uniqueSiblings = [];
    const seenStorage = new Set();
    for (const s of siblings) {
      const token = extractStorageToken(s.name);
      if (!seenStorage.has(token)) {
        seenStorage.add(token);
        uniqueSiblings.push({ ...s, storageLabel: token });
      }
    }

    const ownColor = extractColorInfo(product);
    const baseModelNoColor = stripColorToken(product.name);
    const colorMatches = [];
    const seenColors = new Set();
    const candidates = [product, ...categoryItems];
    for (const item of candidates) {
      if (stripColorToken(item.name) !== baseModelNoColor) continue;
      const cInfo = extractColorInfo(item);
      if (!cInfo) continue;
      const key = cInfo.label.toLowerCase();
      if (seenColors.has(key)) continue;
      seenColors.add(key);
      colorMatches.push({ ...item, colorInfo: cInfo });
    }

    const similar = [];
    const seenNames = new Set([product.name]);
    for (const item of categoryItems) {
      if (item.id === product.id || seenNames.has(item.name)) continue;
      seenNames.add(item.name);
      similar.push(item);
      if (similar.length >= 6) break;
    }

    return {
      siblingVariants: uniqueSiblings,
      colorVariants: colorMatches,
      activeColor: ownColor,
      similarProducts: similar,
    };
  }, [product, categoryItems]);

  if (loading) {
    return <LoadingSpinner label={t("loadingProduct")} className="py-28" />;
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-[1400px] px-4 py-24 text-center sm:px-6">
        <h1 className="text-2xl font-black text-slate-900">{t("productNotFound")}</h1>
        <Link to="/" className="mt-4 inline-block font-bold text-[#041E42] hover:text-[#D97706]">
          {t("goHome")}
        </Link>
      </div>
    );
  }

  const inCart = cart.some((item) => item.id === product.id || item.name === product.name);
  const wishlisted = isInWishlist(product.id || product.name);
  const reviews = buildReviews(product);
  const ratingBars = buildRatingDistribution(product.rating);
  const brand = product.name.split(" ")[0];
  const deliveryCharge = product.price >= 999 ? 0 : 49;
  const bankCashback = Math.min(1500, Math.round(product.price * 0.05));
  const lowestEffective = Math.max(0, product.price - bankCashback);
  const emiPerMonth = product.price >= 3000 ? Math.round(product.price / 6) : null;

  const handleBuyNow = () => {
    buyNow(product);
    goToCheckout(navigate);
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleCheckPincode = async (e) => {
    e.preventDefault();
    const clean = pincode.trim();
    if (!/^\d{6}$/.test(clean)) {
      setPincodeCheck({ loading: false, ok: false, text: "Please enter a valid 6-digit pincode." });
      return;
    }
    setPincodeCheck({ loading: true, ok: null, text: "" });
    try {
      const result = await lookupPincode(clean);
      if (result.found) {
        const locationText = [result.area, result.city, result.state].filter(Boolean).join(", ");
        setPincodeCheck({
          loading: false,
          ok: true,
          text: `Delivery in 3–5 business days to ${locationText} · COD available`,
        });
      } else {
        setPincodeCheck({
          loading: false,
          ok: false,
          text: "Pincode not found. Please check your 6-digit pincode.",
        });
      }
    } catch {
      setPincodeCheck({
        loading: false,
        ok: false,
        text: "Could not verify pincode right now. Standard 3–5 day delivery applies.",
      });
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    const comment = newComment.trim();
    if (comment.length < 3) {
      setReviewFeedback({ text: "Please write at least 3 characters for your review.", ok: false });
      return;
    }
    setReviewBusy(true);
    setReviewFeedback({ text: "", ok: true });
    try {
      await api.post(`/api/products/${id}/reviews`, { rating: newRating, comment });
      setNewComment("");
      setNewRating(5);
      setReviewFeedback({ text: "Review submitted! You can edit or delete it anytime.", ok: true });
      await refreshReviews(id);
    } catch (err) {
      setReviewFeedback({
        text: err.response?.data?.message || "Could not submit review.",
        ok: false,
      });
    } finally {
      setReviewBusy(false);
    }
  };

  const handleSaveReviewEdit = async (reviewId) => {
    const comment = editComment.trim();
    if (comment.length < 3) {
      setReviewFeedback({ text: "Review comment must be at least 3 characters.", ok: false });
      return;
    }
    setReviewBusy(true);
    setReviewFeedback({ text: "", ok: true });
    try {
      await api.patch(`/api/products/${id}/reviews/${reviewId}`, {
        rating: editRating,
        comment,
      });
      setEditingReviewId(null);
      setReviewFeedback({ text: "Your review has been updated.", ok: true });
      await refreshReviews(id);
    } catch (err) {
      setReviewFeedback({
        text: err.response?.data?.message || "Could not update review.",
        ok: false,
      });
    } finally {
      setReviewBusy(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    if (!window.confirm("Delete your review?")) return;
    setReviewBusy(true);
    setReviewFeedback({ text: "", ok: true });
    try {
      await api.delete(`/api/products/${id}/reviews/${reviewId}`);
      if (editingReviewId === reviewId) setEditingReviewId(null);
      setReviewFeedback({ text: "Your review has been deleted.", ok: true });
      await refreshReviews(id);
    } catch (err) {
      setReviewFeedback({
        text: err.response?.data?.message || "Could not delete review.",
        ok: false,
      });
    } finally {
      setReviewBusy(false);
    }
  };

  const descKey = `desc_${product.category}`;
  const description = t(descKey) !== descKey ? t(descKey) : t("desc_default");
  const catKey = `cat_${product.category}`;
  const catLabel =
    t(catKey) !== catKey
      ? t(catKey)
      : product.category.charAt(0).toUpperCase() + product.category.slice(1);

  const productHighlights = buildProductHighlights(product);

  const highlightIcons = [Cpu, Monitor, Sparkles, BatteryCharging];
  const highlightEntries = (
    product.specs && Object.keys(product.specs).length
      ? Object.entries(product.specs).slice(0, 4)
      : [
          [t("brandLabel"), brand],
          [t("categoryLabel"), catLabel],
          [t("warrantyLabel"), t("warrantyValue")],
          [t("returnLabel"), t("returnValue")],
        ]
  ).map(([label, value], i) => ({ label, value, Icon: highlightIcons[i % highlightIcons.length] }));

  const renderActionButtons = (isMobile = false) => {
    const sizeCls = isMobile ? "flex-1 gap-1.5 px-4 py-3 text-sm active:scale-[0.98]" : "gap-2 px-6 py-3.5 text-sm";
    const iconSize = isMobile ? 16 : 18;

    return (
      <>
        {inCart ? (
          <Link
            to="/cart"
            className={`flex cursor-pointer items-center justify-center rounded-xl border-2 border-emerald-600 bg-emerald-50 font-bold text-emerald-700 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-emerald-600 hover:text-white hover:shadow-md hover:shadow-emerald-600/25 active:translate-y-0 ${sizeCls}`}
          >
            <ShoppingCart size={iconSize} />
            {t("goToCart")}
            <ArrowRight size={isMobile ? 15 : 16} />
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => addToCart(product)}
            className={`flex cursor-pointer items-center justify-center rounded-xl border-2 border-[#041E42] bg-slate-50 font-bold text-[#041E42] shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#041E42] hover:text-white hover:shadow-md hover:shadow-[#041E42]/25 active:translate-y-0 ${sizeCls}`}
          >
            <ShoppingCart size={iconSize} />
            {t("addToCart")}
          </button>
        )}

        <button
          type="button"
          onClick={handleBuyNow}
          className={`flex cursor-pointer items-center justify-center rounded-xl bg-gradient-to-r from-[#FF9F0A] to-[#EA580C] font-bold text-white shadow-md shadow-amber-500/25 transition-all duration-200 hover:-translate-y-0.5 hover:from-[#F59E0B] hover:to-[#C2410C] hover:shadow-lg hover:shadow-amber-500/35 active:translate-y-0 ${sizeCls}`}
        >
          <Zap size={iconSize} />
          {t("buyNow")}
        </button>
      </>
    );
  };

  const renderKeyHighlights = (wrapperClass = "") => (
    <div className={`rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm ${wrapperClass}`}>
      <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
        {t("keyHighlights")}
      </p>
      <div className="grid grid-cols-2 gap-2">
        {highlightEntries.map(({ label, value, Icon }) => (
          <div
            key={label}
            className="flex items-start gap-2 rounded-xl border border-slate-100 bg-slate-50/80 p-2.5"
          >
            <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-[#D97706]">
              <Icon size={14} />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                {label}
              </p>
              <p className="break-words text-[11px] font-bold leading-snug text-slate-800 sm:text-xs">
                {value}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1400px] px-3 py-5 pb-24 sm:px-6 sm:py-8 sm:pb-12">
      {/* Breadcrumb */}
      <nav className="mb-4 break-words text-xs text-slate-500 sm:mb-6 sm:text-sm">
        <Link to="/" className="hover:text-[#D97706]">{t("navHome")}</Link>
        {" / "}
        <Link to={`/category/${product.category}`} className="hover:text-[#D97706]">
          {catLabel}
        </Link>
        {" / "}
        <span className="font-medium text-slate-800">{product.name}</span>
      </nav>

      <div className="grid items-start gap-6 md:gap-8 lg:grid-cols-12">
        {/* LEFT COLUMN: Image + Quick Highlights (sticky on lg) */}
        <div className="space-y-3 lg:sticky lg:top-24 lg:col-span-5">
          <div className="relative flex aspect-square max-h-[340px] items-center justify-center rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:max-h-[440px] sm:rounded-3xl sm:p-8">
            {product.badge && (
              <span className="absolute left-3.5 top-3.5 z-10 rounded-full bg-[#041E42] px-3 py-1 text-xs font-bold text-[#FF9F0A] shadow-sm">
                {product.badge}
              </span>
            )}

            {/* Floating Wishlist & Share buttons */}
            <div className="absolute right-3.5 top-3.5 z-10 flex items-center gap-2">
              <button
                type="button"
                onClick={() => toggleWishlist(product)}
                aria-label="Toggle wishlist"
                className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border shadow-sm transition ${
                  wishlisted
                    ? "border-red-200 bg-red-50 text-red-500"
                    : "border-slate-200 bg-white text-slate-500 hover:border-red-200 hover:text-red-500"
                }`}
              >
                <Heart size={17} fill={wishlisted ? "currentColor" : "none"} />
              </button>
              <button
                type="button"
                onClick={handleShare}
                aria-label="Share product"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:border-[#FF9F0A] hover:text-[#D97706]"
              >
                {copied ? <Check size={16} className="text-emerald-600" /> : <Share2 size={16} />}
              </button>
            </div>

            {copied && (
              <span className="absolute right-3.5 top-14 z-10 rounded-lg bg-[#041E42] px-2.5 py-1 text-[11px] font-bold text-[#FF9F0A] shadow">
                {t("linkCopied")}
              </span>
            )}

            <img
              src={product.image}
              alt={product.name}
              className="h-full w-full object-contain mix-blend-multiply"
              onError={(e) => {
                e.target.style.display = "none";
              }}
            />

            {activeColor && (
              <span className="absolute bottom-3 left-3.5 inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50/90 px-2.5 py-1 text-[11px] font-semibold text-slate-700 backdrop-blur-sm">
                <span
                  className="h-2.5 w-2.5 rounded-full border border-black/15"
                  style={{ backgroundColor: activeColor.hex }}
                />
                {activeColor.label}
              </span>
            )}
          </div>

          {/* 2x2 Key Highlights Tiles (Desktop sticky left column) */}
          {renderKeyHighlights("hidden lg:block")}
        </div>

        {/* RIGHT COLUMN: Details, Variants, CTAs, Offers, Delivery, Tabs */}
        <div className="space-y-5 lg:col-span-7">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:rounded-3xl sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Link
                to={`/search?q=${encodeURIComponent(brand)}`}
                className="text-xs font-bold uppercase tracking-wider text-[#D97706] hover:underline sm:text-sm"
              >
                {brand} · {t("visitStore")} →
              </Link>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                100% Genuine
              </span>
            </div>

            <h1 className="mt-1.5 break-words text-xl font-black text-slate-900 sm:text-3xl">
              {product.name}
            </h1>

            <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
              <span className="flex items-center gap-1 rounded-md bg-emerald-600 px-2 py-0.5 text-xs font-bold text-white sm:text-sm">
                {product.rating} <Star size={12} fill="currentColor" />
              </span>
              <span className="text-xs font-medium text-slate-500 sm:text-sm">
                {product.reviews.toLocaleString("en-IN")} {t("ratingsReviews")}
              </span>
            </div>

            {/* Price & Price Details Breakdown */}
            <div className="mt-5 border-t border-slate-100 pt-4">
              <div className="flex flex-wrap items-baseline gap-2.5">
                <span className="text-2xl font-black text-slate-900 sm:text-3xl">
                  {formatPrice(product.price)}
                </span>
                {product.oldPrice > product.price && (
                  <>
                    <span className="text-base text-slate-400 line-through sm:text-lg">
                      {formatPrice(product.oldPrice)}
                    </span>
                    <span className="text-base font-bold text-emerald-600 sm:text-lg">
                      {product.discount}% {t("offWord")}
                    </span>
                  </>
                )}
              </div>

              <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                <span>{t("inclusiveTaxes")}</span>
                {emiPerMonth && (
                  <span className="font-semibold text-[#D97706]">
                    • {t("noCostEmi")} {formatPrice(emiPerMonth)}{t("perMonth")}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setShowPriceBreakup((v) => !v)}
                  className="inline-flex cursor-pointer items-center gap-1 font-bold text-slate-700 hover:text-[#041E42]"
                >
                  {t("priceDetails")}
                  <ChevronDown
                    size={13}
                    className={`transition-transform ${showPriceBreakup ? "rotate-180" : ""}`}
                  />
                </button>
              </div>

              {showPriceBreakup && (
                <div className="mt-3 space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs sm:text-sm">
                  <div className="flex justify-between text-slate-600">
                    <span>{t("mrpLabel")}</span>
                    <span>{formatPrice(product.oldPrice > product.price ? product.oldPrice : product.price)}</span>
                  </div>
                  {product.oldPrice > product.price && (
                    <div className="flex justify-between text-emerald-600">
                      <span>{t("productDiscount")}</span>
                      <span>-{formatPrice(product.oldPrice - product.price)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-600">
                    <span>{t("deliveryFee")}</span>
                    <span>{deliveryCharge === 0 ? t("free") : formatPrice(deliveryCharge)}</span>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 pt-1.5 font-bold text-slate-900">
                    <span>{t("finalPrice")}</span>
                    <span>{formatPrice(product.price + deliveryCharge)}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Real Color & Storage Variant Selectors */}
            {(colorVariants.length > 0 || siblingVariants.length > 1) && (
              <div className="mt-5 space-y-4 border-t border-slate-100 pt-4">
                {colorVariants.length > 0 && activeColor && (
                  <div>
                    <p className="mb-2 text-xs font-bold text-slate-500">
                      {t("selectedColor")}:{" "}
                      <span className="text-slate-900">{activeColor.label}</span>
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {colorVariants.map((v) => {
                        const isCurrent = v.id === product.id;
                        return (
                          <Link
                            key={v.id}
                            to={`/product/${v.id}`}
                            className={`flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                              isCurrent
                                ? "border-[#041E42] bg-amber-50 text-[#041E42]"
                                : "border-slate-200 bg-white text-slate-700 hover:border-[#FF9F0A]"
                            }`}
                          >
                            <span
                              className="h-3.5 w-3.5 rounded-full border border-black/15"
                              style={{ backgroundColor: v.colorInfo.hex }}
                            />
                            {v.colorInfo.label}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                )}

                {siblingVariants.length > 1 && (
                  <div>
                    <p className="mb-2 text-xs font-bold text-slate-500">
                      {t("storageVariant")}:{" "}
                      <span className="text-slate-900">
                        {extractStorageToken(product.name)}
                      </span>
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {siblingVariants.map((v) => {
                        const active = v.id === product.id;
                        return (
                          <Link
                            key={v.id}
                            to={`/product/${v.id}`}
                            className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                              active
                                ? "border-[#041E42] bg-amber-50 text-[#041E42]"
                                : "border-slate-200 bg-white text-slate-700 hover:border-[#FF9F0A]"
                            }`}
                          >
                            {v.storageLabel} · {formatPrice(v.price)}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Action Buttons (Desktop & Tablet only; mobile uses sticky bottom buttons) */}
            <div className="mt-6 hidden gap-3 sm:grid sm:grid-cols-2">
              {renderActionButtons(false)}
            </div>
          </div>

          {/* 2x2 Key Highlights Tiles (Mobile & Tablet order: after title & price) */}
          {renderKeyHighlights("lg:hidden")}

          {/* Bank Offers & Maximum Savings Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 sm:text-base">
                <Tag size={16} className="text-emerald-600" />
                {t("availableOffers")}
              </h2>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                {t("lowestPriceLabel")}: {formatPrice(lowestEffective)}
              </span>
            </div>

            <ul className="mt-3 space-y-2 text-xs text-slate-700 sm:text-sm">
              <li className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600" />
                <span>
                  <strong>Bank Offer:</strong> 5% instant cashback (save{" "}
                  {formatPrice(bankCashback)}) on select credit cards.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FF9F0A]" />
                <span>
                  <strong>Free Delivery:</strong> Complimentary shipping on orders of ₹999 or above.
                </span>
              </li>
              {showAllOffers && emiPerMonth && (
                <li className="flex items-start gap-2">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#041E42]" />
                  <span>
                    <strong>No-Cost EMI:</strong> Starting at {formatPrice(emiPerMonth)}/month for
                    6 months on major bank cards.
                  </span>
                </li>
              )}
            </ul>

            {emiPerMonth && (
              <button
                type="button"
                onClick={() => setShowAllOffers((v) => !v)}
                className="mt-2.5 cursor-pointer text-xs font-bold text-[#D97706] hover:underline"
              >
                {showAllOffers ? "Show fewer offers" : "View EMI & more offers"}
              </button>
            )}
          </div>

          {/* Delivery Pincode Checker */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <h2 className="mb-2.5 flex items-center gap-2 text-sm font-bold text-slate-900 sm:text-base">
              <MapPin size={16} className="text-[#FF9F0A]" />
              {t("deliveryCheckTitle")}
            </h2>
            <form onSubmit={handleCheckPincode} className="flex gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={pincode}
                onChange={(e) => {
                  setPincode(e.target.value.replace(/\D/g, ""));
                  setPincodeCheck({ loading: false, ok: null, text: "" });
                }}
                placeholder={t("enterPincode")}
                className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-[#041E42]"
              />
              <button
                type="submit"
                disabled={pincodeCheck.loading}
                className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-[#041E42] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#0A2E5C] disabled:opacity-60 sm:text-sm"
              >
                {pincodeCheck.loading && <Loader2 size={14} className="animate-spin" />}
                {pincodeCheck.loading ? t("checkingBtn") : t("checkBtn")}
              </button>
            </form>
            {pincodeCheck.text && (
              <p
                className={`mt-2 text-xs font-medium sm:text-sm ${
                  pincodeCheck.ok ? "text-emerald-700" : "text-slate-600"
                }`}
              >
                {pincodeCheck.text}
              </p>
            )}
          </div>

          {/* Trust Badges */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {[
              { icon: ShieldCheck, text: t("warrantyValue") },
              { icon: RotateCcw, text: t("returnValue") },
              { icon: Banknote, text: t("cod") },
              { icon: Award, text: "ElectroMart Assured" },
            ].map(({ icon: Icon, text }) => (
              <div
                key={text}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-3 text-xs font-semibold text-slate-700"
              >
                <Icon size={16} className="shrink-0 text-[#D97706]" />
                <span className="leading-tight">{text}</span>
              </div>
            ))}
          </div>

          {/* Tabbed Description / Specs / Warranty */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-4 flex gap-2 overflow-x-auto border-b border-slate-100 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap">
              {[
                { id: "description", label: t("productDescription") },
                { id: "specs", label: t("specifications") },
                { id: "policy", label: t("warrantyPolicyTab") },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`shrink-0 cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition sm:text-sm ${
                    activeTab === tab.id
                      ? "bg-[#041E42] text-[#FF9F0A]"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {activeTab === "description" && (
              <p className="text-sm leading-relaxed text-slate-600 sm:text-base">{description}</p>
            )}

            {activeTab === "specs" && (
              <div>
                <div className="flex items-center justify-between gap-2 pb-3">
                  <h3 className="text-base font-bold text-slate-900 sm:text-lg">
                    {t("productHighlights")}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setHighlightsOpen((open) => !open)}
                    aria-expanded={highlightsOpen}
                    aria-label={highlightsOpen ? "Collapse highlights" : "Expand highlights"}
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-slate-100 text-slate-700 transition hover:bg-slate-200"
                  >
                    {highlightsOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                  </button>
                </div>

                {highlightsOpen && (
                  <div className="space-y-4 py-1">
                    {productHighlights.map((item, idx) => {
                      const RowIcon = item.Icon;
                      return (
                        <div key={`${item.top}-${idx}`} className="flex items-center gap-3.5">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50/90 text-[#041E42]">
                            <RowIcon size={20} strokeWidth={1.8} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs text-slate-500 sm:text-sm">
                              {item.top}
                            </p>
                            <p className="mt-0.5 line-clamp-2 text-sm font-semibold text-slate-900 sm:text-[15px]">
                              {item.bottom}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {activeTab === "policy" && (
              <div className="space-y-2 text-sm text-slate-600">
                <p>
                  <strong>{t("warrantyLabel")}:</strong> {t("warrantyValue")}
                </p>
                <p>
                  <strong>{t("returnLabel")}:</strong> {t("returnValue")}
                </p>
                <p>
                  <strong>{t("deliveryLabel")}:</strong> {t("deliveryValue")}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Ratings & Reviews Breakdown */}
      <section className="mt-10 md:mt-14">
        <h2 className="mb-5 text-xl font-black text-slate-900 sm:text-2xl">
          {t("ratingsAndReviews")}
        </h2>

        <div className="mb-6 grid gap-6 rounded-2xl border border-slate-200 bg-white p-5 sm:grid-cols-3 sm:items-center sm:p-6">
          <div className="text-center sm:border-r sm:border-slate-100 sm:pr-6">
            <p className="text-4xl font-black text-slate-900">{product.rating} ★</p>
            <p className="mt-1 text-sm text-slate-500">
              {(product.reviews + reviewState.reviews.length).toLocaleString("en-IN")}{" "}
              {t("ratingsReviews")}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              {t("customersRatePrefix")} {product.rating} {t("customersRateSuffix")}
            </p>
          </div>

          <div className="space-y-2 sm:col-span-2">
            {ratingBars.map((bar) => (
              <div key={bar.stars} className="flex items-center gap-3 text-xs font-semibold">
                <span className="w-8 text-slate-700">{bar.stars} ★</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                  <div className={`h-full rounded-full ${bar.color}`} style={{ width: `${bar.pct}%` }} />
                </div>
                <span className="w-9 text-right text-slate-500">{bar.pct}%</span>
              </div>
            ))}
          </div>
        </div>

        {reviewFeedback.text && (
          <p
            className={`mb-4 rounded-xl border px-4 py-2.5 text-sm font-medium ${
              reviewFeedback.ok
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-red-200 bg-red-50 text-red-600"
            }`}
          >
            {reviewFeedback.text}
          </p>
        )}

        {/* Verified Buyer Review Form */}
        {reviewState.canReview ? (
          <form
            onSubmit={handleSubmitReview}
            className="mb-6 rounded-2xl border border-amber-200 bg-white p-4 shadow-sm sm:p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-slate-900">{t("writeReview")}</h3>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                {t("verifiedBuyerBadge")}
              </span>
            </div>

            <div className="mt-3 flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-500">{t("yourRating")}:</span>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((starVal) => (
                  <button
                    key={starVal}
                    type="button"
                    onClick={() => setNewRating(starVal)}
                    aria-label={`Rate ${starVal} stars`}
                    className={`cursor-pointer rounded-md p-1 transition ${
                      starVal <= newRating ? "text-amber-400" : "text-slate-300 hover:text-amber-300"
                    }`}
                  >
                    <Star size={20} fill={starVal <= newRating ? "currentColor" : "none"} />
                  </button>
                ))}
              </div>
            </div>

            <textarea
              rows={3}
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder={t("reviewPlaceholder")}
              className="mt-3 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#041E42]"
            />

            <div className="mt-3 flex justify-end">
              <button
                type="submit"
                disabled={reviewBusy}
                className="cursor-pointer rounded-full bg-[#041E42] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#0A2E5C] disabled:opacity-50 sm:text-sm"
              >
                {reviewBusy ? "..." : t("submitReview")}
              </button>
            </div>
          </form>
        ) : (
          !reviewState.hasReviewed && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600 sm:text-sm">
              <span>{t("onlyBuyersCanReview")}</span>
              {!isLoggedIn() && (
                <Link
                  to="/login"
                  state={{ from: `/product/${id}` }}
                  className="font-bold text-[#D97706] hover:underline"
                >
                  {t("login")} →
                </Link>
              )}
            </div>
          )
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          {reviewState.reviews.map((review) => {
            const isEditing = editingReviewId === review.id && review.isOwner;
            const dateStr = new Date(review.createdAt).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
              year: "numeric",
            });

            return (
              <div
                key={review.id}
                className={`rounded-2xl border bg-white p-4 sm:p-5 ${
                  review.isOwner ? "border-amber-300 ring-1 ring-amber-100" : "border-slate-200"
                }`}
              >
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="flex items-center gap-1 rounded-md bg-emerald-600 px-2 py-0.5 text-xs font-bold text-white">
                      {review.rating} <Star size={10} fill="currentColor" />
                    </span>
                    <span className="text-sm font-bold text-slate-800">{review.userName}</span>
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                      {t("verifiedBuyerBadge")}
                    </span>
                    <span className="text-xs text-slate-400">
                      {dateStr}
                      {review.edited ? ` (${t("editedLabel")})` : ""}
                    </span>
                  </div>

                  {/* Strictly owner-only Edit & Delete controls */}
                  {review.isOwner && !isEditing && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={reviewBusy}
                        onClick={() => {
                          setEditingReviewId(review.id);
                          setEditRating(review.rating);
                          setEditComment(review.comment);
                          setReviewFeedback({ text: "", ok: true });
                        }}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:border-[#041E42] hover:text-[#041E42]"
                      >
                        <Pencil size={12} /> {t("editReviewBtn")}
                      </button>
                      <button
                        type="button"
                        disabled={reviewBusy}
                        onClick={() => handleDeleteReview(review.id)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                      >
                        <Trash2 size={12} /> {t("deleteReviewBtn")}
                      </button>
                    </div>
                  )}
                </div>

                {isEditing ? (
                  <div className="mt-2 space-y-2.5">
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((starVal) => (
                        <button
                          key={starVal}
                          type="button"
                          onClick={() => setEditRating(starVal)}
                          className={`cursor-pointer p-0.5 ${
                            starVal <= editRating ? "text-amber-400" : "text-slate-300"
                          }`}
                        >
                          <Star size={17} fill={starVal <= editRating ? "currentColor" : "none"} />
                        </button>
                      ))}
                    </div>
                    <textarea
                      rows={2}
                      value={editComment}
                      onChange={(e) => setEditComment(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#041E42]"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={reviewBusy}
                        onClick={() => handleSaveReviewEdit(review.id)}
                        className="cursor-pointer rounded-full bg-[#041E42] px-3.5 py-1 text-xs font-bold text-white hover:bg-[#0A2E5C] disabled:opacity-50"
                      >
                        {reviewBusy ? "..." : t("saveReviewBtn")}
                      </button>
                      <button
                        type="button"
                        disabled={reviewBusy}
                        onClick={() => setEditingReviewId(null)}
                        className="cursor-pointer rounded-full border border-slate-200 px-3.5 py-1 text-xs font-bold text-slate-600 hover:bg-slate-100"
                      >
                        {t("cancel")}
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-slate-600">{review.comment}</p>
                )}
              </div>
            );
          })}

          {reviews.map((review) => (
            <div key={review.id} className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
              <div className="mb-2 flex items-center gap-3">
                <span className="flex items-center gap-1 rounded-md bg-emerald-600 px-2 py-0.5 text-xs font-bold text-white">
                  {review.rating} <Star size={10} fill="currentColor" />
                </span>
                <span className="text-sm font-bold text-slate-800">{review.name}</span>
                <span className="text-xs text-slate-400">
                  {review.daysAgo} {t("daysAgo")}
                </span>
              </div>
              <p className="text-sm text-slate-600">{review.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Similar Products */}
      {similarProducts.length > 0 && (
        <section className="mt-10 md:mt-14">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-black text-slate-900 sm:text-2xl">
              {t("similarProducts")}
            </h2>
            <Link
              to={`/category/${product.category}`}
              className="text-xs font-bold text-[#D97706] hover:underline sm:text-sm"
            >
              View all →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {similarProducts.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* Sticky Mobile Bottom Action Buttons (Mobile only) */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t border-slate-200 bg-white/95 px-3 py-3 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] backdrop-blur-md sm:hidden">
        {renderActionButtons(true)}
      </div>
    </div>
  );
};

export default ProductDetail;
