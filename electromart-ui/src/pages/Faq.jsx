import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, HelpCircle } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";

const faqs = [
  {
    category: "Order",
    items: [
      {
        q: "How do I place an order?",
        a: "Choose a product and click Add to Cart or Buy Now. From your cart, click Place Order, then fill in your delivery address and payment method.",
      },
      {
        q: "Where can I check my order status?",
        a: "Go to My Orders or Track Order to view live status updates and order history for any order.",
      },
      {
        q: "How do I cancel an order?",
        a: "Open My Orders within 12 hours of placing the order (before shipping) and click Cancel Order.",
      },
    ],
  },
  {
    category: "Payment",
    items: [
      {
        q: "Which payment methods are supported?",
        a: "Cash on Delivery (COD), UPI QR code, and Credit/Debit Card options are listed at checkout.",
      },
      {
        q: "When will I receive my refund?",
        a: "Once your return is approved and inspected, refunds are processed within 5 to 7 working days.",
      },
    ],
  },
  {
    category: "Delivery",
    items: [
      {
        q: "How long does delivery take?",
        a: "Standard delivery takes 3 to 5 working days. Entering a 6-digit pincode auto-fills your city during checkout.",
      },
      {
        q: "What are the delivery charges?",
        a: "Orders of ₹999 or above qualify for free delivery. A ₹49 delivery fee applies below ₹999.",
      },
    ],
  },
  {
    category: "Account",
    items: [
      {
        q: "How do I create an account?",
        a: "Enter your email on the Login page. New emails receive a 6-digit OTP to verify and set your name and password.",
      },
      {
        q: "How do I update my profile or address?",
        a: "Go to Account to update your name, email, language preference, or add, edit, and delete saved addresses.",
      },
    ],
  },
];

const Faq = () => {
  const { t } = useLanguage();
  const [openKey, setOpenKey] = useState(null);

  const toggle = (key) => setOpenKey((prev) => (prev === key ? null : key));

  return (
    <div className="min-h-screen bg-slate-50 pb-10 text-slate-900">
      <section className="bg-[#041E42] py-5 text-white">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
          <p className="mb-1 text-[11px] font-bold uppercase tracking-widest text-[#FF9F0A]">
            {t("faqHelp")}
          </p>
          <h1 className="text-2xl font-black tracking-tight sm:text-3xl">{t("faqTitle")}</h1>
          <p className="mt-1 text-sm text-slate-300">{t("faqSub")}</p>
        </div>
      </section>

      <div className="mx-auto max-w-[900px] space-y-5 px-4 py-6 sm:px-6">
        {faqs.map((group) => (
          <section key={group.category}>
            <h2 className="mb-2 text-sm font-bold uppercase tracking-wider text-slate-500">
              {group.category}
            </h2>
            <div className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white">
              {group.items.map((item, i) => {
                const key = `${group.category}-${i}`;
                const open = openKey === key;
                return (
                  <div key={key}>
                    <button
                      onClick={() => toggle(key)}
                      className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left transition hover:bg-slate-50 sm:px-5 sm:py-4"
                    >
                      <span className="flex items-center gap-3 text-sm font-bold text-slate-900 sm:text-base">
                        <HelpCircle size={18} className="shrink-0 text-[#FF9F0A]" />
                        {item.q}
                      </span>
                      <ChevronDown
                        size={18}
                        className={`shrink-0 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`}
                      />
                    </button>
                    {open && (
                      <p className="px-4 pb-4 pl-11 text-sm leading-relaxed text-slate-600 sm:px-5 sm:pl-12">
                        {item.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        ))}

        <section className="rounded-2xl bg-[#041E42] p-6 text-center text-white sm:rounded-3xl">
          <p className="text-base font-bold">Still have questions?</p>
          <Link
            to="/contact"
            className="mt-4 inline-block rounded-full bg-[#FF9F0A] px-6 py-2.5 text-sm font-bold text-[#041E42] transition hover:bg-[#F59E0B]"
          >
            {t("navContact")}
          </Link>
        </section>
      </div>
    </div>
  );
};

export default Faq;
