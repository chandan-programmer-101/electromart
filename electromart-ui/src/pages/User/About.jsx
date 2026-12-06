import {
  Target,
  Heart,
  ShieldCheck,
  Zap,
  Users,
  Award,
  ShoppingBag,
} from "lucide-react";
import { Link } from "react-router-dom";
import Team from "../../components/Founder";
import { useLanguage } from "../../context/LanguageContext";

const stats = [
  { value: "2k+", label: "Happy Customers" },
  { value: "600+", label: "Products Available" },
  { value: "98%", label: "Positive Feedback" },
  { value: "24/7", label: "Expert Support" },
];

const values = [
  {
    icon: ShieldCheck,
    title: "Trust & Authenticity",
    text: "We strictly sell 100% genuine products sourced directly from authorized manufacturers. Your trust is our biggest asset.",
    color: "blue",
  },
  {
    icon: Heart,
    title: "Customer First",
    text: "From our seamless website design to our hassle-free return policies, everything we build is with the customer in mind.",
    color: "purple",
  },
  {
    icon: Zap,
    title: "Fast & Reliable",
    text: "We know you want your tech fast. Our optimized supply chain ensures quick dispatch and secure delivery to your doorstep.",
    color: "blue",
  },
];

const About = () => {
  const { t } = useLanguage();
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 selection:bg-amber-500/30">

      {/* COMPACT HEADER */}
      <section className="relative overflow-hidden pb-4 pt-8 lg:pt-10">
        <div className="pointer-events-none absolute left-1/2 top-0 h-[300px] w-[300px] -translate-x-1/2 rounded-full bg-[#FF9F0A]/15 blur-[120px]"></div>

        <div className="relative z-10 mx-auto max-w-[1400px] px-4 text-center sm:px-6">
          <h1 className="mb-3 text-3xl font-extrabold tracking-tight text-[#041E42] sm:text-4xl">
            {t("aboutTitle")}{" "}
            <span className="bg-gradient-to-r from-[#041E42] to-[#FF9F0A] bg-clip-text text-transparent">
              ElectroMart
            </span>
          </h1>
          <p className="mx-auto max-w-2xl text-base text-slate-600 sm:text-lg">
            {t("aboutSub")}
          </p>
        </div>
      </section>

      {/* STATS */}
      <section className="relative z-10 border-y border-slate-200 bg-white py-6 shadow-sm">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
          <div className="grid grid-cols-2 gap-6 text-center md:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="flex flex-col items-center justify-center">
                <span className="mb-1 text-3xl font-bold text-slate-900">{s.value}</span>
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 sm:text-sm">
                  {s.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* OUR STORY */}
      <section className="relative z-10 py-8 lg:py-10">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
          <div className="grid items-center gap-8 lg:grid-cols-2">

            <div className="flex flex-col items-start">
              <div className="mb-3 inline-flex items-center rounded-full bg-amber-50 px-4 py-1.5 text-xs font-bold tracking-wide text-[#D97706] sm:text-sm">
                Our Journey
              </div>
              <h2 className="mb-3 text-2xl font-bold text-[#041E42] sm:text-3xl">How It All Started</h2>
              <p className="mb-3 leading-relaxed text-slate-600">
                Founded in 2026, ElectroMart began with a simple vision: to make high-quality, cutting-edge electronics accessible to everyone. What started as a small online catalog has quickly grown into a comprehensive digital ecosystem for tech enthusiasts and everyday consumers alike.
              </p>
              <p className="leading-relaxed text-slate-600">
                We partner directly with the world's leading brands to ensure that every smartphone, laptop, and accessory you purchase is 100% genuine and backed by comprehensive warranties. Our team is passionate about tech and even more passionate about providing a seamless shopping experience.
              </p>
            </div>

            <div className="relative flex justify-center">
              <div className="absolute inset-0 rounded-3xl bg-gradient-to-r from-[#041E42] to-[#FF9F0A] opacity-10 blur-3xl"></div>
              <div className="relative z-10 w-full overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_8px_30px_rgb(0,0,0,0.06)]">
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex h-24 items-center justify-center rounded-lg border border-slate-100 bg-slate-50 transition-transform hover:scale-105">
                    <Target size={32} className="text-[#041E42] opacity-80" />
                  </div>
                  <div className="mt-6 flex h-24 items-center justify-center rounded-lg border border-slate-100 bg-slate-50 transition-transform hover:scale-105">
                    <Heart size={32} className="text-[#FF9F0A] opacity-90" />
                  </div>
                  <div className="-mt-6 flex h-24 items-center justify-center rounded-lg border border-slate-100 bg-slate-50 transition-transform hover:scale-105">
                    <Users size={32} className="text-[#041E42] opacity-80" />
                  </div>
                  <div className="flex h-24 items-center justify-center rounded-lg border border-slate-100 bg-slate-50 transition-transform hover:scale-105">
                    <Award size={32} className="text-[#FF9F0A] opacity-90" />
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* CORE VALUES */}
      <section className="relative z-10 border-t border-slate-200 bg-slate-100/50 py-8 lg:py-10">
        <div className="mx-auto max-w-[1400px] px-4 text-center sm:px-6">
          <h2 className="mb-2 text-2xl font-bold text-slate-900 sm:text-3xl">Our Core Values</h2>
          <p className="mx-auto mb-8 max-w-2xl text-sm text-slate-600 sm:text-base">
            These are the principles that guide our everyday decisions and ensure we deliver the best possible experience to our customers.
          </p>

          <div className="grid gap-6 text-left sm:grid-cols-2 lg:grid-cols-3">
            {values.map((v) => {
              const Icon = v.icon;
              const isPurple = v.color === "purple";
              return (
                <div
                  key={v.title}
                  className={`group rounded-2xl border border-slate-200 bg-white p-6 transition-all duration-300 hover:-translate-y-1 ${
                    isPurple
                      ? "hover:border-[#FF9F0A] hover:shadow-[0_8px_30px_rgba(255,159,10,0.12)]"
                      : "hover:border-[#041E42] hover:shadow-[0_8px_30px_rgba(4,30,66,0.1)]"
                  }`}
                >
                  <div
                    className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl transition-colors ${
                      isPurple
                        ? "bg-amber-50 text-[#D97706] group-hover:bg-[#FF9F0A] group-hover:text-[#041E42]"
                        : "bg-slate-100 text-[#041E42] group-hover:bg-[#041E42] group-hover:text-white"
                    }`}
                  >
                    <Icon size={24} />
                  </div>
                  <h3 className="mb-2 text-lg font-bold text-slate-900">{v.title}</h3>
                  <p className="text-sm leading-relaxed text-slate-600">{v.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <Team />

      {/* CTA */}
      <section className="relative z-10 py-8 lg:py-10">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
          <div className="relative overflow-hidden rounded-3xl border border-amber-200/70 bg-gradient-to-r from-[#041E42] to-[#0A2E5C] p-6 text-center text-white shadow-[0_8px_30px_rgb(0,0,0,0.08)] sm:p-10">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-[#FF9F0A]/25 via-transparent to-transparent"></div>

            <div className="relative z-10 mx-auto max-w-2xl">
              <h2 className="mb-2 text-2xl font-extrabold text-white sm:text-3xl">
                Ready to Upgrade Your Tech?
              </h2>
              <p className="mb-5 text-sm text-slate-300 sm:text-base">
                Explore our massive catalog of laptops, mobiles, audio devices, and more. The future is just a click away.
              </p>
              <Link
                to="/deals"
                className="inline-flex items-center gap-2 rounded-full bg-[#FF9F0A] px-6 py-3 text-sm font-bold text-[#041E42] shadow-[0_8px_20px_rgba(255,159,10,0.3)] transition-transform hover:scale-105 hover:bg-[#F59E0B]"
              >
                <ShoppingBag size={18} />
                Start Shopping Now
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default About;