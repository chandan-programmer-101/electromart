import { Link } from "react-router-dom";
import { ShieldCheck, Lock, EyeOff, UserCheck, Database, Mail } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";

const highlights = [
  {
    icon: Lock,
    title: "Encrypted Auth",
    text: "Passwords are hashed securely and sessions run on signed JWT tokens.",
  },
  {
    icon: EyeOff,
    title: "Zero Data Selling",
    text: "We never sell or rent your personal details or order history to third parties.",
  },
  {
    icon: UserCheck,
    title: "Full Account Control",
    text: "Edit your profile, email, and saved addresses anytime from My Account.",
  },
];

const sections = [
  {
    icon: Database,
    title: "1. Information We Collect",
    body: "When you create an ElectroMart account or place an order, we collect only the details needed to serve you: your full name, verified email address, shipping addresses, phone number, order history, and product reviews.",
  },
  {
    icon: ShieldCheck,
    title: "2. How We Use Your Data",
    body: "Your information is used strictly to verify sign-ups via email OTP, process and deliver orders, verify pincode serviceability, handle cancellations or returns, and assist you through customer support.",
  },
  {
    icon: Lock,
    title: "3. Security & Storage",
    body: "Account passwords are stored as salted cryptographic hashes, sign-up verification codes expire strictly after 2 minutes, and local browser storage is used only to remember your cart, wishlist, saved language, and login session.",
  },
  {
    icon: Mail,
    title: "4. Communication & Support",
    body: "Transactional emails (such as sign-up verification codes or email-change OTPs) are sent via our verified mail provider solely for account security and order-related updates.",
  },
];

const PrivacyPolicy = () => {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-slate-50 pb-10 text-slate-900">
      <section className="bg-[#041E42] py-5 text-white">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
          <p className="mb-1 text-[11px] font-bold uppercase tracking-widest text-[#FF9F0A]">
            {t("faqHelp")}
          </p>
          <h1 className="text-2xl font-black tracking-tight sm:text-3xl">{t("privacyTitle")}</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-300">{t("privacySub")}</p>
        </div>
      </section>

      <div className="mx-auto max-w-[900px] space-y-5 px-4 py-6 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-3">
          {highlights.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="rounded-2xl border border-slate-200 bg-white p-5">
                <Icon size={22} className="text-[#FF9F0A]" />
                <p className="mt-3 text-base font-black text-[#041E42]">{item.title}</p>
                <p className="mt-1 text-sm text-slate-500">{item.text}</p>
              </div>
            );
          })}
        </div>

        <div className="space-y-4">
          {sections.map((section) => {
            const Icon = section.icon;
            return (
              <section
                key={section.title}
                className="rounded-2xl border border-slate-200 bg-white p-5 sm:rounded-3xl"
              >
                <h2 className="flex items-center gap-2.5 text-base font-bold text-[#041E42]">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-[#D97706]">
                    <Icon size={16} />
                  </span>
                  {section.title}
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{section.body}</p>
              </section>
            );
          })}
        </div>

        <section className="rounded-2xl bg-[#041E42] p-6 text-center text-white sm:rounded-3xl">
          <p className="text-base font-bold">Have questions about your privacy or account data?</p>
          <div className="mt-4 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              to="/account"
              className="rounded-full bg-[#FF9F0A] px-6 py-2.5 text-sm font-bold text-[#041E42] transition hover:bg-[#F59E0B]"
            >
              {t("myAccount")}
            </Link>
            <Link
              to="/contact"
              className="rounded-full border border-white/20 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-white/10"
            >
              {t("navContact")}
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
};

export default PrivacyPolicy;
