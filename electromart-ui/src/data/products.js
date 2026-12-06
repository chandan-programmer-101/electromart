import api from "../api/axios";

export const toNumber = (value) =>
  typeof value === "number"
    ? value
    : Number(String(value).replace(/[^\d]/g, "")) || 0;

export const formatPrice = (amount) => `₹${amount.toLocaleString("en-IN")}`;

// Backend se aaye product ko frontend shape me badalta hai
// Backend me id MongoDB _id hai (toJSON me id bana hua hai), price/oldPrice number hain
const normalize = (p) => {
  const price = toNumber(p.price);
  const oldPrice = toNumber(p.oldPrice);
  return {
    id: p.id || p._id,
    name: p.name,
    category: String(p.category || "").toLowerCase(),
    price,
    oldPrice,
    rating: p.rating,
    reviews: p.reviews,
    image: p.image,
    badge: p.badge || "",
    isDeal: typeof p.isDeal === "boolean" ? p.isDeal : null,
    specs: p.specs || undefined,
    discount: oldPrice > price ? Math.round(((oldPrice - price) / oldPrice) * 100) : 0,
  };
};

// Sab products ek baar load hote hain, phir cache me rehte hain
let cache = null;

export const fetchAllProducts = async () => {
  if (cache) return cache;
  const { data } = await api.get("/api/products");
  cache = data.map(normalize);
  return cache;
};

// Category wise products (jaise "laptop", "mobile")
export const fetchByCategory = async (category) => {
  const all = await fetchAllProducts();
  return all.filter((p) => p.category === category);
};

// Ek product ki details (specs ke saath)
export const fetchProductById = async (id) => {
  const { data } = await api.get(`/api/products/${id}`);
  return normalize(data);
};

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

export const filterProductsByQuery = (list, query) => {
  const q = String(query || "").trim();
  if (!q) return [];

  const tier1 = list
    .map((p) => ({ product: p, score: scoreProduct(p, q) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.product.name.localeCompare(b.product.name))
    .map((entry) => entry.product);

  if (tier1.length > 0) return tier1;

  const compactQuery = compact(q);
  if (compactQuery.length < 2) return [];
  return list.filter((p) => isSubsequence(compactQuery, compact(p.name)));
};

// Short name, category, specs, ya abbreviation ke hisaab se smart search
export const searchProducts = async (query) => {
  const q = String(query || "").trim();
  if (!q) return [];
  const all = await fetchAllProducts();
  return filterProductsByQuery(all, q);
};

export const isProductOnDeal = (p) => {
  if (!p) return false;
  if (p.isDeal === true) return true;
  if (p.isDeal === false) return false;
  const price = toNumber(p.price);
  const oldPrice = toNumber(p.oldPrice);
  const discount =
    typeof p.discount === "number"
      ? p.discount
      : oldPrice > price
      ? Math.round(((oldPrice - price) / oldPrice) * 100)
      : 0;
  return discount >= 20;
};

// Today's Deals: sirf wahi products jin par real deal hai (explicit isDeal ya 20%+ discount)
export const fetchDeals = async () => {
  const all = await fetchAllProducts();
  return all.filter(isProductOnDeal).sort((a, b) => b.discount - a.discount);
};

// Shared cache ko reset karne ke liye (admin update ke baad)
export const clearProductCache = () => {
  cache = null;
};
