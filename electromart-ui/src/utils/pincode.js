import api from "../api/axios";

// Fallback mapping of first 2 digits of Indian PIN codes to states/regions
const PIN_PREFIX_STATES = [
  [11, 11, "New Delhi", "Delhi"],
  [12, 13, "", "Haryana"],
  [14, 16, "", "Punjab"],
  [17, 17, "", "Himachal Pradesh"],
  [18, 19, "", "Jammu & Kashmir"],
  [20, 28, "", "Uttar Pradesh"],
  [30, 34, "", "Rajasthan"],
  [36, 39, "", "Gujarat"],
  [40, 44, "", "Maharashtra"],
  [45, 48, "", "Madhya Pradesh"],
  [49, 49, "", "Chhattisgarh"],
  [50, 50, "", "Telangana"],
  [51, 53, "", "Andhra Pradesh"],
  [56, 59, "", "Karnataka"],
  [60, 64, "", "Tamil Nadu"],
  [67, 69, "", "Kerala"],
  [70, 74, "", "West Bengal"],
  [75, 77, "", "Odisha"],
  [78, 78, "", "Assam"],
  [79, 79, "", "North East India"],
  [80, 85, "", "Bihar / Jharkhand"],
];

const fallbackRegion = (pin) => {
  if (!/^[1-8]\d{5}$/.test(pin)) return null;
  const prefix = Number(pin.slice(0, 2));
  const hit = PIN_PREFIX_STATES.find(([min, max]) => prefix >= min && prefix <= max);
  if (!hit) return null;
  return { city: hit[2], state: hit[3] };
};

const parsePostalPayload = (payload) => {
  const result = Array.isArray(payload) ? payload[0] : payload;
  if (result?.Status === "Success" && result.PostOffice?.length) {
    const office = result.PostOffice[0];
    return {
      found: true,
      city: office.District || office.Division || "",
      state: office.State || "",
      area: office.Name || "",
    };
  }
  if (result?.Status === "Error") {
    return { found: false, notFound: true };
  }
  return null;
};

export const lookupPincode = async (rawPin, externalSignal) => {
  const pin = String(rawPin || "").trim();
  if (!/^\d{6}$/.test(pin)) {
    return { valid: false, message: "Please enter a valid 6-digit pincode." };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  if (externalSignal) {
    externalSignal.addEventListener("abort", () => controller.abort(), { once: true });
  }

  try {
    // 1. Prefer Vite same-origin proxy in dev (avoids CORS & works even before backend restart)
    if (import.meta.env.DEV) {
      try {
        const res = await fetch(`/pincode-api/${pin}`, { signal: controller.signal });
        if (res.ok) {
          const parsed = parsePostalPayload(await res.json());
          if (parsed) return { valid: true, ...parsed };
        }
      } catch (err) {
        if (err.name === "AbortError" && externalSignal?.aborted) throw err;
      }
    }

    // 2. Fallback to backend /api/pincode/:code proxy
    try {
      const { data } = await api.get(`/api/pincode/${pin}`, { signal: controller.signal });
      const parsed = parsePostalPayload(data);
      if (parsed) return { valid: true, ...parsed };
    } catch (err) {
      if (err.name === "AbortError" && externalSignal?.aborted) throw err;
    }

    // 3. Offline/slow-network fallback using Indian PIN region prefix
    const region = fallbackRegion(pin);
    if (region) {
      return {
        valid: true,
        found: true,
        city: region.city,
        state: region.state,
        area: "",
        approximate: true,
      };
    }

    return { valid: true, found: false };
  } finally {
    clearTimeout(timer);
  }
};
