import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Package,
  ChevronDown,
  ChevronUp,
  XCircle,
  RotateCcw,
  Clock,
} from "lucide-react";
import api from "../api/axios";
import { formatPrice } from "../data/products";
import { statusClass } from "../utils/orderStatus";
import LoadingSpinner from "./LoadingSpinner";
import { useLanguage } from "../context/LanguageContext";

const HOUR = 60 * 60 * 1000;
const CANCEL_WINDOW = 12 * HOUR;
const REFRESH_MS = 15000;

const CANCEL_PRESETS = [
  "Ordered by mistake",
  "Found a better price",
  "Delivery taking too long",
  "Wrong item or address",
];

const formatCountdown = (ms) => {
  const safe = Math.max(ms, 0);
  const totalMins = Math.floor(safe / 60000);
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
};

const TIMELINE = [
  { key: "placed", labelKey: "orderPlaced" },
  { key: "packed", labelKey: "packed" },
  { key: "shipped", labelKey: "shipped" },
  { key: "out_for_delivery", labelKey: "outDelivery" },
  { key: "delivered", labelKey: "delivered" },
];

const formatDateTime = (iso) =>
  new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

const MyOrders = () => {
  const { t } = useLanguage();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [msg, setMsg] = useState({ text: "", ok: true });
  const [now, setNow] = useState(() => Date.now());
  const [cancelModalOrderId, setCancelModalOrderId] = useState(null);
  const [cancelReason, setCancelReason] = useState("");
  const [reasonError, setReasonError] = useState("");

  const load = useCallback(() => {
    api
      .get("/api/orders/mine")
      .then(({ data }) => setOrders(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
    const poll = setInterval(load, REFRESH_MS);
    const tick = setInterval(() => setNow(Date.now()), 30000);
    window.addEventListener("focus", load);
    return () => {
      clearInterval(poll);
      clearInterval(tick);
      window.removeEventListener("focus", load);
    };
  }, [load]);

  useEffect(() => {
    if (!msg.text) return undefined;
    const timer = setTimeout(() => setMsg({ text: "", ok: true }), 5000);
    return () => clearTimeout(timer);
  }, [msg.text]);

  const getInfo = (order) => {
    const elapsed = now - new Date(order.placedAt).getTime();
    const closed = ["cancelled", "return_requested", "returned"].includes(order.status);
    const isCancelRequested = order.status === "cancel_requested";
    const autoTarget = order.cancelAutoAt
      ? new Date(order.cancelAutoAt).getTime()
      : new Date(order.cancelRequestedAt || order.placedAt).getTime() + CANCEL_WINDOW;
    return {
      elapsed,
      canCancel: !closed && !isCancelRequested && !order.cancelRejectedReason && elapsed < CANCEL_WINDOW,
      canReturn: !closed && !isCancelRequested && elapsed >= CANCEL_WINDOW,
      cancelLeft: CANCEL_WINDOW - elapsed,
      autoCancelLeft: autoTarget - now,
    };
  };

  const historyFor = (order, key) =>
    [...order.statusHistory].reverse().find((h) => h.status === key);

  const openCancelPrompt = (order) => {
    setOpenId(order.id);
    setCancelModalOrderId(order.id);
    setCancelReason("");
    setReasonError("");
    setMsg({ text: "", ok: true });
  };

  const submitCancelRequest = async (order) => {
    const trimmed = cancelReason.trim();
    if (trimmed.length < 3) {
      setReasonError(t("cancelReasonRequired"));
      return;
    }
    setBusyId(order.id);
    setReasonError("");
    setMsg({ text: "", ok: true });
    try {
      await api.patch(`/api/orders/${order.id}/cancel`, { reason: trimmed });
      setCancelModalOrderId(null);
      setCancelReason("");
      setMsg({ text: t("cancelDone"), ok: true });
      load();
    } catch (err) {
      setReasonError(err.response?.data?.message || "Failed to send cancel request");
    } finally {
      setBusyId(null);
    }
  };

  const runReturnAction = async (order) => {
    if (!window.confirm(t("returnConfirm"))) return;
    setBusyId(order.id);
    setMsg({ text: "", ok: true });
    try {
      await api.patch(`/api/orders/${order.id}/return`);
      setMsg({ text: t("returnDone"), ok: true });
      load();
    } catch (err) {
      setMsg({ text: err.response?.data?.message || "Action failed", ok: false });
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return <LoadingSpinner label={t("loadingOrders")} className="py-16" />;
  }

  if (orders.length === 0) {
    return (
      <div className="text-center">
        <p className="text-sm text-slate-500">{t("noOrders")}</p>
        <Link
          to="/"
          className="mt-3 inline-block rounded-full bg-[#041E42] px-5 py-2 text-sm font-bold text-white hover:bg-[#0A2E5C]"
        >
          {t("shopNow")}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-3 sm:space-y-4">
      {msg.text && (
        <p
          className={`animate-[pulse_0.75s_ease-in-out_3] rounded-xl border px-3.5 py-2.5 text-sm font-medium shadow-sm transition-all ${
            msg.ok
              ? "border-green-300 bg-green-50 text-green-700"
              : "border-red-300 bg-red-50 text-red-600"
          }`}
        >
          {msg.text}
        </p>
      )}

      {orders.map((order) => {
        const info = getInfo(order);
        const isOpen = openId === order.id;
        const latest = order.statusHistory[order.statusHistory.length - 1];
        const latestNote = latest?.note
          ? latest.note
              .replace(/\s*approved by admin/gi, " approved")
              .replace(/\s*rejected by admin/gi, " rejected")
              .replace(/\s*by admin/gi, "")
              .trim()
          : "";

        return (
          <div key={order.id} className="rounded-2xl border border-slate-200 bg-white">
            <button
              onClick={() => setOpenId(isOpen ? null : order.id)}
              className="w-full p-3 text-left sm:p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span
                    className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${statusClass(
                      order.status
                    )}`}
                  >
                    {t(order.status)}
                  </span>
                  {latestNote && order.status !== "cancelled" && (
                    <p className="mt-1 text-xs text-slate-600">
                      {latestNote} · {formatDateTime(latest.at)}
                    </p>
                  )}
                  <p className="mt-1 text-[11px] font-bold uppercase tracking-wider text-[#D97706] sm:text-xs">
                    {t("orderWord")} {order.orderNumber}
                  </p>
                  <p className="text-xs text-slate-500 sm:text-sm">
                    {t("placedOn")} {formatDateTime(order.placedAt)}
                  </p>
                </div>
                {isOpen ? (
                  <ChevronUp size={16} className="mt-1 shrink-0 text-slate-400" />
                ) : (
                  <ChevronDown size={16} className="mt-1 shrink-0 text-slate-400" />
                )}
              </div>

              <div className="mt-2 space-y-2 sm:mt-3">
                {order.items.map((it, i) => (
                  <div key={i} className="flex items-center gap-2 sm:gap-3">
                    <img
                      src={it.image}
                      alt={it.name}
                      className="h-10 w-10 shrink-0 rounded-lg bg-slate-50 object-contain p-1 sm:h-12 sm:w-12"
                      onError={(e) => {
                        e.target.style.display = "none";
                      }}
                    />
                    <div className="min-w-0 flex-1 text-sm">
                      <p className="truncate font-medium text-slate-900">{it.name}</p>
                      <p className="text-xs text-slate-500">
                        {t("qtyLabel")}: {it.qty}
                      </p>
                    </div>
                    <p className="shrink-0 text-sm font-bold">{formatPrice(it.price * it.qty)}</p>
                  </div>
                ))}
              </div>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 sm:mt-3">
                <p className="text-xs text-slate-500 sm:text-sm">
                  {t("total")}{" "}
                  <span className="font-black text-slate-900">{formatPrice(order.total)}</span>
                  {" · "}
                  {order.payment === "cod" ? t("cod") : order.payment.toUpperCase()}
                </p>

                {!isOpen && info.canCancel && (
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(e) => {
                      e.stopPropagation();
                      openCancelPrompt(order);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.stopPropagation();
                        openCancelPrompt(order);
                      }
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-red-600 transition hover:bg-red-100"
                  >
                    <XCircle size={13} /> {t("cancelOrder")}
                  </span>
                )}

                {!isOpen && info.canReturn && (
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(e) => {
                      e.stopPropagation();
                      runReturnAction(order);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.stopPropagation();
                        runReturnAction(order);
                      }
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-orange-300 bg-orange-50 px-3 py-1 text-xs font-bold text-orange-600 transition hover:bg-orange-100"
                  >
                    <RotateCcw size={13} /> {t("returnRequest")}
                  </span>
                )}
              </div>
            </button>

            {isOpen && (
              <div className="border-t border-slate-100 bg-slate-50 p-3 sm:p-4">
                {order.status === "cancelled" && (
                  <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    <p className="font-bold">{t("cancelledMsg")}</p>
                    {order.cancelledAt && (
                      <p className="text-xs">
                        {t("cancelledOn")}: {formatDateTime(order.cancelledAt)}
                      </p>
                    )}
                  </div>
                )}

                {order.status === "cancel_requested" && (
                  <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-bold">{t("cancelRequestedMsg")}</p>
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                        <Clock size={12} /> {t("autoCancelsIn")}: {formatCountdown(info.autoCancelLeft)}
                      </span>
                    </div>
                    {order.cancelReason && (
                      <p className="mt-1 text-xs">
                        <strong>{t("reasonLabel")}:</strong> {order.cancelReason}
                      </p>
                    )}
                    <p className="mt-1.5 text-xs text-amber-700">{t("cancelAutoNotice")}</p>
                  </div>
                )}

                {order.cancelRejectedReason && order.status !== "cancelled" && order.status !== "cancel_requested" && (
                  <div className="mb-3 rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-700">
                    <strong>Note:</strong> {order.cancelRejectedReason}
                  </div>
                )}

                {order.status !== "cancelled" && (
                  <>
                    <p className="mb-2 text-sm font-bold text-slate-900">{t("orderStatus")}</p>
                    <ol className="space-y-2">
                      {TIMELINE.map((step) => {
                        const h = historyFor(order, step.key);
                        const done = step.key === "placed" || !!h;
                        return (
                          <li key={step.key} className="flex items-center gap-3">
                            <span
                              className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                                done ? "bg-[#041E42]" : "bg-slate-300"
                              }`}
                            />
                            <span
                              className={`text-sm ${
                                done ? "font-bold text-slate-900" : "text-slate-400"
                              }`}
                            >
                              {t(step.labelKey)}
                            </span>
                            {h && (
                              <span className="ml-auto text-xs text-slate-500">
                                {formatDateTime(h.at)}
                              </span>
                            )}
                          </li>
                        );
                      })}
                    </ol>
                  </>
                )}

                {order.status === "return_requested" && (
                  <p className="mt-3 rounded-xl border border-orange-200 bg-orange-50 p-2.5 text-xs text-orange-700 sm:text-sm">
                    {t("returnReceivedMsg")}
                  </p>
                )}

                {order.status === "returned" && (
                  <p className="mt-3 rounded-xl border border-orange-200 bg-orange-50 p-2.5 text-xs text-orange-700 sm:text-sm">
                    {t("returnedMsg")}
                  </p>
                )}

                {info.canCancel && (
                  <div className="mt-3">
                    {cancelModalOrderId === order.id ? (
                      <div className="rounded-xl border border-red-200 bg-white p-3.5 shadow-sm">
                        <p className="text-sm font-bold text-slate-900">
                          {t("cancelReasonTitle")}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {CANCEL_PRESETS.map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => {
                                setCancelReason(preset);
                                setReasonError("");
                              }}
                              className={`cursor-pointer rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                                cancelReason === preset
                                  ? "border-[#041E42] bg-amber-50 text-[#041E42]"
                                  : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300"
                              }`}
                            >
                              {preset}
                            </button>
                          ))}
                        </div>

                        <textarea
                          rows={2}
                          value={cancelReason}
                          onChange={(e) => {
                            setCancelReason(e.target.value);
                            setReasonError("");
                          }}
                          placeholder={t("cancelReasonPlaceholder")}
                          className="mt-2.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#041E42]"
                        />

                        {reasonError && (
                          <p className="mt-1 text-xs font-medium text-red-600">{reasonError}</p>
                        )}

                        <div className="mt-2.5 flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={busyId === order.id}
                            onClick={() => submitCancelRequest(order)}
                            className="cursor-pointer rounded-full bg-red-500 px-4 py-1.5 text-xs font-bold text-white transition hover:bg-red-600 disabled:bg-red-300 sm:text-sm"
                          >
                            {busyId === order.id ? "..." : t("submitCancelRequest")}
                          </button>
                          <button
                            type="button"
                            disabled={busyId === order.id}
                            onClick={() => {
                              setCancelModalOrderId(null);
                              setReasonError("");
                            }}
                            className="cursor-pointer rounded-full border border-slate-200 px-4 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-100 sm:text-sm"
                          >
                            {t("cancel")}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                        <button
                          type="button"
                          disabled={busyId === order.id}
                          onClick={() => openCancelPrompt(order)}
                          className="flex cursor-pointer items-center gap-2 rounded-full bg-red-500 px-3.5 py-1.5 text-sm font-bold text-white transition hover:bg-red-600 disabled:bg-red-300 sm:px-4 sm:py-2"
                        >
                          <XCircle size={15} /> {t("cancelOrder")}
                        </button>
                        <span className="text-xs text-slate-500">
                          {t("cancelLeft")}: {formatCountdown(info.cancelLeft)}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {info.canReturn && (
                  <div className="mt-3">
                    <button
                      type="button"
                      disabled={busyId === order.id}
                      onClick={() => runReturnAction(order)}
                      className="flex cursor-pointer items-center gap-2 rounded-full border border-orange-400 px-3.5 py-1.5 text-sm font-bold text-orange-600 transition hover:bg-orange-50 disabled:opacity-50 sm:px-4 sm:py-2"
                    >
                      <RotateCcw size={15} /> {t("returnRequest")}
                    </button>
                  </div>
                )}

                {!info.canCancel &&
                  !info.canReturn &&
                  order.status !== "cancel_requested" &&
                  order.status !== "cancelled" &&
                  order.status !== "return_requested" &&
                  order.status !== "returned" && (
                    <p className="mt-3 text-xs text-slate-400">{t("noAction")}</p>
                  )}

                {order.status !== "cancelled" && (
                  <p className="mt-3 flex items-start gap-2 text-[11px] text-slate-400 sm:text-xs">
                    <Package size={13} className="mt-0.5 shrink-0" />
                    {t("cancelNote")}
                  </p>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default MyOrders;
