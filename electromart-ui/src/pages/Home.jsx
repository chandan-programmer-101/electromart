import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  Truck,
  ShieldCheck,
  RotateCcw,
  Headset,
} from "lucide-react";
import AllProductsGrid from "../components/AllProductsGrid";
import { useLanguage } from "../context/LanguageContext";

const banners = [
  {
    titleKey: "banner1Title",
    subKey: "banner1Sub",
    ctaKey: "banner1Cta",
    to: "/deals",
    glowA: "bg-[#041E42]/20",
    glowB: "bg-[#FF9F0A]/30",
    badge: "Up to 50% Off",
    visualType: "bundle",
    primaryImg: "/product3.png",
    primaryAlt: "ElectroMart Electronics Bundle",
  },
  {
    titleKey: "banner2Title",
    subKey: "banner2Sub",
    ctaKey: "banner2Cta",
    to: "/category/mobile",
    glowA: "bg-[#041E42]/20",
    glowB: "bg-[#F59E0B]/25",
    badge: "5G Flagships",
    visualType: "dual-blend",
    primaryImg:
      "https://rukminim2.flixcart.com/image/832/832/xif0q/mobile/b/f/5/-resized-original-imahggexm5yafhez.jpeg?q=100",
    primaryAlt: "iPhone 16 Pro Max",
    secondaryImg:
      "https://rukminim2.flixcart.com/image/832/832/xif0q/mobile/i/s/g/-resized-original-imahgfmzraymrnrg.jpeg?q=100",
    secondaryAlt: "Galaxy S25 Ultra",
  },
  {
    titleKey: "banner3Title",
    subKey: "banner3Sub",
    ctaKey: "banner3Cta",
    to: "/category/audio",
    glowA: "bg-[#0A2E5C]/20",
    glowB: "bg-[#FF9F0A]/25",
    badge: "Studio ANC Audio",
    visualType: "dual-transparent",
    primaryImg:
      "https://rukminim2.flixcart.com/image/832/832/xif0q/headphone/6/y/q/-enriched-transparent-original-imahfthu4hadzmsp.png?q=100",
    primaryAlt: "Bose QuietComfort Ultra Headphones",
    secondaryImg: "/premium-airbuds.png",
    secondaryAlt: "Premium ANC AirBuds",
  },
];

const features = [
  { icon: Truck, titleKey: "featFreeDelivery", textKey: "featFreeDeliverySub" },
  { icon: ShieldCheck, titleKey: "featSecurePay", textKey: "featSecurePaySub" },
  { icon: RotateCcw, titleKey: "featEasyReturn", textKey: "featEasyReturnSub" },
  { icon: Headset, titleKey: "featSupport", textKey: "featSupportSub" },
];

const Home = () => {
  const { t } = useLanguage();
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrent((c) => (c + 1) % banners.length);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  const prevBanner = () => setCurrent((c) => (c - 1 + banners.length) % banners.length);
  const nextBanner = () => setCurrent((c) => (c + 1) % banners.length);

  const banner = banners[current];

  return (
    <div className="min-h-screen bg-slate-50 pb-10 text-slate-900 sm:pb-12">
      <div className="mx-auto mt-3 max-w-[1400px] space-y-4 px-3 sm:mt-4 sm:px-6">
        {/* TRANSPARENT GLASS HERO BANNER CAROUSEL */}
        <section className="relative overflow-hidden rounded-3xl border border-white/80 bg-gradient-to-br from-white/80 via-amber-50/35 to-slate-100/65 px-4 py-6 pb-10 text-[#041E42] shadow-[0_14px_45px_-12px_rgba(4,30,66,0.16)] backdrop-blur-2xl sm:px-14 sm:py-10">
          {/* Ambient soft translucent glows */}
          <div
            className={`pointer-events-none absolute -left-16 -top-16 h-64 w-64 rounded-full blur-3xl transition-colors duration-700 ${banner.glowA}`}
          />
          <div
            className={`pointer-events-none absolute -bottom-20 right-10 h-72 w-72 rounded-full blur-3xl transition-colors duration-700 ${banner.glowB}`}
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-white/50 via-transparent to-white/30" />

          <div className="relative z-10 grid items-center gap-5 md:grid-cols-12 md:gap-6">
            <div className="max-w-xl sm:pl-4 md:col-span-6">
              <div className="mb-2 inline-flex max-w-full items-center gap-1.5 rounded-full border border-amber-300/80 bg-white/80 px-2.5 py-0.5 backdrop-blur-md sm:gap-2 sm:px-3 sm:py-1">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#FF9F0A]" />
                <span className="truncate text-[10px] font-bold uppercase tracking-wider text-[#041E42] sm:text-xs sm:tracking-widest">
                  {t("specialTag")} · <span className="text-[#D97706]">{banner.badge}</span>
                </span>
              </div>

              <h1 className="text-2xl font-black tracking-tight text-[#041E42] sm:text-4xl lg:text-5xl">
                {t(banner.titleKey)}
              </h1>
              <p className="mt-2 text-sm font-medium text-slate-600 sm:mt-3 sm:text-lg">
                {t(banner.subKey)}
              </p>

              <Link
                to={banner.to}
                className="mt-4 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#041E42] to-[#0A2E5C] px-6 py-2.5 text-xs font-bold text-white shadow-md shadow-[#041E42]/25 transition-all hover:-translate-y-0.5 hover:from-[#FF9F0A] hover:to-[#EA580C] hover:text-[#041E42] hover:shadow-lg hover:shadow-amber-500/30 sm:mt-6 sm:px-7 sm:py-3 sm:text-sm"
              >
                {t(banner.ctaKey)}
              </Link>
            </div>

            <div className="relative flex h-44 items-center justify-center sm:h-64 sm:pr-4 md:col-span-6 md:h-72 md:justify-end">
              {banner.visualType === "bundle" && (
                <img
                  src={banner.primaryImg}
                  alt={banner.primaryAlt}
                  className="relative z-10 h-full w-full max-w-[560px] origin-bottom object-contain object-bottom drop-shadow-[0_18px_28px_rgba(15,23,42,0.2)] transition-transform duration-500 sm:scale-[1.22] sm:hover:scale-[1.26]"
                />
              )}

              {banner.visualType === "dual-blend" && (
                <div className="relative flex h-full w-full max-w-[480px] items-center justify-center overflow-hidden">
                  <img
                    src={banner.secondaryImg}
                    alt={banner.secondaryAlt}
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                    className="h-[82%] max-w-[48%] translate-x-4 -rotate-6 object-contain mix-blend-multiply drop-shadow-md transition-transform duration-500 hover:rotate-0 sm:h-[84%] sm:translate-x-6"
                  />
                  <img
                    src={banner.primaryImg}
                    alt={banner.primaryAlt}
                    onError={(e) => {
                      e.currentTarget.src = "/product3.png";
                    }}
                    className="relative z-10 h-[92%] max-w-[52%] -translate-x-2 rotate-3 object-contain mix-blend-multiply drop-shadow-xl transition-transform duration-500 hover:scale-105 sm:h-[94%] sm:-translate-x-4"
                  />
                </div>
              )}

              {banner.visualType === "dual-transparent" && (
                <div className="relative flex h-full w-full max-w-[480px] items-center justify-center overflow-hidden">
                  <img
                    src={banner.primaryImg}
                    alt={banner.primaryAlt}
                    onError={(e) => {
                      e.currentTarget.src = "/product3.png";
                    }}
                    className="relative z-10 h-[90%] max-w-[56%] -rotate-3 object-contain drop-shadow-[0_16px_24px_rgba(30,41,59,0.24)] transition-transform duration-500 hover:scale-105 sm:h-[92%]"
                  />
                  <img
                    src={banner.secondaryImg}
                    alt={banner.secondaryAlt}
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                    className="-ml-5 mt-8 h-[56%] max-w-[44%] rotate-6 object-contain drop-shadow-[0_12px_18px_rgba(30,41,59,0.2)] transition-transform duration-500 hover:scale-105 sm:-ml-8 sm:mt-10 sm:h-[58%]"
                  />
                </div>
              )}
            </div>
          </div>

          <button
            onClick={prevBanner}
            aria-label="Previous banner"
            className="absolute left-3 top-1/2 z-20 hidden -translate-y-1/2 cursor-pointer rounded-full border border-slate-200/80 bg-white/75 p-2 text-slate-800 shadow-sm backdrop-blur-md transition hover:bg-white sm:block"
          >
            <ChevronLeft size={20} />
          </button>
          <button
            onClick={nextBanner}
            aria-label="Next banner"
            className="absolute right-3 top-1/2 z-20 hidden -translate-y-1/2 cursor-pointer rounded-full border border-slate-200/80 bg-white/75 p-2 text-slate-800 shadow-sm backdrop-blur-md transition hover:bg-white sm:block"
          >
            <ChevronRight size={20} />
          </button>

          <div className="absolute bottom-3.5 left-1/2 z-20 flex -translate-x-1/2 gap-2 sm:bottom-4">
            {banners.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrent(i)}
                aria-label={`Banner ${i + 1}`}
                className={`h-2 cursor-pointer rounded-full transition-all ${
                  i === current ? "w-6 bg-[#FF9F0A]" : "w-2 bg-[#041E42]/25 hover:bg-[#041E42]/45"
                }`}
              />
            ))}
          </div>
        </section>

        {/* TRUST BAR */}
        <section className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:gap-4 sm:p-5 md:grid-cols-4">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.titleKey} className="flex items-center gap-2.5 sm:gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-50 text-[#D97706] sm:h-10 sm:w-10">
                  <Icon size={18} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold leading-snug text-[#041E42] sm:text-sm">{t(f.titleKey)}</p>
                  <p className="text-[11px] leading-snug text-slate-500 sm:text-xs">{t(f.textKey)}</p>
                </div>
              </div>
            );
          })}
        </section>

        {/* ALL PRODUCTS */}
        <AllProductsGrid />

        {/* BOTTOM CTA */}
        <section className="rounded-2xl bg-[#041E42] p-6 text-center text-white sm:p-8">
          <h2 className="text-xl font-black sm:text-3xl">{t("finderTitle")}</h2>
          <p className="mt-2 text-sm text-slate-300 sm:text-base">{t("finderSub")}</p>
          <Link
            to="/compare"
            className="mt-5 inline-block rounded-full bg-[#FF9F0A] px-6 py-2.5 text-sm font-bold text-[#041E42] transition hover:bg-[#F59E0B] sm:mt-6 sm:py-3"
          >
            {t("bestPhoneFinder")}
          </Link>
        </section>
      </div>
    </div>
  );
};

export default Home;
