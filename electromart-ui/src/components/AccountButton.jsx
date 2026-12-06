import { Link, useLocation } from "react-router-dom";
import { isLoggedIn, getUser, getProfile, getInitials } from "../utils/auth";
import { useLanguage } from "../context/LanguageContext";

const AccountButton = () => {
  const { t } = useLanguage();
  // Route badalne par dobara render, taaki login/logout turant dikhe
  useLocation();

  if (!isLoggedIn()) {
    return (
      <Link
        to="/login"
        className="flex items-center gap-1.5 rounded-full bg-[#FF9F0A] px-3 py-1.5 text-xs font-bold text-[#041E42] transition-colors hover:bg-[#F59E0B] sm:px-4 sm:py-2 sm:text-sm"
      >
        {t("login")}
      </Link>
    );
  }

  const profile = getProfile();
  const user = getUser() || {};
  const name = [profile.firstName, profile.lastName].filter(Boolean).join(" ") || user.name || "";
  const initials = getInitials(name) || user.email?.charAt(0).toUpperCase() || "U";

  return (
    <Link
      to="/account"
      title={t("myAccount")}
      className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#FF9F0A] to-[#EA580C] text-xs font-black text-white transition hover:scale-105 sm:h-10 sm:w-10 sm:text-sm"
    >
      {initials}
    </Link>
  );
};

export default AccountButton;
