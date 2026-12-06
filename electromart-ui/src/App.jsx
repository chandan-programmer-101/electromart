import { Routes, Route, Navigate, Link } from "react-router-dom";
import { isLoggedIn, isAdmin } from "./utils/auth";
import ScrollToTop from "./components/ScrollToTop";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Deals from "./pages/Deals";
import Category from "./pages/Category";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import OrderSuccess from "./pages/OrderSuccess";
import ProductDetail from "./pages/ProductDetail";
import SearchResults from "./pages/SearchResults";
import Account from "./pages/Account";
import Compare from "./pages/Compare";
import Layout from "./layouts/Layout";
import About from "./pages/User/About";
import Contact from "./pages/User/Contact";
import TrackOrder from "./pages/User/TrackOrder";
import MyOrdersPage from "./pages/MyOrders";
import Returns from "./pages/Returns";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import ShippingPolicy from "./pages/ShippingPolicy";
import Faq from "./pages/Faq";
import AdminLayout from "./pages/admin/AdminLayout";
import AdminProducts from "./pages/admin/AdminProducts";
import AdminOrders from "./pages/admin/AdminOrders";
import AdminOrderDetail from "./pages/admin/AdminOrderDetail";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminMessages from "./pages/admin/AdminMessages";

// Login already hai to /login page dikhane ki zaroorat nahi
function GuestOnly({ children }) {
  return isLoggedIn() ? <Navigate to="/" replace /> : children;
}

// Checkout sirf login ke baad khulega
function RequireAuth({ children }) {
  return isLoggedIn() ? (
    children
  ) : (
    <Navigate to="/login" replace state={{ from: "/checkout" }} />
  );
}

// Admin login par store ki jagah seedha admin panel, normal user par Home page
function HomeRoute() {
  return isAdmin() ? <Navigate to="/admin/products" replace /> : <Home />;
}

function App() {
  return (
    <>
      <ScrollToTop />

      <Routes>
        <Route
          path="/login"
          element={
            <GuestOnly>
              <Login />
            </GuestOnly>
          }
        />
        <Route
          path="/signup"
          element={
            <GuestOnly>
              <Signup />
            </GuestOnly>
          }
        />

        {/* ADMIN: store layout se alag, apna header */}
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Navigate to="/admin/products" replace />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="orders/:id" element={<AdminOrderDetail />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="messages" element={<AdminMessages />} />
        </Route>

        {/* STORE (user) */}
        <Route path="/" element={<Layout />}>
          <Route index element={<HomeRoute />} />
          <Route path="home" element={<Navigate to="/" replace />} />
          <Route path="deals" element={<Deals />} />
          <Route path="category/:slug" element={<Category />} />
          <Route path="product/:id" element={<ProductDetail />} />
          <Route path="search" element={<SearchResults />} />
          <Route path="cart" element={<Cart />} />
          <Route
            path="checkout"
            element={
              <RequireAuth>
                <Checkout />
              </RequireAuth>
            }
          />
          <Route path="order-success/:id" element={<OrderSuccess />} />
          <Route path="account" element={<Account />} />
          <Route path="compare" element={<Compare />} />
          <Route path="about" element={<About />} />
          <Route path="contact" element={<Contact />} />
          <Route path="my-orders" element={<MyOrdersPage />} />
          <Route path="track-order" element={<TrackOrder />} />
          <Route path="returns" element={<Returns />} />
          <Route path="returns-policy" element={<Returns />} />
          <Route path="privacy-policy" element={<PrivacyPolicy />} />
          <Route path="shipping-policy" element={<ShippingPolicy />} />
          <Route path="faq" element={<Faq />} />
          <Route
            path="*"
            element={
              <div className="mx-auto max-w-[1400px] px-4 py-24 text-center sm:px-6">
                <h1 className="text-3xl font-black text-slate-900">404 - Page Not Found</h1>
                <p className="mt-2 text-slate-500">The page you are looking for does not exist.</p>
                <Link
                  to="/"
                  className="mt-5 inline-block rounded-full bg-[#041E42] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#0A2E5C]"
                >
                  Go to Home
                </Link>
              </div>
            }
          />
        </Route>
      </Routes>
    </>
  );
}

export default App;