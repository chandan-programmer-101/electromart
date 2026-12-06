import { useState } from "react";
import { Link } from "react-router-dom";
import { Star, Package } from "lucide-react";
import { useShop } from "../context/ShopContext";
import { useLanguage } from "../context/LanguageContext";
import { formatPrice } from "../data/products";
import AddToCartButton from "./AddToCartButton";

const badgeKey = {
  "Best Seller": "badgeBestSeller",
  "New Arrival": "badgeNewArrival",
};

const ProductCard = ({ product }) => {
  const { addToCart } = useShop();
  const { t } = useLanguage();
  const [failedSrc, setFailedSrc] = useState(null);
  const detailsUrl = `/product/${product.id}`;
  const imgError = !product.image || failedSrc === product.image;

  const badgeLabel = badgeKey[product.badge] ? t(badgeKey[product.badge]) : product.badge;

  return (
    <div className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-slate-200/90 bg-white transition-all duration-300 hover:-translate-y-0.5 hover:border-[#FF9F0A]/70 hover:shadow-[0_6px_22px_rgba(4,30,66,0.12)]">
      {product.badge && (
        <span className="pointer-events-none absolute left-2.5 top-2.5 z-20 rounded-full bg-[#041E42] px-2 py-0.5 text-[10px] font-bold text-[#FF9F0A] shadow-sm">
          {badgeLabel}
        </span>
      )}

      <div className="relative flex h-28 items-center justify-center overflow-hidden bg-slate-50 p-2.5 sm:h-32 sm:p-3">
        {imgError ? (
          <Package size={32} className="text-slate-300" />
        ) : (
          <img
            src={product.image}
            alt={product.name}
            className="h-full w-full object-contain mix-blend-multiply transition-transform duration-500 group-hover:scale-105"
            onError={() => setFailedSrc(product.image)}
          />
        )}
      </div>

      <div className="flex flex-1 flex-col p-2.5 sm:p-3">
        <div className="mb-0.5 flex items-center gap-1 text-amber-400">
          <Star size={12} fill="currentColor" />
          <span className="text-xs font-bold text-slate-800">{product.rating}</span>
          <span className="text-[11px] text-slate-400">({product.reviews})</span>
        </div>

        <Link
          to={detailsUrl}
          className="mb-1 line-clamp-2 min-h-[2.1rem] text-xs font-bold leading-snug text-[#041E42] after:absolute after:inset-0 after:z-10 sm:text-sm"
        >
          {product.name}
        </Link>

        <div className="mt-auto">
          <div className="min-h-[2.1rem]">
            <div className="flex items-baseline gap-1.5">
              <span className="text-base font-black text-slate-900">
                {formatPrice(product.price)}
              </span>
              {product.oldPrice > product.price && (
                <span className="text-[11px] text-slate-400 line-through">
                  {formatPrice(product.oldPrice)}
                </span>
              )}
            </div>
            {product.discount > 0 && (
              <p className="text-[11px] font-bold text-emerald-600">
                {product.discount}% {t("offWord")}
              </p>
            )}
          </div>

          <AddToCartButton
            onAdd={() => addToCart(product)}
            label={t("addToCart")}
            className="relative z-20 mt-2 w-full gap-1.5 rounded-lg py-1.5 text-xs"
          />
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
