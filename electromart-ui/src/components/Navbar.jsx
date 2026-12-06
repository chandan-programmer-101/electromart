import { Link, NavLink, useNavigate, useSearchParams, useLocation } from "react-router-dom";
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Menu, Search, ShoppingCart, X, Zap } from "lucide-react";
import AccountButton from "./AccountButton";
import { useShop } from "../context/ShopContext";
import { useLanguage } from "../context/LanguageContext";
import { fetchAllProducts, filterProductsByQuery } from "../data/products";

const categoryLinks = [
  { key: "navMobile", to: "/category/mobile" },
  { key: "navLaptop", to: "/category/laptop" },
  { key: "navAudio", to: "/category/audio" },
  { key: "navFridge", to: "/category/fridge" },
  { key: "navTV", to: "/category/tv" },
];

const otherNavLinks = [
  { key: "navDeals", to: "/deals" },
  { key: "navCompare", to: "/compare" },
  { key: "myOrders", to: "/my-orders" },
];

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { cartCount } = useShop();
  const { t } = useLanguage();

  const urlQuery = location.pathname === "/search" ? searchParams.get("q") || "" : "";
  const [query, setQuery] = useState(urlQuery);
  const [prevUrlQuery, setPrevUrlQuery] = useState(urlQuery);
  const [prevPathname, setPrevPathname] = useState(location.pathname);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isCategoriesOpen, setIsCategoriesOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMobileCategoriesOpen, setIsMobileCategoriesOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [allProducts, setAllProducts] = useState([]);

  const searchInputRef = useRef(null);
  const categoriesRef = useRef(null);
  const searchWrapRef = useRef(null);

  const isCategoryActive = location.pathname.startsWith("/category/");

  // Safe fallback in case "navCategories" is not yet added to LanguageContext
  const rawCategoriesLabel = t("navCategories");
  const categoriesLabel =
    rawCategoriesLabel && rawCategoriesLabel !== "navCategories"
      ? rawCategoriesLabel
      : "Categories";

  if (urlQuery !== prevUrlQuery) {
    setPrevUrlQuery(urlQuery);
    setQuery(urlQuery);
  }

  if (location.pathname !== prevPathname) {
    setPrevPathname(location.pathname);
    setIsCategoriesOpen(false);
    setIsMobileMenuOpen(false);
  }

  // Auto-focus search input and preload products when opened
  useEffect(() => {
    if (isSearchOpen) {
      searchInputRef.current?.focus();
      fetchAllProducts().then(setAllProducts).catch(() => {});
    }
  }, [isSearchOpen]);

  const suggestions = useMemo(() => {
    const trimmed = query.trim();
    if (!isSearchOpen || !trimmed) return [];
    return filterProductsByQuery(allProducts, trimmed).slice(0, 6);
  }, [allProducts, isSearchOpen, query]);

  // Detect scroll for translucent glass effect
  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Close dropdowns on outside click or Escape key
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (categoriesRef.current && !categoriesRef.current.contains(e.target)) {
        setIsCategoriesOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setIsSearchOpen(false);
        setIsCategoriesOpen(false);
        setIsMobileMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    navigate(`/search?q=${encodeURIComponent(query.trim())}`);
    setIsSearchOpen(false);
  };

  return (
    <header
      className={`sticky top-0 z-50 w-full border-b text-white backdrop-blur-md transition-all duration-300 ${
        isScrolled
          ? "border-[#0A2E5C] bg-[#041E42]/90 shadow-lg shadow-[#041E42]/30"
          : "border-[#0A2E5C]/80 bg-[#041E42]/95"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-2 px-3 sm:h-[68px] sm:gap-4 sm:px-6">
        {/* LOGO (left) */}
        <Link to="/" className="flex shrink-0 items-center gap-2">
          <div className="relative flex items-center justify-center text-white">
            <ShoppingCart size={26} strokeWidth={1.5} className="md:h-7 md:w-7" />
            <Zap
              size={11}
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-[#FF9F0A]"
              fill="currentColor"
              stroke="none"
            />
          </div>
          <div className="flex flex-col leading-none">
            <div className="text-lg font-extrabold tracking-tight sm:text-xl">
              <span className="text-white">Electro</span>
              <span className="text-[#FF9F0A]">Mart</span>
            </div>
            <small className="mt-1 hidden text-[9px] tracking-wide text-slate-300 xl:block">
              {t("tagline")}
            </small>
          </div>
        </Link>

        {/* CENTER (desktop): Nav tabs + Search icon OR Expanded Search Bar */}
        <div className="hidden min-w-0 flex-1 items-center justify-center lg:flex">
          {isSearchOpen ? (
            <div ref={searchWrapRef} className="relative w-full max-w-[540px]">
              <form
                onSubmit={handleSearch}
                className="flex h-10 w-full items-center overflow-hidden rounded-full bg-white shadow-md ring-2 ring-[#FF9F0A]/60"
              >
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t("searchPlaceholder")}
                  className="h-full min-w-0 flex-1 bg-transparent px-4 text-sm text-[#041E42] outline-none placeholder:text-slate-400"
                />
                <button
                  type="submit"
                  aria-label="Search"
                  className="flex h-full w-10 shrink-0 items-center justify-center text-slate-500 transition hover:text-[#FF9F0A]"
                >
                  <Search size={18} strokeWidth={2} />
                </button>
                <button
                  type="button"
                  onClick={() => setIsSearchOpen(false)}
                  aria-label="Close search"
                  className="flex h-full w-10 shrink-0 items-center justify-center border-l border-slate-200 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                >
                  <X size={17} strokeWidth={2} />
                </button>
              </form>

              {query.trim() && (
                <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-80 overflow-y-auto rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl">
                  {suggestions.length === 0 ? (
                    <p className="px-4 py-3 text-sm text-slate-500">{t("noSearchSuggestions")}</p>
                  ) : (
                    <>
                      <div className="divide-y divide-slate-100">
                        {suggestions.map((p) => (
                          <Link
                            key={p.id}
                            to={`/product/${p.id}`}
                            onClick={() => setIsSearchOpen(false)}
                            className="flex items-center gap-3 px-4 py-2.5 text-sm transition hover:bg-slate-50"
                          >
                            <img
                              src={p.image}
                              alt={p.name}
                              className="h-8 w-8 shrink-0 rounded-lg bg-slate-50 object-contain p-1"
                              onError={(e) => {
                                e.target.style.display = "none";
                              }}
                            />
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-semibold text-slate-900">{p.name}</p>
                              <p className="text-[11px] capitalize text-slate-400">{p.category}</p>
                            </div>
                          </Link>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          navigate(`/search?q=${encodeURIComponent(query.trim())}`);
                          setIsSearchOpen(false);
                        }}
                        className="w-full border-t border-slate-100 bg-slate-50 px-4 py-2.5 text-left text-xs font-bold text-[#041E42] hover:bg-amber-50 hover:text-[#D97706]"
                      >
                        {t("searchAllResults")} "{query.trim()}" →
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          ) : (
            <nav className="flex h-[68px] items-center gap-4 xl:gap-6">
              {/* Categories Dropdown */}
              <div
                ref={categoriesRef}
                className="relative flex h-full items-center"
                onMouseEnter={() => setIsCategoriesOpen(true)}
                onMouseLeave={() => setIsCategoriesOpen(false)}
              >
                <button
                  type="button"
                  onClick={() => setIsCategoriesOpen((prev) => !prev)}
                  className={`relative flex h-full shrink-0 items-center gap-1 whitespace-nowrap text-[13px] font-medium transition hover:text-white xl:text-sm ${
                    isCategoryActive || isCategoriesOpen ? "text-white" : "text-slate-200"
                  }`}
                >
                  <span>{categoriesLabel}</span>
                  <ChevronDown
                    size={15}
                    className={`transition-transform duration-200 ${
                      isCategoriesOpen ? "rotate-180 text-[#FF9F0A]" : ""
                    }`}
                  />
                  <span
                    className={`absolute bottom-0 left-0 h-[2px] w-full origin-left bg-[#FF9F0A] transition-transform duration-200 ${
                      isCategoryActive ? "scale-x-100" : "scale-x-0"
                    }`}
                  />
                </button>

                {isCategoriesOpen && (
                  <div className="absolute left-0 top-full w-56 pt-1">
                    <div className="overflow-hidden rounded-xl border border-white/10 bg-[#041E42]/95 p-1.5 shadow-2xl backdrop-blur-xl">
                      {categoryLinks.map((cat) => (
                        <NavLink
                          key={cat.to}
                          to={cat.to}
                          onClick={() => setIsCategoriesOpen(false)}
                          className={({ isActive }) =>
                            `block rounded-lg px-3.5 py-2.5 text-sm font-medium transition ${
                              isActive
                                ? "bg-[#FF9F0A]/20 text-[#FF9F0A]"
                                : "text-slate-200 hover:bg-white/10 hover:text-white"
                            }`
                          }
                        >
                          {t(cat.key)}
                        </NavLink>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* 3. Other Tabs: Deals, Compare, My Orders */}
              {otherNavLinks.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  className="relative flex h-full shrink-0 items-center whitespace-nowrap text-[13px] font-medium text-slate-200 transition hover:text-white xl:text-sm"
                >
                  {({ isActive }) => (
                    <>
                      <span className={isActive ? "text-white" : ""}>{t(link.key)}</span>
                      <span
                        className={`absolute bottom-0 left-0 h-[2px] w-full origin-left bg-[#FF9F0A] transition-transform duration-200 ${
                          isActive ? "scale-x-100" : "scale-x-0"
                        }`}
                      />
                    </>
                  )}
                </NavLink>
              ))}

              {/* 4. Search Icon (opens full search bar) */}
              <button
                type="button"
                onClick={() => {
                  setIsCategoriesOpen(false);
                  setIsSearchOpen(true);
                }}
                aria-label="Open search"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 text-slate-200 transition hover:border-[#FF9F0A]/60 hover:bg-[#FF9F0A]/20 hover:text-[#FF9F0A]"
              >
                <Search size={17} strokeWidth={2} />
              </button>
            </nav>
          )}
        </div>

        {/* RIGHT END: About, Contact, Cart, Account (+ Mobile Search & Menu) */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-4 xl:gap-5">
          {/* Mobile Search Icon */}
          <button
            type="button"
            onClick={() => {
              setIsMobileMenuOpen(false);
              setIsSearchOpen((prev) => !prev);
            }}
            aria-label="Toggle search"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/5 text-slate-200 transition hover:bg-white/15 hover:text-white sm:h-9 sm:w-9 lg:hidden"
          >
            {isSearchOpen ? <X size={18} /> : <Search size={18} />}
          </button>

          <NavLink
            to="/about"
            className={({ isActive }) =>
              `hidden whitespace-nowrap text-[13px] font-medium transition hover:text-white lg:inline xl:text-sm ${
                isActive ? "text-white" : "text-slate-200"
              }`
            }
          >
            {t("navAbout")}
          </NavLink>

          <NavLink
            to="/contact"
            className={({ isActive }) =>
              `hidden whitespace-nowrap text-[13px] font-medium transition hover:text-white lg:inline xl:text-sm ${
                isActive ? "text-white" : "text-slate-200"
              }`
            }
          >
            {t("navContact")}
          </NavLink>

          <Link
            to="/cart"
            className="group relative flex items-center gap-1.5 whitespace-nowrap text-sm font-medium text-slate-200 transition hover:text-white"
          >
            <span className="relative">
              <ShoppingCart
                size={20}
                strokeWidth={1.6}
                className="transition group-hover:text-[#FF9F0A]"
              />
              <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#FF9F0A] px-1 text-[9px] font-bold text-[#041E42]">
                {cartCount}
              </span>
            </span>
            <span className="hidden sm:inline">{t("navCart")}</span>
          </Link>

          <AccountButton />

          {/* Mobile Hamburger Menu Button */}
          <button
            type="button"
            onClick={() => {
              setIsSearchOpen(false);
              setIsMobileMenuOpen((prev) => !prev);
            }}
            aria-label="Toggle menu"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-200 transition hover:bg-white/15 hover:text-white sm:h-9 sm:w-9 lg:hidden"
          >
            {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* MOBILE EXPANDED SEARCH BAR */}
      {isSearchOpen && (
        <div className="border-t border-white/10 bg-[#041E42]/95 px-4 py-3 backdrop-blur-lg lg:hidden">
          <form
            onSubmit={handleSearch}
            className="flex h-10 w-full items-center overflow-hidden rounded-full bg-white"
          >
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("searchPlaceholder")}
              className="h-full min-w-0 flex-1 bg-transparent px-3.5 text-xs text-[#041E42] outline-none placeholder:text-slate-400 sm:px-4 sm:text-sm"
            />
            <button
              type="submit"
              aria-label="Search"
              className="flex h-full w-11 shrink-0 items-center justify-center text-slate-500 transition hover:text-[#FF9F0A]"
            >
              <Search size={18} strokeWidth={2} />
            </button>
          </form>

          {query.trim() && (
            <div className="mt-2 max-h-[60vh] overflow-y-auto rounded-xl border border-slate-200 bg-white text-slate-900 shadow-lg">
              {suggestions.length === 0 ? (
                <p className="px-3 py-2.5 text-xs text-slate-500">{t("noSearchSuggestions")}</p>
              ) : (
                <>
                  <div className="divide-y divide-slate-100">
                    {suggestions.map((p) => (
                      <Link
                        key={p.id}
                        to={`/product/${p.id}`}
                        onClick={() => setIsSearchOpen(false)}
                        className="flex items-center justify-between gap-2 px-3 py-2.5 text-xs hover:bg-slate-50"
                      >
                        <span className="truncate font-semibold text-slate-900">{p.name}</span>
                        <span className="shrink-0 capitalize text-slate-400">{p.category}</span>
                      </Link>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigate(`/search?q=${encodeURIComponent(query.trim())}`);
                      setIsSearchOpen(false);
                    }}
                    className="w-full border-t border-slate-100 bg-slate-50 px-3 py-2 text-left text-xs font-bold text-[#041E42] hover:bg-amber-50 hover:text-[#D97706]"
                  >
                    {t("searchAllResults")} "{query.trim()}" →
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* MOBILE NAVIGATION DRAWER */}
      {isMobileMenuOpen && (
        <nav className="border-t border-white/10 bg-[#041E42]/95 px-4 py-3 backdrop-blur-xl lg:hidden">
          <div className="flex flex-col gap-1">
            {/* Mobile Categories Accordion */}
            <div>
              <button
                type="button"
                onClick={() => setIsMobileCategoriesOpen((prev) => !prev)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  isCategoryActive
                    ? "bg-[#FF9F0A]/20 text-[#FF9F0A]"
                    : "text-slate-200 hover:bg-white/10"
                }`}
              >
                <span>{categoriesLabel}</span>
                <ChevronDown
                  size={16}
                  className={`transition-transform duration-200 ${
                    isMobileCategoriesOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {isMobileCategoriesOpen && (
                <div className="mt-1 ml-3 flex flex-col gap-1 border-l border-white/10 pl-3">
                  {categoryLinks.map((cat) => (
                    <NavLink
                      key={cat.to}
                      to={cat.to}
                      className={({ isActive }) =>
                        `rounded-lg px-3 py-2 text-sm transition ${
                          isActive
                            ? "bg-[#FF9F0A]/20 text-[#FF9F0A]"
                            : "text-slate-300 hover:bg-white/10 hover:text-white"
                        }`
                      }
                    >
                      {t(cat.key)}
                    </NavLink>
                  ))}
                </div>
              )}
            </div>

            {otherNavLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                    isActive ? "bg-[#FF9F0A]/20 text-[#FF9F0A]" : "text-slate-200 hover:bg-white/10"
                  }`
                }
              >
                {t(link.key)}
              </NavLink>
            ))}

            <div className="my-1 border-t border-white/10" />

            <NavLink
              to="/about"
              className={({ isActive }) =>
                `rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  isActive ? "bg-[#FF9F0A]/20 text-[#FF9F0A]" : "text-slate-200 hover:bg-white/10"
                }`
              }
            >
              {t("navAbout")}
            </NavLink>

            <NavLink
              to="/contact"
              className={({ isActive }) =>
                `rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  isActive ? "bg-[#FF9F0A]/20 text-[#FF9F0A]" : "text-slate-200 hover:bg-white/10"
                }`
              }
            >
              {t("navContact")}
            </NavLink>
          </div>
        </nav>
      )}
    </header>
  );
};

export default Navbar;