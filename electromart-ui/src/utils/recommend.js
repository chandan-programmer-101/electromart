import { fetchAllProducts, formatPrice } from "../data/products";

export const budgetOptions = [
  { id: "under-15", label: "Under ₹15,000", min: 0, max: 15000 },
  { id: "15-30", label: "₹15,000 - ₹30,000", min: 15000, max: 30000 },
  { id: "30-60", label: "₹30,000 - ₹60,000", min: 30000, max: 60000 },
  { id: "60-100", label: "₹60,000 - ₹1,00,000", min: 60000, max: 100000 },
  { id: "100-plus", label: "Above ₹1,00,000", min: 100000, max: Infinity },
];

export const usageOptions = [
  { id: "daily", label: "Daily use", hint: "Rozmarra ke kaam, value for money", keywords: [] },
  { id: "gaming", label: "Gaming", hint: "Heavy games aur fast processor", keywords: ["gt", "pro", "ultra", "nord", "find x", "x200", "x100", "legion"] },
  { id: "camera", label: "Camera", hint: "Photos aur video quality", keywords: ["ultra", "find x", "x200", "x100", "s25", "s24", "fold", "pro", "iphone"] },
  { id: "battery", label: "Battery", hint: "Lamba backup", keywords: ["note", "narzo", "t3", "galaxy m", "m35", "m15", "g85", "g64", "g45", "c65", "f55", "f27"] },
];

const scorePhone = (phone, usage, budget) => {
  const name = phone.name.toLowerCase();
  const ratingScore = phone.rating * 10;
  const reviewScore = Math.min(phone.reviews, 2000) / 200;
  const keywordScore = usage.keywords.some((k) => name.includes(k)) ? 15 : 0;
  const maxPrice = budget.max === Infinity ? 150000 : budget.max;
  const valueScore =
    usage.id === "daily" || usage.id === "battery" ? (1 - phone.price / maxPrice) * 15 : 0;
  return ratingScore + reviewScore + keywordScore + valueScore;
};

const buildReason = (phone, usage, rank) =>
  rank === 0
    ? `Most balanced option in your budget for ${usage.label.toLowerCase()}.`
    : `Strong option with ${phone.rating} rating and ${phone.reviews} reviews.`;

// Ab async hai: products backend se aate hain
export const getRecommendations = async (budgetId, usageId) => {
  const budget = budgetOptions.find((b) => b.id === budgetId);
  const usage = usageOptions.find((u) => u.id === usageId);

  const all = await fetchAllProducts();
  const uniqueMap = new Map();
  all.filter((p) => p.category === "mobile").forEach((p) => uniqueMap.set(p.name, p));

  const pool = [...uniqueMap.values()].filter((p) => p.price >= budget.min && p.price < budget.max);

  return pool
    .map((p) => ({ ...p, score: scorePhone(p, usage, budget) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((p, index) => ({ ...p, reason: buildReason(p, usage, index) }));
};

export { formatPrice };