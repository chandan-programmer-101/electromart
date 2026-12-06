import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search, Package, Truck, CheckCircle2, MapPin } from "lucide-react";
import api from "../../api/axios";
import { formatPrice } from "../../data/products";
import { isLoggedIn } from "../../utils/auth";
import { useLanguage } from "../../context/LanguageContext";
import { STATUS_LABELS, statusClass } from "../../utils/orderStatus";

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

const TrackOrder = () => {
  const { t } = useLanguage();
  const [searchParams] = useSearchParams();
  const initialId = (searchParams.get("id") || "").trim().toUpperCase();
  const [orderId, setOrderId] = useState(initialId);
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(Boolean(initialId));
  const [error, setError] = useState("");

  const fetchOrder = async (rawId) => {
    const id = rawId.trim().toUpperCase();
    if (!id) {
      setError("Please enter an Order ID");
      setOrder(null);
      return;
    }
    if (!isLoggedIn()) {
      setError("Please log in to track your order.");
      setOrder(null);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const { data } = await api.get(`/api/orders/track/${encodeURIComponent(id)}`);
      setOrder(data);
    } catch (err) {
      setOrder(null);
      setError(
        err.response?.data?.message || "Order not found. Please check your Order ID and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleTrack = (e) => {
    e.preventDefault();
    fetchOrder(orderId);
  };

  useEffect(() => {
    if (!initialId || !isLoggedIn()) return;
    let active = true;
    api
      .get(`/api/orders/track/${encodeURIComponent(initialId)}`)
      .then(({ data }) => {
        if (active) setOrder(data);
      })
      .catch((err) => {
        if (active) {
          setOrder(null);
          setError(
            err.response?.data?.message || "Order not found. Please check your Order ID and try again."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [initialId]);

  const firstItem = order?.items?.[0];
  const extraCount = order ? Math.max(order.items.length - 1, 0) : 0;
  const historyFor = (key) =>
    [...(order?.statusHistory || [])].reverse().find((h) => h.status === key);

  return (
    <div className="min-h-screen bg-slate-50 pb-10 text-slate-900">
      <section className="bg-[#041E42] py-5 text-white">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
          <p className="mb-1 text-[11px] font-bold uppercase tracking-widest text-[#FF9F0A]">
            {t("ordersLabel")}
          </p>
          <h1 className="text-2xl font-black tracking-tight sm:text-3xl">{t("trackTitle")}</h1>
          <p className="mt-1 max-w-xl text-sm text-slate-300">{t("trackSub")}</p>
        </div>
      </section>

      <div className="mx-auto max-w-[900px] px-4 py-6 sm:px-6">
        <form
          onSubmit={handleTrack}
          className="flex h-12 items-center overflow-hidden rounded-full border border-slate-200 bg-white shadow-sm sm:h-14"
        >
          <Package size={18} className="ml-4 shrink-0 text-slate-400 sm:ml-5" />
          <input
            type="text"
            value={orderId}
            onChange={(e) => setOrderId(e.target.value)}
            placeholder="Order ID (e.g. EM123456)"
            className="h-full min-w-0 flex-1 bg-transparent px-3 text-sm uppercase outline-none placeholder:normal-case placeholder:text-slate-400 sm:px-4"
          />
          <button
            type="submit"
            disabled={loading}
            className="mr-1.5 flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#041E42] px-4 text-xs font-bold text-white transition hover:bg-[#0A2E5C] disabled:opacity-50 sm:h-11 sm:gap-2 sm:px-6 sm:text-sm"
          >
            <Search size={15} />
            {loading ? t("trackChecking") : t("trackBtn")}
          </button>
        </form>

        {!isLoggedIn() && (
          <p className="mt-4 text-center text-sm text-slate-500">
            Please{" "}
            <Link to="/login" state={{ from: "/track-order" }} className="font-bold text-[#D97706]">
              log in
            </Link>{" "}
            to track your order.
          </p>
        )}

        {error && (
          <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
            {error}
          </p>
        )}

        {order && (
          <div className="mt-6 space-y-5">
            <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:rounded-3xl sm:p-5">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-slate-50 p-2">
                {firstItem && (
                  <img
                    src={firstItem.image}
                    alt={firstItem.name}
                    className="h-full w-full object-contain mix-blend-multiply"
                    onError={(e) => {
                      e.target.style.display = "none";
                    }}
                  />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold uppercase tracking-wider text-[#D97706]">
                  Order {order.orderNumber}
                </p>
                <h2 className="mt-1 truncate text-base font-bold text-slate-900 sm:text-lg">
                  {firstItem
                    ? extraCount > 0
                      ? `${firstItem.name} + ${extraCount} more`
                      : firstItem.name
                    : "Order items"}
                </h2>
                <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                  Ordered on {formatDateTime(order.placedAt)} · Total {formatPrice(order.total)}
                </p>
              </div>
              <span className={`self-start rounded-full px-3 py-1 text-xs font-bold sm:self-center ${statusClass(order.status)}`}>
                {STATUS_LABELS[order.status] || order.status}
              </span>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:rounded-3xl">
              <h3 className="mb-5 text-base font-bold text-slate-900">{t("orderStatus")}</h3>
              {order.status === "cancel_requested" && (
                <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                  <p className="font-bold">{t("cancelRequestedMsg")}</p>
                  {order.cancelReason && (
                    <p className="mt-1 text-xs">
                      {t("reasonLabel")}: {order.cancelReason}
                    </p>
                  )}
                  <p className="mt-1 text-xs">{t("cancelAutoNotice")}</p>
                </div>
              )}
              {order.status === "cancelled" ? (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  <p className="font-bold">{t("cancelledMsg")}</p>
                  {order.cancelledAt && (
                    <p className="text-xs">
                      {t("cancelledOn")}: {formatDateTime(order.cancelledAt)}
                    </p>
                  )}
                </div>
              ) : (
                <ol className="relative space-y-5">
                  {TIMELINE.map((step, index) => {
                    const h = historyFor(step.key);
                    const done = step.key === "placed" || Boolean(h);
                    const Icon = done ? CheckCircle2 : index === TIMELINE.length - 1 ? MapPin : Truck;
                    return (
                      <li key={step.key} className="flex gap-4">
                        <div className="flex flex-col items-center">
                          <div
                            className={`flex h-9 w-9 items-center justify-center rounded-full ${
                              done ? "bg-[#041E42] text-[#FF9F0A]" : "bg-slate-100 text-slate-400"
                            }`}
                          >
                            <Icon size={18} />
                          </div>
                          {index < TIMELINE.length - 1 && (
                            <div className={`mt-1 h-full w-0.5 ${done ? "bg-[#041E42]" : "bg-slate-200"}`} />
                          )}
                        </div>
                        <div className="pb-1">
                          <p className={`font-bold ${done ? "text-slate-900" : "text-slate-400"}`}>
                            {t(step.labelKey)}
                          </p>
                          <p className="text-sm text-slate-500">
                            {h ? formatDateTime(h.at) : "Pending"}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>

            <Link to="/contact" className="inline-block text-sm font-bold text-[#041E42] hover:text-[#D97706]">
              Need help with this order? Contact support
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default TrackOrder;
