import { Link } from "react-router-dom";
import { ShoppingCart, Zap } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";

const Footer = () => {
  const { t } = useLanguage();

  const shopLinks = [
    { to: "/category/laptop", label: t("cat_laptop") },
    { to: "/category/mobile", label: t("cat_mobile") },
    { to: "/category/audio", label: t("navAudio") },
    { to: "/category/tv", label: t("navTV") },
    { to: "/category/fridge", label: t("navFridge") },
    { to: "/deals", label: t("todaysDeals") },
  ];

  const helpLinks = [
    { to: "/about", label: t("navAbout") },
    { to: "/contact", label: t("navContact") },
    { to: "/faq", label: t("footerFaq") },
    { to: "/returns", label: t("footerReturns") },
    { to: "/privacy-policy", label: t("footerPrivacy") },
    { to: "/shipping-policy", label: t("footerShipping") },
  ];

  return (
    <footer className="border-t border-[#0A2E5C] bg-[#041E42] pb-16 pt-8 text-slate-300 sm:pb-5 sm:pt-10">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
        {/* TOP 3-COLUMN SECTION (About Us | Shop Now | Help) */}
        <div className="mb-6 grid grid-cols-2 gap-x-8 gap-y-6 md:grid-cols-12 md:gap-8">
          {/* Column 1: About Us */}
          <div className="col-span-2 md:col-span-5 md:pr-8">
            <Link to="/" className="mb-2.5 inline-flex items-center gap-2">
              <div className="relative flex items-center justify-center text-white">
                <ShoppingCart size={22} strokeWidth={1.5} />
                <Zap
                  size={10}
                  className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-[#FF9F0A]"
                  fill="currentColor"
                  stroke="none"
                />
              </div>
              <div className="flex flex-col leading-none">
                <div className="text-base font-extrabold tracking-tight">
                  <span className="text-white">Electro</span>
                  <span className="text-[#FF9F0A]">Mart</span>
                </div>
                <small className="mt-0.5 text-[8px] text-slate-400">{t("tagline")}</small>
              </div>
            </Link>

            <h4 className="mb-1.5 text-sm font-bold text-white">{t("navAbout")}</h4>
            <p className="max-w-md text-xs leading-relaxed text-slate-300/90 sm:text-[13px]">
              {t("footerDesc")}
            </p>
          </div>

          {/* Column 2: Shop Now */}
          <div className="col-span-1 md:col-span-3 md:col-start-7">
            <h4 className="mb-2.5 text-sm font-bold text-white">{t("footerShop")}</h4>
            <ul className="space-y-1.5 text-xs text-slate-300/90 sm:text-[13px]">
              {shopLinks.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className="transition hover:text-[#FF9F0A]">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Help */}
          <div className="col-span-1 md:col-span-3">
            <h4 className="mb-2.5 text-sm font-bold text-white">{t("footerSupport")}</h4>
            <ul className="space-y-1.5 text-xs text-slate-300/90 sm:text-[13px]">
              {helpLinks.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className="transition hover:text-[#FF9F0A]">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* SOCIAL ICONS */}
        <div className="mb-3 flex items-center justify-center gap-2.5">
          <a href="#" aria-label="Facebook" className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0A2E5C] transition hover:bg-[#FF9F0A] hover:text-[#041E42]">
            <svg width="11" height="11" fill="currentColor" viewBox="0 0 24 24">
              <path d="M18 2h-3a5 5 0 00-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 011-1h3z" />
            </svg>
          </a>
          <a href="#" aria-label="Instagram" className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-800 transition hover:bg-[#E1306C] hover:text-white">
            <svg width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
              <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
              <path d="M16 11.37A4 4 0 1112.63 8 4 4 0 0116 11.37z" />
              <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
            </svg>
          </a>
          <a href="#" aria-label="Twitter" className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-800 transition hover:bg-[#1DA1F2] hover:text-white">
            <svg width="11" height="11" fill="currentColor" viewBox="0 0 24 24">
              <path d="M23 3a10.9 10.9 0 01-3.14 1.53 4.48 4.48 0 00-7.86 3v1A10.66 10.66 0 013 4s-4 9 5 13a11.64 11.64 0 01-7 2c9 5 20 0 20-11.5a4.5 4.5 0 00-.08-.83A7.72 7.72 0 0023 3z" />
            </svg>
          </a>
          <a href="#" aria-label="YouTube" className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-800 transition hover:bg-[#FF0000] hover:text-white">
            <svg width="13" height="13" fill="currentColor" viewBox="0 0 24 24">
              <path d="M22.54 6.42a2.78 2.78 0 00-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 00-1.94 2A29 29 0 001 11.75a29 29 0 00.46 5.33 2.78 2.78 0 001.94 2c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 001.94-2 29 29 0 00.46-5.33 29 29 0 00-.46-5.33z" />
              <polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02" fill="#0f172a" />
            </svg>
          </a>
        </div>

        {/* BOTTOM SECTION */}
        <div className="flex items-center justify-center border-t border-white/10 pt-3 text-center text-[11px] text-slate-400">
          <p>© {new Date().getFullYear()} ElectroMart. {t("footerRights")}</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
