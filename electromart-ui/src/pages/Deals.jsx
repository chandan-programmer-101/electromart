import { useEffect, useState } from "react";
import { Flame, Clock } from "lucide-react";
import ProductCard from "../components/ProductCard";
import LoadingSpinner from "../components/LoadingSpinner";
import { fetchDeals } from "../data/products";
import { useLanguage } from "../context/LanguageContext";

const categoriesFilter = [
  { id: "all", key: "catAll" },
  { id: "laptop", key: "cat_laptop" },
  { id: "mobile", key: "cat_mobile" },
  { id: "audio", key: "cat_audio" },
  { id: "fridge", key: "cat_fridge" },
  { id: "tv", key: "cat_tv" },
];

const useCountdown = () => {
  const [endTime] = useState(() => Date.now() + 6 * 60 * 60 * 1000);
  const [timeLeft, setTimeLeft] = useState(() => endTime - Date.now());

  useEffect(() => {
    const timer = setInterval(() => setTimeLeft(Math.max(endTime - Date.now(), 0)), 1000);
    return () => clearInterval(timer);
  }, [endTime]);

  const totalSeconds = Math.floor(timeLeft / 1000);
  const hours = String(Math.floor(totalSeconds / 3600)).padStart(2, "0");
  const minutes = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0");
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${hours}:${minutes}:${seconds}`;
};

const Deals = () => {
  const { t } = useLanguage();
  const [activeCategory, setActiveCategory] = useState("all");
  const [deals, setDeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const timeLeft = useCountdown();

  useEffect(() => {
    let active = true;
    fetchDeals()
      .then((list) => active && setDeals(list))
      .catch(() => active && setDeals([]))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const filtered =
    activeCategory === "all"
      ? deals
      : deals.filter((p) => p.category === activeCategory);

  return (
    <div className="min-h-screen bg-slate-50 pb-10 text-slate-900">
      <section className="relative overflow-hidden bg-[#041E42] py-3 text-white sm:py-5">
        <div className="relative z-10 mx-auto max-w-[1400px] px-4 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <span className="hidden items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-[#FF9F0A] sm:inline-flex">
                <Flame size={12} /> {t("limitedOffer")}
              </span>
              <h1 className="text-base font-black tracking-tight sm:mt-1 sm:text-3xl">
                {t("todaysDeals")}
              </h1>
              <p className="mt-1 hidden max-w-xl text-sm text-slate-300 sm:block">
                {t("dealsSub")}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2 rounded-xl border border-[#FF9F0A]/30 bg-white/5 px-2.5 py-1 sm:gap-3 sm:rounded-2xl sm:px-4 sm:py-2">
              <Clock size={14} className="text-[#FF9F0A] sm:h-[18px] sm:w-[18px]" />
              <div>
                <p className="hidden text-[11px] text-slate-300 sm:block">{t("saleEndsIn")}</p>
                <p className="font-mono text-sm font-black tracking-wider text-[#FF9F0A] sm:text-lg">{timeLeft}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1400px] px-3 pt-4 sm:px-6 sm:pt-5">
        <div className="flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:gap-3 sm:overflow-visible [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {categoriesFilter.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`shrink-0 cursor-pointer rounded-full border px-4 py-1.5 text-xs font-bold transition-all sm:px-5 sm:py-2 sm:text-sm ${
                activeCategory === cat.id
                  ? "border-[#041E42] bg-[#041E42] text-[#FF9F0A] shadow-[0_8px_20px_rgba(4,30,66,0.22)]"
                  : "border-slate-200 bg-white text-slate-700 hover:border-[#FF9F0A] hover:text-[#041E42]"
              }`}
            >
              {t(cat.key)}
            </button>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-[1400px] px-3 pb-10 pt-4 sm:px-6 sm:pt-5">
        {loading ? (
          <LoadingSpinner label={t("loadingDeals")} className="py-20" />
        ) : filtered.length === 0 ? (
          <p className="py-20 text-center text-slate-500">{t("noDeals")}</p>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {filtered.map((deal) => (
              <ProductCard key={deal.id} product={deal} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default Deals;
