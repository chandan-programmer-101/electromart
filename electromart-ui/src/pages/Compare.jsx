import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Star, Trophy, Zap } from "lucide-react";
import { useShop } from "../context/ShopContext";
import AddToCartButton from "../components/AddToCartButton";
import LoadingSpinner from "../components/LoadingSpinner";
import { useLanguage } from "../context/LanguageContext";
import { goToCheckout } from "../utils/auth";
import {
  budgetOptions,
  usageOptions,
  getRecommendations,
  formatPrice,
} from "../utils/recommend";

const BUDGET_KEYS = {
  "under-15": "budgetUnder15",
  "15-30": "budget15_30",
  "30-60": "budget30_60",
  "60-100": "budget60_100",
  "100-plus": "budget100Plus",
};

const USAGE_KEYS = {
  daily: { label: "usageDaily", hint: "usageDailyHint" },
  gaming: { label: "usageGaming", hint: "usageGamingHint" },
  camera: { label: "usageCamera", hint: "usageCameraHint" },
  battery: { label: "usageBattery", hint: "usageBatteryHint" },
};

const Pill = ({ active, onClick, children }) => (
  <button
    onClick={onClick}
    className={`cursor-pointer rounded-full border px-4 py-1.5 text-sm font-bold transition-all ${
      active
        ? "border-[#041E42] bg-[#041E42] text-[#FF9F0A] shadow-[0_8px_20px_rgba(4,30,66,0.22)]"
        : "border-slate-200 bg-white text-slate-700 hover:border-[#FF9F0A] hover:text-[#041E42]"
    }`}
  >
    {children}
  </button>
);

const Compare = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [budgetId, setBudgetId] = useState("15-30");
  const [usageId, setUsageId] = useState("daily");
  const queryKey = `${budgetId}|${usageId}`;
  const [state, setState] = useState({ key: null, results: [] });
  const { addToCart, buyNow } = useShop();

  const handleBuyNow = (product) => {
    buyNow(product);
    goToCheckout(navigate);
  };

  const loading = state.key !== queryKey;
  const results = state.results;

  useEffect(() => {
    let active = true;

    getRecommendations(budgetId, usageId)
      .then((list) => {
        if (active) setState({ key: queryKey, results: list });
      })
      .catch(() => {
        if (active) setState({ key: queryKey, results: [] });
      });

    return () => {
      active = false;
    };
  }, [budgetId, usageId, queryKey]);

  const usageMeta = USAGE_KEYS[usageId];
  const best = results[0];

  const renderReason = (p, idx) =>
    idx === 0
      ? `${t("reasonTopPick")} ${t(USAGE_KEYS[usageId].label).toLowerCase()}`
      : `${p.rating} ★ · ${t("reasonStrongPick")}`;

  return (
    <div className="min-h-screen bg-slate-50 pb-10 text-slate-900">
      <section className="bg-[#041E42] py-3 text-white sm:py-5">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
          <p className="hidden text-[11px] font-bold uppercase tracking-widest text-[#FF9F0A] sm:block">
            {t("compareLabel")}
          </p>
          <h1 className="text-base font-black tracking-tight sm:text-3xl">{t("bestPhoneFinder")}</h1>
          <p className="mt-1 hidden max-w-xl text-sm text-slate-300 sm:block">{t("compareSub")}</p>
        </div>
      </section>

      <div className="mx-auto max-w-[1400px] space-y-5 px-4 py-4 sm:space-y-6 sm:px-6 sm:py-6">
        <div>
          <h2 className="mb-2 text-sm font-bold sm:mb-3 sm:text-base">{t("stepBudget")}</h2>
          <div className="flex flex-wrap gap-2">
            {budgetOptions.map((b) => (
              <Pill key={b.id} active={budgetId === b.id} onClick={() => setBudgetId(b.id)}>
                {t(BUDGET_KEYS[b.id])}
              </Pill>
            ))}
          </div>
        </div>

        <div>
          <h2 className="mb-2 text-sm font-bold sm:mb-3 sm:text-base">{t("stepUsage")}</h2>
          <div className="flex flex-wrap gap-2">
            {usageOptions.map((u) => (
              <Pill key={u.id} active={usageId === u.id} onClick={() => setUsageId(u.id)}>
                {t(USAGE_KEYS[u.id].label)}
              </Pill>
            ))}
          </div>
          <p className="mt-2 text-sm text-slate-500">{usageMeta ? t(usageMeta.hint) : ""}</p>
        </div>

        {loading ? (
          <LoadingSpinner label={t("searchingPhones")} className="py-16" />
        ) : results.length === 0 ? (
          <p className="py-16 text-center text-slate-500">{t("noPhonesBudget")}</p>
        ) : (
          <>
            <div className="flex flex-col gap-3 rounded-2xl border border-[#FF9F0A]/50 bg-white p-3.5 shadow-sm sm:flex-row sm:items-center sm:p-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-slate-50 p-1.5">
                <img
                  src={best.image}
                  alt={best.name}
                  className="h-full w-full object-contain mix-blend-multiply"
                  onError={(e) => {
                    e.target.style.display = "none";
                  }}
                />
              </div>
              <div className="min-w-0 flex-1">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#041E42] px-2.5 py-0.5 text-[11px] font-bold text-[#FF9F0A]">
                  <Trophy size={11} /> {t("bestPick")}
                </span>
                <h3 className="mt-1 truncate text-base font-bold">{best.name}</h3>
                <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">{renderReason(best, 0)}</p>
              </div>
              <div className="shrink-0 sm:text-right">
                <p className="text-lg font-black">{formatPrice(best.price)}</p>
                <p className="flex items-center gap-1 text-xs text-slate-500 sm:justify-end">
                  <Star size={13} className="text-amber-400" fill="currentColor" /> {best.rating}
                </p>
              </div>
            </div>

            <div>
              <h2 className="mb-2 text-sm font-bold text-slate-900 sm:text-base">
                {t("top3Comparison")}
              </h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {results.map((p, idx) => (
                  <div
                    key={p.id}
                    className={`flex h-full flex-col rounded-xl border bg-white p-2.5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:p-3 ${
                      idx === 0
                        ? "border-[#FF9F0A]/70 ring-1 ring-[#FF9F0A]/25"
                        : "border-slate-200"
                    }`}
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          idx === 0
                            ? "bg-[#041E42] text-[#FF9F0A]"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {idx === 0 && <Trophy size={10} />}
                        {idx === 0 ? `#1 ${t("bestPick")}` : `#${idx + 1}`}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-slate-800">
                        <Star size={11} className="text-amber-400" fill="currentColor" />
                        {p.rating}
                        <span className="font-normal text-slate-500">({p.reviews})</span>
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <Link
                        to={`/product/${p.id}`}
                        className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-slate-50 p-1.5"
                      >
                        <img
                          src={p.image}
                          alt={p.name}
                          className="h-full w-full object-contain mix-blend-multiply"
                          onError={(e) => {
                            e.target.style.display = "none";
                          }}
                        />
                      </Link>

                      <div className="min-w-0 flex-1">
                        <Link
                          to={`/product/${p.id}`}
                          className="line-clamp-2 text-sm font-bold leading-snug text-[#041E42] hover:text-[#D97706]"
                        >
                          {p.name}
                        </Link>
                        <div className="mt-0.5 flex flex-wrap items-baseline gap-1.5">
                          <span className="text-base font-black text-slate-900">
                            {formatPrice(p.price)}
                          </span>
                          {p.oldPrice > p.price && (
                            <span className="text-[11px] text-slate-400 line-through">
                              {formatPrice(p.oldPrice)}
                            </span>
                          )}
                          {p.discount > 0 && (
                            <span className="text-[11px] font-bold text-emerald-600">
                              {p.discount}% {t("offWord")}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <p className="mt-2 rounded-md bg-slate-50 px-2 py-1 text-[11px] leading-snug text-slate-600">
                      {renderReason(p, idx)}
                    </p>

                    <div className="mt-auto grid grid-cols-2 gap-2 pt-2.5">
                      <AddToCartButton
                        onAdd={() => addToCart(p)}
                        label={t("addToCart")}
                        iconSize={12}
                        className="gap-1 rounded-lg border py-1.5 text-xs"
                        normalClassName="border-[#041E42] bg-slate-50 text-[#041E42]"
                      />
                      <button
                        type="button"
                        onClick={() => handleBuyNow(p)}
                        className="flex cursor-pointer items-center justify-center gap-1 rounded-lg bg-gradient-to-r from-[#FF9F0A] to-[#EA580C] py-1.5 text-xs font-bold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:from-[#F59E0B] hover:to-[#C2410C] hover:shadow-md hover:shadow-amber-500/25 active:translate-y-0"
                      >
                        <Zap size={12} /> {t("buyNow")}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        <p className="text-xs text-slate-400">{t("compareNote")}</p>
      </div>
    </div>
  );
};

export default Compare;
