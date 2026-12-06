import { Link } from "react-router-dom";
import { PackageCheck, RotateCcw, Wallet, Ban, Clock, ShieldCheck } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";

const steps = [
  {
    icon: PackageCheck,
    title: "Request a return",
    text: "Open My Orders, select your order, and click the Return Request button.",
  },
  {
    icon: ShieldCheck,
    title: "Verification",
    text: "Our support team will review your product and order details.",
  },
  {
    icon: RotateCcw,
    title: "Pickup",
    text: "Once approved, our delivery partner will collect the item from your address.",
  },
  {
    icon: Wallet,
    title: "Refund",
    text: "After quality inspection, refunds are processed within 5 to 7 working days.",
  },
];

const notReturnable = [
  "Products with broken seals or signs of active usage",
  "Physically damaged items or orders missing original accessories",
  "Software licenses or digital products (such as gift cards)",
  "Personal care or hygiene items once unsealed",
];

const Returns = () => {
  const { t } = useLanguage();
  return (
    <div className="min-h-screen bg-slate-50 pb-10 text-slate-900">
      <section className="bg-[#041E42] py-5 text-white">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
          <p className="mb-1 text-[11px] font-bold uppercase tracking-widest text-[#FF9F0A]">
            {t("footerSupport")}
          </p>
          <h1 className="text-2xl font-black tracking-tight sm:text-3xl">{t("returnsTitle")}</h1>
          <p className="mt-1 max-w-xl text-sm text-slate-300">{t("returnsSub")}</p>
        </div>
      </section>

      <div className="mx-auto max-w-[900px] space-y-5 px-4 py-6 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <Clock size={22} className="text-[#FF9F0A]" />
            <p className="mt-3 text-lg font-black">12 hours</p>
            <p className="text-sm text-slate-500">Order cancellation window before shipping.</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <RotateCcw size={22} className="text-[#FF9F0A]" />
            <p className="mt-3 text-lg font-black">7 days</p>
            <p className="text-sm text-slate-500">Return window from the date of delivery.</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <Wallet size={22} className="text-[#FF9F0A]" />
            <p className="mt-3 text-lg font-black">5 - 7 days</p>
            <p className="text-sm text-slate-500">Refund processing time after pickup & check.</p>
          </div>
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:rounded-3xl">
          <h2 className="mb-4 text-base font-bold">How to request a return</h2>
          <ol className="grid gap-4 sm:grid-cols-2">
            {steps.map((s, i) => {
              const Icon = s.icon;
              return (
                <li key={s.title} className="flex gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-50 text-[#D97706]">
                    <Icon size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {i + 1}. {s.title}
                    </p>
                    <p className="text-sm text-slate-500">{s.text}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:rounded-3xl">
          <h2 className="mb-4 text-base font-bold">Cancellation vs. Return</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl bg-slate-50 p-4">
              <p className="font-bold text-slate-900">Cancel</p>
              <p className="mt-1 text-sm text-slate-500">
                Available within 12 hours of placing an order. Submit your cancellation reason to Admin (auto-cancels after 12 hours with SMS if no action is taken).
              </p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-4">
              <p className="font-bold text-slate-900">Return</p>
              <p className="mt-1 text-sm text-slate-500">
                After the 12-hour cancel window closes, the Cancel button switches to Return Request automatically.
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-red-200 bg-white p-5 sm:rounded-3xl">
          <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-slate-900">
            <Ban size={18} className="text-red-500" /> Non-returnable items
          </h2>
          <ul className="space-y-2 text-sm text-slate-600">
            {notReturnable.map((item) => (
              <li key={item} className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-red-400" />
                {item}
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl bg-[#041E42] p-6 text-center text-white sm:rounded-3xl">
          <p className="text-base font-bold">Need to start a cancellation or return?</p>
          <div className="mt-4 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              to="/my-orders"
              className="rounded-full bg-[#FF9F0A] px-6 py-2.5 text-sm font-bold text-[#041E42] transition hover:bg-[#F59E0B]"
            >
              {t("myOrders")}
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

export default Returns;
