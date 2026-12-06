import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { fetchAdminOrder, updateOrderStatus, decideCancelRequest } from "../../api/admin";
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

const isName = (value) => !!value && !value.includes("@");

const pickName = (order) => {
  if (isName(order.customerName)) return order.customerName;
  if (isName(order.address?.fullName)) return order.address.fullName;
  return order.userEmail;
};

const AdminOrderDetail = () => {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [status, setStatus] = useState("");
  const [note, setNote] = useState("");
  const [decisionNote, setDecisionNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetchAdminOrder(id)
      .then((o) => {
        setOrder(o);
        setStatus(o.status);
      })
      .catch(() => setError("Order not found"));
  }, [id]);

  const handleUpdate = async () => {
    setBusy(true);
    setMsg("");
    setError("");
    try {
      const updated = await updateOrderStatus(id, status, note);
      setOrder(updated);
      setStatus(updated.status);
      setNote("");
      setMsg("Status updated successfully");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update status");
    } finally {
      setBusy(false);
    }
  };

  const handleCancelDecision = async (action) => {
    setBusy(true);
    setMsg("");
    setError("");
    try {
      const updated = await decideCancelRequest(id, action, decisionNote);
      setOrder(updated);
      setStatus(updated.status);
      setDecisionNote("");
      setMsg(
        action === "approve"
          ? "Order cancelled and SMS sent to customer."
          : "Cancel request declined and customer notified."
      );
    } catch (err) {
      setError(err.response?.data?.message || "Failed to process cancel request");
    } finally {
      setBusy(false);
    }
  };

  if (!order) {
    return <p className="py-16 text-center text-slate-500">{error || "Loading order..."}</p>;
  }

  const customerName = pickName(order);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/admin/orders" className="text-sm font-bold text-[#041E42] hover:text-[#D97706]">
            ← Back to orders
          </Link>
          <h2 className="mt-1 text-xl font-black text-slate-900">Order {order.orderNumber}</h2>
          <p className="text-sm text-slate-500">{formatDateTime(order.placedAt)}</p>
        </div>
        <span className={`rounded-full px-4 py-1.5 text-sm font-bold ${statusClass(order.status)}`}>
          {STATUS_LABELS[order.status]}
        </span>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="mb-3 font-bold text-slate-900">Items</h3>
            <div className="space-y-3">
              {order.items.map((item, i) => (
                <div key={i} className="flex items-center gap-3">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="h-12 w-12 rounded-lg bg-slate-50 object-contain p-1"
                    onError={(e) => {
                      e.target.style.display = "none";
                    }}
                  />
                  <div className="flex-1 text-sm">
                    <p className="font-medium text-slate-900">{item.name}</p>
                    <p className="text-slate-500">
                      {formatPrice(item.price)} × {item.qty}
                    </p>
                  </div>
                  <p className="font-bold">{formatPrice(item.price * item.qty)}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 space-y-1 border-t border-slate-200 pt-3 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>{formatPrice(order.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Delivery</span>
                <span>{order.delivery === 0 ? "Free" : formatPrice(order.delivery)}</span>
              </div>
              <div className="flex justify-between text-base font-black">
                <span>Total</span>
                <span>{formatPrice(order.total)}</span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="mb-3 font-bold text-slate-900">Customer</h3>
            <p className="font-medium text-slate-900">{customerName}</p>
            <p className="text-xs text-slate-500">Account: {order.userEmail}</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="mb-3 font-bold text-slate-900">Delivery address</h3>
            <p className="font-medium text-slate-900">
              {isName(order.address?.fullName) ? order.address.fullName : customerName}
            </p>
            <p className="text-sm text-slate-600">
              {order.address?.address}, {order.address?.city} - {order.address?.pincode}
            </p>
            <p className="text-sm text-slate-600">Phone: {order.address?.phone}</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="mb-3 font-bold text-slate-900">Payment</h3>
            <p className="text-sm text-slate-700">
              Method:{" "}
              <span className="font-bold">
                {order.payment === "cod" ? "Cash on Delivery" : order.payment?.toUpperCase()}
              </span>
            </p>
            <p className="text-sm text-slate-700">
              Status: <span className="font-bold">{order.paymentStatus}</span>
            </p>
            {order.payment === "upi" && (
              <>
                <p className="mt-2 text-sm text-slate-700">
                  UTR / Transaction ID:{" "}
                  <span className="font-mono font-bold">{order.paymentRef || "—"}</span>
                </p>
                <p className="mt-2 text-xs text-slate-500">
                  Verify this UTR against your bank or UPI app statement before confirming payment.
                </p>
              </>
            )}
          </div>
        </div>

        <div className="space-y-5">
          {order.status === "cancel_requested" && (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5">
              <h3 className="font-bold text-amber-900">Pending Cancel Request</h3>
              <p className="mt-1.5 text-sm text-amber-900">
                <strong>Customer Reason:</strong> {order.cancelReason || "Not specified"}
              </p>
              <p className="mt-1 text-xs text-amber-800">
                Customer Mobile: {order.address?.phone ? `+91 ${order.address.phone}` : "N/A"}
              </p>
              {order.cancelAutoAt && (
                <p className="mt-1 text-xs text-amber-800">
                  Auto-cancels if no action by: {formatDateTime(order.cancelAutoAt)}
                </p>
              )}

              <input
                value={decisionNote}
                onChange={(e) => setDecisionNote(e.target.value)}
                placeholder="Optional admin note for SMS/history..."
                className="mt-3 w-full rounded-xl border border-amber-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#041E42]"
              />

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleCancelDecision("approve")}
                  className="flex-1 cursor-pointer rounded-full bg-red-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-red-700 disabled:opacity-50"
                >
                  Approve & Cancel
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleCancelDecision("reject")}
                  className="flex-1 cursor-pointer rounded-full border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
                >
                  Reject Cancel
                </button>
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="mb-3 font-bold text-slate-900">Update order status</h3>

            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="mb-3 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#041E42]"
            >
              {ORDER_STATUSES.map((s) => (
                <option key={s} value={s}>{STATUS_LABELS[s]}</option>
              ))}
            </select>

            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Note (e.g. Courier tracking ID 12345)"
              className="mb-3 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#041E42]"
            />

            <button
              onClick={handleUpdate}
              disabled={busy || (status === order.status && !note.trim())}
              className="w-full cursor-pointer rounded-full bg-[#041E42] py-2.5 text-sm font-bold text-white hover:bg-[#0A2E5C] disabled:opacity-50"
            >
              {busy ? "Updating..." : "Update Status"}
            </button>

            {msg && <p className="mt-3 text-sm font-bold text-green-600">{msg}</p>}
            {error && <p className="mt-3 text-sm font-bold text-red-600">{error}</p>}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="mb-4 font-bold text-slate-900">Status history</h3>
            <ol className="space-y-4">
              {[...order.statusHistory].reverse().map((h, i) => (
                <li key={i} className="flex gap-3">
                  <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-[#FF9F0A]" />
                  <div>
                    <p className="text-sm font-bold text-slate-900">{STATUS_LABELS[h.status]}</p>
                    {h.note && <p className="text-xs text-slate-600">{h.note}</p>}
                    <p className="text-xs text-slate-400">{formatDateTime(h.at)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          {order.smsLogs?.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <h3 className="mb-3 font-bold text-slate-900">Mobile SMS Notifications</h3>
              <ul className="space-y-2.5">
                {[...order.smsLogs].reverse().map((sms, i) => (
                  <li key={i} className="rounded-xl bg-slate-50 p-3 text-xs">
                    <p className="font-bold text-[#041E42]">To: +91 {sms.phone}</p>
                    <p className="mt-1 text-slate-700">{sms.message}</p>
                    <p className="mt-1 text-[11px] text-slate-400">{formatDateTime(sms.sentAt)}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminOrderDetail;
