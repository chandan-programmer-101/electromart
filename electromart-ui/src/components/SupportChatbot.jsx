import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Bot,
  X,
  Send,
  Sparkles,
  RotateCcw,
  Star,
  ArrowUpRight,
  MessageSquareHeart,
} from "lucide-react";
import api from "../api/axios";
import { formatPrice } from "../data/products";

const QUICK_PROMPTS = [
  "Where is my order?",
  "How to cancel or return?",
  "Best phone under ₹20,000",
  "Check delivery 421004",
  "Payment & EMI offers",
];

const INITIAL_MESSAGE = {
  id: "welcome",
  role: "assistant",
  text: "Hi! I'm **ElectroMart AI Support**. Ask me any question — order tracking, cancellations, returns, pincode delivery, warranty, or finding the best tech in your budget!",
  products: [],
  actions: [],
};

let msgSeq = 1;
const nextId = (prefix) => `${prefix}-${msgSeq++}`;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const renderFormattedText = (text = "") =>
  text.split("\n").map((line, lineIdx) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return (
      <p key={lineIdx} className={lineIdx > 0 ? "mt-1.5" : ""}>
        {parts.map((part, idx) =>
          part.startsWith("**") && part.endsWith("**") ? (
            <strong key={idx} className="font-bold text-slate-950">
              {part.slice(2, -2)}
            </strong>
          ) : (
            <span key={idx}>{part}</span>
          )
        )}
      </p>
    );
  });

const SupportChatbot = () => {
  const { pathname } = useLocation();
  const isProductPage = pathname.startsWith("/product/");
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    const openHandler = () => setOpen(true);
    window.addEventListener("electromart:open-support", openHandler);
    return () => window.removeEventListener("electromart:open-support", openHandler);
  }, []);

  useEffect(() => {
    if (open) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, open, loading]);

  const sendMessage = async (rawText) => {
    const text = String(rawText ?? input).trim();
    if (!text || loading) return;

    const userMsg = {
      id: nextId("u"),
      role: "user",
      text,
      products: [],
      actions: [],
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);

    try {
      const historyPayload = nextMessages.slice(-6).map((m) => ({
        role: m.role,
        text: m.text,
      }));
      const [{ data }] = await Promise.all([
        api.post("/api/support/chat", {
          message: text,
          history: historyPayload,
        }),
        sleep(2000),
      ]);

      setMessages((prev) => [
        ...prev,
        {
          id: nextId("a"),
          role: "assistant",
          text: data.reply || "Sorry, I couldn't process that right now.",
          products: Array.isArray(data.products) ? data.products : [],
          actions: Array.isArray(data.actions) ? data.actions : [],
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: nextId("e"),
          role: "assistant",
          text: "I'm having trouble connecting right now. Please try again in a moment or visit the Contact Us page.",
          products: [],
          actions: [{ label: "Contact Us", to: "/contact" }],
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage();
  };

  const resetChat = () => {
    setMessages([INITIAL_MESSAGE]);
    setInput("");
  };

  return (
    <div
      className={`fixed right-3 z-50 sm:bottom-6 sm:right-6 ${
        isProductPage ? "bottom-20" : "bottom-4"
      }`}
    >
      {open && (
        <div className="mb-3 flex h-[68vh] max-h-[540px] w-[calc(100vw-1.5rem)] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_20px_60px_-15px_rgba(11,17,32,0.35)] sm:h-[72vh] sm:max-h-[560px] sm:w-[390px]">
          {/* Header */}
          <div className="flex items-center justify-between bg-[#041E42] px-4 py-3.5 text-white">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FF9F0A] to-[#EA580C] text-[#041E42] shadow-md">
                <Bot size={19} />
              </div>
              <div>
                <p className="flex items-center gap-1.5 text-sm font-bold leading-tight">
                  Electro<span className="text-[#FF9F0A]">Mart</span> AI
                  <Sparkles size={13} className="text-[#FF9F0A]" />
                </p>
                <p className="flex items-center gap-1.5 text-[11px] text-slate-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  Instant Support · 24/7
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={resetChat}
                title="Reset chat"
                aria-label="Reset chat"
                className="cursor-pointer rounded-full p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <RotateCcw size={16} />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                title="Close chat"
                aria-label="Close chat"
                className="cursor-pointer rounded-full p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 px-3.5 py-3.5">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-sm sm:text-[13px] ${
                    m.role === "user"
                      ? "rounded-br-sm bg-gradient-to-r from-[#041E42] to-[#0A2E5C] text-white"
                      : "rounded-bl-sm border border-slate-200/80 bg-white text-slate-700"
                  }`}
                >
                  {m.role === "user" ? m.text : renderFormattedText(m.text)}
                </div>

                {/* Product Recommendations */}
                {m.products?.length > 0 && (
                  <div className="mt-2 w-[92%] space-y-2">
                    {m.products.map((p) => (
                      <Link
                        key={p.id}
                        to={`/product/${p.id}`}
                        className="flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-white p-2.5 shadow-sm transition hover:border-[#FF9F0A] hover:shadow-md"
                      >
                        <img
                          src={p.image}
                          alt={p.name}
                          className="h-12 w-12 shrink-0 rounded-xl bg-slate-50 object-contain p-1"
                          onError={(e) => {
                            e.currentTarget.style.display = "none";
                          }}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold text-[#041E42]">{p.name}</p>
                          <div className="mt-0.5 flex items-center gap-2">
                            <span className="text-xs font-black text-[#D97706]">
                              {formatPrice(p.price)}
                            </span>
                            {p.rating > 0 && (
                              <span className="inline-flex items-center gap-0.5 rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                {p.rating} <Star size={9} fill="currentColor" />
                              </span>
                            )}
                          </div>
                          {p.specsSummary && (
                            <p className="mt-0.5 truncate text-[10px] text-slate-500">
                              {p.specsSummary}
                            </p>
                          )}
                        </div>
                        <ArrowUpRight size={15} className="shrink-0 text-slate-400" />
                      </Link>
                    ))}
                  </div>
                )}

                {/* Quick Action Links */}
                {m.actions?.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {m.actions.map((act) => (
                      <Link
                        key={`${act.to}-${act.label}`}
                        to={act.to}
                        className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-[11px] font-bold text-[#041E42] transition hover:bg-[#041E42] hover:text-white"
                      >
                        {act.label} <ArrowUpRight size={12} />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex items-start">
                <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-4 py-3 shadow-sm">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.2s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.1s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400" />
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Quick Suggestion Chips */}
          <div className="flex gap-1.5 overflow-x-auto border-t border-slate-100 bg-white px-3 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={loading}
                onClick={() => sendMessage(q)}
                className="shrink-0 cursor-pointer rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 transition hover:border-[#FF9F0A] hover:bg-amber-50 hover:text-[#041E42]"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-slate-200 bg-white px-3 py-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask any question..."
              className="min-w-0 flex-1 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-xs outline-none transition focus:border-[#041E42] focus:bg-white sm:text-sm"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-gradient-to-r from-[#041E42] to-[#FF9F0A] text-white shadow-sm transition hover:opacity-95 disabled:opacity-45"
            >
              <Send size={15} />
            </button>
          </form>
        </div>
      )}

      {/* Floating Circle Toggle Button */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          title={open ? "Close AI Support" : "AI Support"}
          aria-label={open ? "Close AI Support" : "Open AI Support"}
          className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border-2 border-[#FF9F0A]/70 bg-gradient-to-br from-[#041E42] via-[#0A2E5C] to-[#041E42] text-[#FF9F0A] shadow-[0_10px_30px_rgba(4,30,66,0.45)] transition-all hover:scale-105 hover:border-[#FF9F0A] hover:shadow-[0_14px_36px_rgba(255,159,10,0.4)] active:scale-95 sm:h-14 sm:w-14"
        >
          {open ? (
            <X size={20} className="sm:h-6 sm:w-6" />
          ) : (
            <MessageSquareHeart size={20} className="sm:h-6 sm:w-6" />
          )}
        </button>
      </div>
    </div>
  );
};

export default SupportChatbot;
