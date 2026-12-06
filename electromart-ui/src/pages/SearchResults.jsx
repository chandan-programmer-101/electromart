import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import ProductCard from "../components/ProductCard";
import LoadingSpinner from "../components/LoadingSpinner";
import { searchProducts } from "../data/products";
import { useLanguage } from "../context/LanguageContext";

const SearchResults = () => {
  const { t } = useLanguage();
  const [params] = useSearchParams();
  const query = params.get("q") || "";
  const [state, setState] = useState({ query: null, results: [] });

  const loading = state.query !== query;
  const results = state.results;

  useEffect(() => {
    let active = true;
    searchProducts(query)
      .then((list) => active && setState({ query, results: list }))
      .catch(() => active && setState({ query, results: [] }));
    return () => {
      active = false;
    };
  }, [query]);

  if (loading) {
    return <LoadingSpinner label={t("loadingProducts")} className="py-24" />;
  }

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 sm:py-8">
      {query.trim() && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-lg font-bold text-slate-900 sm:text-xl">
            {t("searchResultsTitle")} <span className="text-[#D97706]">"{query.trim()}"</span>
          </h1>
          <p className="text-sm text-slate-500">
            {results.length} {t("productsWord")}
          </p>
        </div>
      )}

      {results.length === 0 ? (
        <div className="py-20 text-center">
          <p className="text-slate-500">{t("noSearchResults")}</p>
          <Link to="/" className="mt-4 inline-block font-bold text-[#041E42] hover:text-[#D97706]">
            {t("goHome")}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {results.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
};

export default SearchResults;
