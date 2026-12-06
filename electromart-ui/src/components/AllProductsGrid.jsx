import { useEffect, useState } from "react";
import ProductCard from "./ProductCard";
import LoadingSpinner from "./LoadingSpinner";
import { fetchAllProducts } from "../data/products";
import { useLanguage } from "../context/LanguageContext";

const uniqueByName = (list) => [...new Map(list.map((p) => [p.name, p])).values()];

const shuffleList = (list) => {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

const AllProductsGrid = () => {
  const { t } = useLanguage();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchAllProducts()
      .then((list) => {
        if (active) setProducts(shuffleList(uniqueByName(list)));
      })
      .catch(() => {
        if (active) setProducts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-900 sm:text-xl">{t("allProducts")}</h2>
        <p className="text-sm text-slate-500">
          {products.length} {t("productsWord")}
        </p>
      </div>

      {loading ? (
        <LoadingSpinner label={t("loadingProducts")} className="py-12" />
      ) : (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </section>
  );
};

export default AllProductsGrid;
