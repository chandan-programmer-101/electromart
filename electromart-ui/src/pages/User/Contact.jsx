import { useEffect, useState } from "react";
import {
  Mail,
  Phone,
  MapPin,
  Send,
  MessageSquare,
  MessageCircle,
  CheckCircle2,
  Loader2,
  Lock,
} from "lucide-react";
import api from "../../api/axios";
import { getUser } from "../../utils/auth";
import { useLanguage } from "../../context/LanguageContext";

const COMPANY_EMAIL = "electromart607@gmail.com";

const Contact = () => {
  const { t } = useLanguage();
  const [form, setForm] = useState(() => {
    const user = getUser();
    return {
      name: user?.name && !user.name.includes("@") ? user.name : "",
      email: COMPANY_EMAIL,
      subject: "",
      message: "",
    };
  });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!sent) return undefined;
    const timer = setTimeout(() => setSent(false), 5000);
    return () => clearTimeout(timer);
  }, [sent]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    setError("");
    setSent(false);
    try {
      const user = getUser();
      await api.post("/api/support/contact", {
        ...form,
        email: COMPANY_EMAIL,
        senderEmail: user?.email || "",
      });
      setSent(true);
      setForm((prev) => ({ ...prev, email: COMPANY_EMAIL, subject: "", message: "" }));
    } catch (err) {
      setError(err.response?.data?.message || "Failed to send message. Please try again.");
    } finally {
      setSending(false);
    }
  };
  return (
    <div className="min-h-screen bg-slate-50 pb-10 text-slate-900 selection:bg-blue-500/30">

      {/* COMPACT HEADER */}
      <section className="relative overflow-hidden pb-4 pt-6 lg:pt-8">
        <div className="pointer-events-none absolute right-1/4 top-0 h-[300px] w-[300px] -translate-y-1/4 rounded-full bg-[#FF9F0A]/15 blur-[120px]"></div>
        <div className="pointer-events-none absolute left-1/4 top-1/4 h-[200px] w-[200px] rounded-full bg-[#041E42]/15 blur-[100px]"></div>

        <div className="relative z-10 mx-auto max-w-[1400px] px-4 text-center sm:px-6">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-4 py-1.5 text-xs font-semibold tracking-wide text-[#D97706] backdrop-blur-md sm:text-sm">
            <MessageSquare size={14} />
            {t("contactBadge")}
          </div>
          <h1 className="mb-2 text-3xl font-black tracking-tight text-[#041E42] sm:text-4xl">
            {t("contactTitlePrefix")}{" "}
            <span className="bg-gradient-to-r from-[#041E42] via-[#D97706] to-[#FF9F0A] bg-clip-text text-transparent drop-shadow-sm">
              {t("contactTitleHighlight")}
            </span>
          </h1>
          <p className="mx-auto max-w-2xl text-base font-light leading-snug text-slate-600 sm:text-lg">
            Have a question about a product, need help with an order, or just want to say hi? Drop us a message and our team will get back to you instantly.
          </p>
        </div>
      </section>

      {/* CONTACT SECTION */}
      <section className="relative z-10 pt-6">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <div className="grid items-start gap-6 lg:grid-cols-5 lg:gap-8">

            {/* LEFT: INFO CARDS */}
            <div className="flex flex-col gap-4 lg:col-span-2">

              {/* Location */}
              <div className="group relative rounded-3xl border border-slate-200 bg-white/80 p-6 backdrop-blur-md transition-all duration-300 hover:border-[#041E42] hover:shadow-[0_8px_30px_rgba(4,30,66,0.1)]">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-slate-100 text-[#041E42] transition-colors group-hover:bg-[#041E42] group-hover:text-[#FF9F0A]">
                  <MapPin size={24} />
                </div>
                <h3 className="mb-1 text-lg font-bold tracking-tight text-slate-900">Visit Our Store</h3>
                <p className="font-light leading-relaxed text-slate-600">
                  ElectroMart HQ<br />
                  Shop 14, Ground Floor, Sector 17, Vashi<br />
                  Navi Mumbai, Maharashtra 400703
                </p>
              </div>

              {/* Phone & WhatsApp */}
              <div className="group relative rounded-3xl border border-slate-200 bg-white/80 p-6 backdrop-blur-md transition-all duration-300 hover:border-[#FF9F0A] hover:shadow-[0_8px_30px_rgba(255,159,10,0.14)]">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-200 bg-amber-50 text-[#D97706] transition-colors group-hover:bg-[#FF9F0A] group-hover:text-[#041E42]">
                  <Phone size={24} />
                </div>
                <h3 className="mb-1 text-lg font-bold tracking-tight text-slate-900">Call & WhatsApp Us</h3>
                <p className="mb-2 font-light leading-relaxed text-slate-600">Mon–Sat from 9am to 8pm.</p>
                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href="tel:+919284573642"
                    className="inline-flex items-center gap-1.5 text-base font-bold text-slate-900 transition-colors hover:text-[#D97706]"
                  >
                    +91 9284573642
                  </a>
                  <a
                    href="https://wa.me/919284573642?text=Hi%20ElectroMart%2C%20I%20would%20like%20help%20with%20an%20inquiry."
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700"
                  >
                    <MessageCircle size={14} /> WhatsApp Us
                  </a>
                </div>
              </div>

              {/* Email & AI Support */}
              <div className="group relative rounded-3xl border border-slate-200 bg-white/80 p-6 backdrop-blur-md transition-all duration-300 hover:border-[#041E42] hover:shadow-[0_8px_30px_rgba(4,30,66,0.1)]">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-slate-100 text-[#041E42] transition-colors group-hover:bg-[#041E42] group-hover:text-[#FF9F0A]">
                  <Mail size={24} />
                </div>
                <h3 className="mb-1 text-lg font-bold tracking-tight text-slate-900">Email & Chat Support</h3>
                <p className="mb-2 font-light leading-relaxed text-slate-600">We're here to help 24/7.</p>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => window.dispatchEvent(new CustomEvent("electromart:open-support"))}
                    className="cursor-pointer rounded-full bg-[#041E42] px-4 py-1.5 text-xs font-bold text-[#FF9F0A] transition hover:bg-[#0A2E5C]"
                  >
                    Open AI Chat Support
                  </button>
                  <a href="mailto:electromart607@gmail.com" className="text-sm font-medium text-slate-900 transition-colors hover:text-[#D97706]">
                    electromart607@gmail.com
                  </a>
                </div>
              </div>
            </div>

            {/* RIGHT: FORM */}
            <div className="lg:col-span-3">
              <div className="relative rounded-[2rem] border border-slate-200 bg-white/80 p-6 shadow-[0_8px_40px_rgba(0,0,0,0.06)] backdrop-blur-2xl sm:p-8">
                <div className="pointer-events-none absolute inset-0 rounded-[2rem] bg-gradient-to-tr from-[#041E42]/5 to-[#FF9F0A]/5"></div>

                <div className="relative z-10">
                  <h2 className="mb-5 text-2xl font-bold text-[#041E42]">{t("contactFormTitle")}</h2>

                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <label htmlFor="name" className="ml-1 text-sm font-semibold text-slate-700">{t("fullName")}</label>
                        <input
                          type="text"
                          id="name"
                          required
                          value={form.name}
                          onChange={(e) => { setForm({ ...form, name: e.target.value }); setSent(false); }}
                          placeholder="John Doe"
                          className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-5 py-3 text-slate-900 placeholder-slate-400 outline-none transition-all focus:border-[#041E42] focus:bg-white focus:ring-4 focus:ring-amber-500/15"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label htmlFor="email" className="ml-1 text-sm font-semibold text-slate-700">{t("email")}</label>
                        <div className="relative">
                          <input
                            type="email"
                            id="email"
                            value={COMPANY_EMAIL}
                            readOnly
                            aria-readonly="true"
                            tabIndex={-1}
                            title="Company email cannot be changed"
                            className="w-full cursor-not-allowed select-none rounded-2xl border border-slate-200 bg-slate-100 px-5 py-3 pr-10 font-medium text-slate-600 outline-none"
                          />
                          <Lock
                            size={15}
                            className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="subject" className="ml-1 text-sm font-semibold text-slate-700">Subject</label>
                      <input
                        type="text"
                        id="subject"
                        required
                        value={form.subject}
                        onChange={(e) => { setForm({ ...form, subject: e.target.value }); setSent(false); }}
                        placeholder="How can we help you?"
                        className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-5 py-3 text-slate-900 placeholder-slate-400 outline-none transition-all focus:border-[#041E42] focus:bg-white focus:ring-4 focus:ring-amber-500/15"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="message" className="ml-1 text-sm font-semibold text-slate-700">Message</label>
                      <textarea
                        id="message"
                        rows="4"
                        required
                        value={form.message}
                        onChange={(e) => { setForm({ ...form, message: e.target.value }); setSent(false); }}
                        placeholder="Write your message here..."
                        className="w-full resize-none rounded-2xl border border-slate-200 bg-slate-50 px-5 py-3 text-slate-900 placeholder-slate-400 outline-none transition-all focus:border-[#041E42] focus:bg-white focus:ring-4 focus:ring-amber-500/15"
                      ></textarea>
                    </div>

                    {error && (
                      <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
                        {error}
                      </p>
                    )}

                    {sent && (
                      <p className="flex animate-[pulse_0.75s_ease-in-out_3] items-center gap-2 rounded-2xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-700">
                        <CheckCircle2 size={18} /> {t("contactSentMsg")}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={sending}
                      className="group mt-2 flex w-full cursor-pointer items-center justify-center gap-3 rounded-full bg-[#041E42] px-8 py-4 text-base font-bold text-white transition-all hover:-translate-y-0.5 hover:bg-[#0A2E5C] hover:shadow-[0_8px_20px_rgba(4,30,66,0.25)] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {sending ? (
                        <Loader2 size={18} className="animate-spin" />
                      ) : (
                        <Send size={18} className="transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
                      )}
                      {sending ? "Sending..." : t("sendMessageBtn")}
                    </button>
                  </form>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>
    </div>
  );
};

export default Contact;