import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fetchAdminOrders } from "../../api/admin";
import { ORDER_STATUSES, STATUS_LABELS, statusClass } from "../../utils/orderStatus";
import { formatPrice } from "../../data/products";

const formatDateTime = (iso) =>
  new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const AdminOrders = () => {
  const navigate = useNavigate();
  const [status, setStatus] = useState("");
  const [state, setState] = useState({ status: null, orders: [], error: "" });

  const loading = state.status !== status;
  const orders = state.orders;
  const error = state.status === status ? state.error : "";
  const pendingCancelCount = orders.filter((o) => o.status === "cancel_requested").length;

  useEffect(() => {
    let active = true;
    fetchAdminOrders(status)
      .then((list) => {
        if (active) setState({ status, orders: list, error: "" });
      })
      .catch(() => {
        if (active) setState({ status, orders: [], error: "Failed to load orders" });
      });
    return () => {
      active = false;
    };
  }, [status]);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-slate-900">Orders ({orders.length})</h2>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#041E42]"
        >
          <option value="">All statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>{STATUS_LABELS[s]}</option>
          ))}
        </select>
      </div>

      {error && (
        <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-600">{error}</p>
      )}

      {status === "" && pendingCancelCount > 0 && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <p className="font-bold">
            {pendingCancelCount} cancellation request{pendingCancelCount > 1 ? "s" : ""} waiting for admin approval
          </p>
          <button
            type="button"
            onClick={() => setStatus("cancel_requested")}
            className="cursor-pointer rounded-full bg-amber-600 px-3.5 py-1 text-xs font-bold text-white transition hover:bg-amber-700"
          >
            Review Cancel Requests
          </button>
        </div>
      )}

      {loading ? (
        <p className="py-16 text-center text-slate-500">Loading orders...</p>
      ) : orders.length === 0 ? (
        <p className="py-16 text-center text-slate-500">No orders found for this status.</p>
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <button
              key={o.id}
              onClick={() => navigate(`/admin/orders/${o.id}`)}
              className="w-full rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-[#FF9F0A]"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#D97706]">
                    Order {o.orderNumber}
                  </p>
                  <p className="text-sm font-medium text-slate-900">
                    {o.address?.fullName} · {o.address?.phone}
                  </p>
                  <p className="text-xs text-slate-500">{o.userEmail}</p>
                  <p className="text-xs text-slate-400">{formatDateTime(o.placedAt)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${statusClass(o.status)}`}>
                    {STATUS_LABELS[o.status]}
                  </span>
                  <span className="font-black text-slate-900">{formatPrice(o.total)}</span>
                </div>
              </div>
              <p className="mt-2 text-sm text-slate-500">
                {o.items.map((i) => `${i.name} × ${i.qty}`).join(", ")}
              </p>
              {o.status === "cancel_requested" && o.cancelReason && (
                <p className="mt-2 rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800">
                  Cancel Reason: {o.cancelReason}
                </p>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminOrders;
