import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import api from "../api/axios";
import { formatPrice } from "../data/products";
import { useLanguage } from "../context/LanguageContext";

const OrderSuccess = () => {
  const { t } = useLanguage();
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .get(`/api/orders/track/${id}`)
      .then(({ data }) => {
        if (active) setOrder(data);
      })
      .catch(() => {
        if (active) setOrder(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return <p className="py-24 text-center text-slate-500">{t("loadingOrder")}</p>;
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-[1400px] px-4 py-24 text-center sm:px-6">
        <h1 className="text-2xl font-black text-slate-900">{t("orderNotFound")}</h1>
        <Link to="/" className="mt-4 inline-block font-bold text-[#041E42] hover:text-[#D97706]">
          {t("goHome")}
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[700px] px-4 py-16 sm:px-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center">
        <CheckCircle2 size={56} className="mx-auto text-green-500" />
        <h1 className="mt-4 text-3xl font-black text-slate-900">{t("orderSuccessTitle")}</h1>
        <p className="mt-2 text-slate-600">
          {t("orderIdPrefix")}{" "}
          <span className="font-bold text-slate-900">{order.orderNumber}</span>.
        </p>

        <div className="mt-8 space-y-3 rounded-2xl bg-slate-50 p-5 text-left">
          {order.items.map((item, i) => (
            <div key={i} className="flex justify-between text-sm">
              <span className="text-slate-700">{item.name} × {item.qty}</span>
              <span className="font-bold">{formatPrice(item.price * item.qty)}</span>
            </div>
          ))}
          <div className="flex justify-between border-t border-slate-200 pt-3 font-black">
            <span>
              {t("total")} ({order.payment === "cod" ? t("cod") : order.payment.toUpperCase()})
            </span>
            <span>{formatPrice(order.total)}</span>
          </div>
        </div>

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            to="/my-orders"
            className="rounded-full bg-[#041E42] px-6 py-3 font-bold text-white transition hover:bg-[#0A2E5C]"
          >
            {t("myOrders")}
          </Link>
          <Link
            to="/"
            className="rounded-full border border-slate-200 px-6 py-3 font-bold text-slate-700 transition hover:border-[#FF9F0A] hover:text-[#D97706]"
          >
            {t("continueShopping")}
          </Link>
        </div>
      </div>
    </div>
  );
};

export default OrderSuccess;
