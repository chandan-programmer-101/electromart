import { Link, useLocation, useNavigate } from "react-router-dom";
import { LogIn, LogOut } from "lucide-react";
import { isLoggedIn, getUser, clearSession, getInitials } from "../utils/auth";

const AuthButtons = () => {
  const navigate = useNavigate();
  // Route badalne par ye component dobara render hota hai, isliye login/logout turant dikhta hai
  useLocation();

  if (!isLoggedIn()) {
    return (
      <Link
        to="/login"
        className="flex items-center gap-2 rounded-full bg-[#FF9F0A] px-4 py-2 text-sm font-bold text-[#041E42] transition-colors hover:bg-[#F59E0B]"
      >
        <LogIn size={16} />
        Login
      </Link>
    );
  }

  const user = getUser();
  const initials = getInitials(user?.name) || user?.email?.charAt(0).toUpperCase() || "U";

  const handleLogout = () => {
    clearSession();
    navigate("/", { replace: true });
  };

  return (
    <div className="flex items-center gap-3">
      <div
        title={user?.email}
        className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#041E42] to-[#FF9F0A] text-sm font-black text-white"
      >
        {initials}
      </div>
      <button
        onClick={handleLogout}
        className="flex items-center gap-2 rounded-full bg-red-500 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-red-600"
      >
        <LogOut size={16} />
        Logout
      </button>
    </div>
  );
};

export default AuthButtons;