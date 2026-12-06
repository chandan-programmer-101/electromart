import { NavLink, Outlet, Navigate, useNavigate } from "react-router-dom";
import { ShoppingCart } from "lucide-react";
import { isAdmin, clearSession } from "../../utils/auth";

const AdminLayout = () => {
  const navigate = useNavigate();

  if (!isAdmin()) return <Navigate to="/" replace />;

  const tabClass = ({ isActive }) =>
    `rounded-full px-5 py-2 text-sm font-bold transition ${
      isActive
        ? "bg-[#041E42] text-[#FF9F0A]"
        : "border border-slate-300 bg-white text-slate-700 hover:border-[#041E42] hover:text-[#041E42]"
    }`;

  const handleLogout = () => {
    clearSession();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* STICKY HEADER */}
      <header className="sticky top-0 z-50 border-b border-[#0A2E5C] bg-[#041E42]/95 text-white shadow-md backdrop-blur-md">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2">
            <ShoppingCart size={24} strokeWidth={1.5} />
            <span className="text-lg font-extrabold">
              <span className="text-white">Electro</span>
              <span className="text-[#FF9F0A]">Mart</span>
            </span>
            <span className="ml-2 rounded-full bg-[#FF9F0A] px-3 py-0.5 text-xs font-bold text-[#041E42]">ADMIN</span>
          </div>

          <button
            onClick={handleLogout}
            className="rounded-full bg-red-500 px-4 py-2 text-sm font-bold text-white hover:bg-red-600"
          >
            Logout
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center gap-2">
          <h1 className="mr-4 text-xl font-black text-slate-900">Admin Panel</h1>
          <NavLink to="/admin/products" className={tabClass}>Products</NavLink>
          <NavLink to="/admin/orders" className={tabClass}>Orders</NavLink>
          <NavLink to="/admin/users" className={tabClass}>Users</NavLink>
          <NavLink to="/admin/messages" className={tabClass}>Messages</NavLink>
        </div>
        <Outlet />
      </div>
    </div>
  );
};

export default AdminLayout;
