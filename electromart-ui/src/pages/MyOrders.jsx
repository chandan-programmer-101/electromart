import { Navigate } from "react-router-dom";
import { isLoggedIn, getUser } from "../utils/auth";
import { useLanguage } from "../context/LanguageContext";
import MyOrders from "../components/MyOrders";

const MyOrdersPage = () => {
  const { t } = useLanguage();

  if (!isLoggedIn()) {
    return <Navigate to="/login" replace state={{ from: "/my-orders" }} />;
  }

  const email = getUser()?.email;

  return (
    <div className="min-h-screen bg-slate-50 pb-10 text-slate-900">

      {/* HEADER: screen ke left edge par */}
      <section className="bg-[#041E42] py-3 text-white sm:py-5">
        <div className="mx-auto max-w-[1400px] px-4 text-left sm:px-6">
          <p className="hidden text-[11px] font-bold uppercase tracking-widest text-[#FF9F0A] sm:block">
            {t("ordersLabel")}
          </p>
          <h1 className="text-base font-black tracking-tight sm:text-3xl">{t("myOrdersTitle")}</h1>
          <p className="mt-1 hidden text-sm text-slate-300 sm:block">{t("myOrdersSub")}</p>
        </div>
      </section>

      <div className="mx-auto max-w-[900px] px-4 py-4 sm:px-6 sm:py-6">
        <MyOrders email={email} />
      </div>
    </div>
  );
};

export default MyOrdersPage;