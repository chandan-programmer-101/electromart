import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import ProductCard from "../components/ProductCard";
import LoadingSpinner from "../components/LoadingSpinner";
import { fetchByCategory } from "../data/products";
import { useLanguage } from "../context/LanguageContext";

const Category = () => {
  const { t } = useLanguage();
  const { slug } = useParams();
  const [state, setState] = useState({ slug: null, items: [] });

  const catKey = `cat_${slug.toLowerCase()}`;
  const translatedTitle = t(catKey);
  const title =
    translatedTitle !== catKey
      ? translatedTitle
      : slug.charAt(0).toUpperCase() + slug.slice(1);
  const loading = state.slug !== slug;
  const items = state.items;

  useEffect(() => {
    let active = true;

    fetchByCategory(slug)
      .then((list) => {
        if (active) setState({ slug, items: list });
      })
      .catch(() => {
        if (active) setState({ slug, items: [] });
      });

    return () => {
      active = false;
    };
  }, [slug]);

  return (
    <div className="min-h-screen bg-slate-50 pb-10 text-slate-900">
      {/* HEADER */}
      <section className="bg-[#041E42] py-3 text-white sm:py-5">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
          <p className="hidden text-[11px] font-bold uppercase tracking-widest text-[#FF9F0A] sm:block">
            {t("categoryLabel")}
          </p>
          <h1 className="text-lg font-black tracking-tight sm:text-3xl">{title}</h1>
        </div>
      </section>

      {/* PRODUCTS */}
      <section className="mx-auto max-w-[1400px] px-3 pt-4 sm:px-6 sm:pt-6">
        {loading ? (
          <LoadingSpinner label={t("loadingProducts")} className="py-20" />
        ) : items.length === 0 ? (
          <div className="py-20 text-center">
            <p className="text-slate-500">{t("noCategoryProducts")}</p>
            <Link to="/" className="mt-4 inline-block font-bold text-[#041E42] hover:text-[#D97706]">
              {t("goHome")}
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {items.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default Category;
