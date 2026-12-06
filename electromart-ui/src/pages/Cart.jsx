import { Link, useNavigate } from "react-router-dom";
import { Trash2, Minus, Plus, ShoppingCart } from "lucide-react";
import { useShop } from "../context/ShopContext";
import { useLanguage } from "../context/LanguageContext";
import { goToCheckout } from "../utils/auth";
import { formatPrice, toNumber } from "../data/products";

const Cart = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { cart, removeFromCart, changeQty } = useShop();

  const total = cart.reduce(
    (sum, item) => sum + toNumber(item.price) * item.qty,
    0
  );

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-[1400px] px-4 py-24 text-center sm:px-6">
        <ShoppingCart size={48} className="mx-auto text-slate-400" />
        <h1 className="mt-4 text-2xl font-black text-slate-900">{t("cartEmpty")}</h1>
        <Link to="/" className="mt-4 inline-block font-bold text-[#041E42] hover:text-[#D97706]">
          {t("continueShopping")}
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 sm:py-10">
      <h1 className="mb-5 text-2xl font-black text-slate-900 sm:mb-8 sm:text-3xl">{t("shoppingCart")}</h1>

      <div className="grid gap-6 lg:grid-cols-3 lg:gap-8">
        <div className="space-y-3 sm:space-y-4 lg:col-span-2">
          {cart.map((item) => (
            <div
              key={item.id || item.name}
              className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 sm:flex-nowrap sm:gap-4 sm:p-4"
            >
              <img
                src={item.image}
                alt={item.name}
                className="h-16 w-16 shrink-0 rounded-xl bg-slate-50 object-contain p-1.5 sm:h-20 sm:w-20 sm:p-2"
                onError={(e) => {
                  e.target.style.display = "none";
                }}
              />

              <div className="min-w-0 flex-1">
                <h3 className="line-clamp-2 text-sm font-bold text-slate-900 sm:text-base">{item.name}</h3>
                <p className="text-xs text-slate-500 sm:text-sm">
                  {formatPrice(toNumber(item.price))} {t("eachWord")}
                </p>
              </div>

              <div className="flex w-full items-center justify-between gap-3 border-t border-slate-100 pt-2.5 sm:w-auto sm:justify-end sm:border-t-0 sm:pt-0">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => changeQty(item.id || item.name, -1)}
                    className="rounded-full border border-slate-200 p-1.5 hover:bg-slate-100"
                    aria-label="Decrease quantity"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="w-7 text-center text-sm font-bold">{item.qty}</span>
                  <button
                    onClick={() => changeQty(item.id || item.name, 1)}
                    className="rounded-full border border-slate-200 p-1.5 hover:bg-slate-100"
                    aria-label="Increase quantity"
                  >
                    <Plus size={14} />
                  </button>
                </div>

                <p className="text-sm font-black text-slate-900 sm:min-w-[80px] sm:text-right">
                  {formatPrice(toNumber(item.price) * item.qty)}
                </p>

                <button
                  onClick={() => removeFromCart(item.id || item.name)}
                  className="p-1.5 text-red-500 hover:text-red-600"
                  aria-label="Remove item"
                >
                  <Trash2 size={17} />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="h-fit rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="text-lg font-bold text-slate-900">{t("orderSummary")}</h2>

          <div className="mt-4 flex items-center justify-between text-slate-600">
            <span>{t("total")}</span>
            <span className="text-xl font-black text-slate-900">{formatPrice(total)}</span>
          </div>

          <button
            onClick={() => goToCheckout(navigate)}
            className="mt-6 w-full cursor-pointer rounded-full bg-gradient-to-r from-[#FF9F0A] to-[#EA580C] py-3 text-sm font-bold text-white shadow-md shadow-amber-500/25 transition hover:opacity-95 sm:text-base"
          >
            {t("placeOrder")}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Cart;
