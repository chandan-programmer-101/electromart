import { Link } from "react-router-dom";
import { Truck, Clock, MapPin, ShieldCheck, Package, IndianRupee } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";

const shippingHighlights = [
  {
    icon: Truck,
    title: "Free Above ₹999",
    text: "Complimentary delivery on all electronics orders of ₹999 or more.",
  },
  {
    icon: Clock,
    title: "3 - 5 Working Days",
    text: "Fast standard nationwide doorstep delivery after dispatch.",
  },
  {
    icon: IndianRupee,
    title: "₹49 Flat Fee",
    text: "Nominal flat shipping charge applies only on orders below ₹999.",
  },
];

const shippingDetails = [
  {
    icon: Package,
    title: "1. Order Processing & Dispatch",
    body: "Confirmed orders are carefully packed in tamper-evident protective packaging and dispatched within 24 working hours. You can monitor every status stage (Placed, Packed, Shipped, Delivered) live inside My Orders or Track Order.",
  },
  {
    icon: MapPin,
    title: "2. Delivery Timeline & Pincode Check",
    body: "Most metro and Tier-1/Tier-2 pin codes receive delivery within 3 to 5 working days. You can verify estimated delivery and Cash on Delivery availability for your 6-digit pincode directly on any product page before checkout.",
  },
  {
    icon: Clock,
    title: "3. Order Cancellation Before Dispatch",
    body: "Need to change your mind? Orders can be cancelled within 12 hours of placement directly from My Orders before dispatch.",
  },
  {
    icon: ShieldCheck,
    title: "4. Safe Transit & Replacement",
    body: "All high-value electronics shipments are insured during transit. If a package arrives physically damaged or missing accessories, contact our team or submit a Return Request within 7 days of delivery.",
  },
];

const ShippingPolicy = () => {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-slate-50 pb-10 text-slate-900">
      <section className="bg-[#041E42] py-5 text-white">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
          <p className="mb-1 text-[11px] font-bold uppercase tracking-widest text-[#FF9F0A]">
            {t("faqHelp")}
          </p>
          <h1 className="text-2xl font-black tracking-tight sm:text-3xl">{t("shippingTitle")}</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-300">{t("shippingSub")}</p>
        </div>
      </section>

      <div className="mx-auto max-w-[900px] space-y-5 px-4 py-6 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-3">
          {shippingHighlights.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="rounded-2xl border border-slate-200 bg-white p-5">
                <Icon size={22} className="text-[#FF9F0A]" />
                <p className="mt-3 text-lg font-black text-[#041E42]">{item.title}</p>
                <p className="mt-1 text-sm text-slate-500">{item.text}</p>
              </div>
            );
          })}
        </div>

        <div className="space-y-4">
          {shippingDetails.map((section) => {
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
          <p className="text-base font-bold">Want to check your shipment status?</p>
          <div className="mt-4 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              to="/track-order"
              className="rounded-full bg-[#FF9F0A] px-6 py-2.5 text-sm font-bold text-[#041E42] transition hover:bg-[#F59E0B]"
            >
              Track Order
            </Link>
            <Link
              to="/returns"
              className="rounded-full border border-white/20 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-white/10"
            >
              {t("footerReturns")}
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

export default ShippingPolicy;
