import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import {
  LogOut,
  Mail,
  MapPin,
  ChevronRight,
  ChevronDown,
  Pencil,
  Languages,
  Save,
  Plus,
  Trash2,
  Check,
  Package,
  Loader2,
  Heart,
  Clock,
} from "lucide-react";
import AddToCartButton from "../components/AddToCartButton";
import api from "../api/axios";
import { OTP_EXPIRY_SECONDS, formatCountdown, useOtpTimer } from "../utils/useOtpTimer";
import {
  isLoggedIn,
  getUser,
  clearSession,
  saveSession,
  getInitials,
  getProfile,
  saveProfile,
} from "../utils/auth";
import {
  getAddresses,
  addAddress,
  updateAddress,
  deleteAddress,
  migrateUserEmail,
} from "../utils/addresses";
import { useLanguage } from "../context/LanguageContext";
import { useShop } from "../context/ShopContext";
import { formatPrice, toNumber } from "../data/products";

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#041E42]";

const emptyAddress = { fullName: "", phone: "", address: "", city: "", pincode: "" };

const Account = () => {
  const navigate = useNavigate();
  const { language, setLanguage, languages, t } = useLanguage();
  const { wishlist, toggleWishlist, addToCart } = useShop();

  const user = getUser() || {};
  const email = user.email;

  const [openPanel, setOpenPanel] = useState(null); // edit | address | language
  const [profile, setProfile] = useState(getProfile());
  const [editForm, setEditForm] = useState({
    firstName: profile.firstName || "",
    lastName: profile.lastName || "",
  });
  const [profileMsg, setProfileMsg] = useState("");

  const [addresses, setAddresses] = useState(() => getAddresses(email));
  const [addrMode, setAddrMode] = useState(null); // null | "new" | address id
  const [addrForm, setAddrForm] = useState(emptyAddress);
  const [addrError, setAddrError] = useState("");

  // Email change state
  const [emailStep, setEmailStep] = useState("idle"); // idle | enter | otp
  const [newEmail, setNewEmail] = useState("");
  const [emailOtp, setEmailOtp] = useState("");
  const [emailMsg, setEmailMsg] = useState({ type: "", text: "" });
  const [emailBusy, setEmailBusy] = useState(false);
  const {
    secondsLeft: emailOtpSecondsLeft,
    isExpired: emailOtpExpired,
    startTimer: startEmailOtpTimer,
    forceExpire: forceEmailOtpExpire,
    resetTimer: resetEmailOtpTimer,
  } = useOtpTimer(OTP_EXPIRY_SECONDS);

  const [myOrders, setMyOrders] = useState([]);
  const loggedIn = isLoggedIn();

  useEffect(() => {
    if (!loggedIn) return;
    let active = true;
    api
      .get("/api/orders/mine")
      .then(({ data }) => {
        if (active) setMyOrders(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [loggedIn]);

  if (!loggedIn) {
    return <Navigate to="/login" replace state={{ from: "/account" }} />;
  }

  const fullName =
    [profile.firstName, profile.lastName].filter(Boolean).join(" ") || user.name || "User";
  const initials = getInitials(fullName) || email?.charAt(0).toUpperCase() || "U";

  // Saved addresses + purane orders ke addresses (duplicate hata kar)
  const seen = new Set(addresses.map((a) => `${a.address}|${a.pincode}`));
  const orderAddresses = [];
  myOrders.forEach((o) => {
    if (!o.address) return;
    const key = `${o.address.address}|${o.address.pincode}`;
    if (seen.has(key)) return;
    seen.add(key);
    orderAddresses.push({ ...o.address, id: `order-${o.id}`, fromOrder: true });
  });
  const allAddresses = [...addresses, ...orderAddresses];

  // ----- Menu -----
  const menuItems = [
    { id: "edit", label: t("editProfile"), desc: t("editProfileDesc"), icon: Pencil },
    {
      id: "address",
      label: t("savedAddress"),
      desc: `${allAddresses.length} ${t("addressWord")}`,
      icon: MapPin,
    },
    { id: "language", label: t("changeLanguage"), desc: language, icon: Languages },
    {
      id: "wishlist",
      label: t("wishlistLabel"),
      desc: `${wishlist.length} ${t("itemsWord")}`,
      icon: Heart,
    },
    {
      id: "orders",
      label: t("myOrders"),
      desc: `${myOrders.length} ${t("orderWord")}`,
      icon: Package,
    },
  ];

  const handleMenu = (id) => {
    if (id === "orders") {
      navigate("/my-orders");
      return;
    }
    setOpenPanel((prev) => (prev === id ? null : id));
  };

  // ----- Profile name -----
  const saveName = (e) => {
    e.preventDefault();
    saveProfile({ firstName: editForm.firstName.trim(), lastName: editForm.lastName.trim() });
    setProfile(getProfile());
    setProfileMsg(t("saved"));
    setTimeout(() => setProfileMsg(""), 2000);
  };

  // ----- Email change (OTP verify) -----
  const cancelEmail = () => {
    setEmailStep("idle");
    setNewEmail("");
    setEmailOtp("");
    setEmailMsg({ type: "", text: "" });
    resetEmailOtpTimer();
  };

  const requestEmailOtp = async (e) => {
    e?.preventDefault();
    const target = newEmail.trim().toLowerCase();
    if (target === email) {
      setEmailMsg({ type: "err", text: t("sameEmail") });
      return;
    }
    setEmailBusy(true);
    setEmailMsg({ type: "", text: "" });
    try {
      const { data } = await api.post("/api/auth/request-email-change", { newEmail: target });
      setEmailOtp("");
      startEmailOtpTimer(data?.expiresInSeconds || OTP_EXPIRY_SECONDS);
      setEmailStep("otp");
      setEmailMsg({ type: "ok", text: `${t("otpSentTo")} ${target}` });
    } catch (err) {
      setEmailMsg({ type: "err", text: err.response?.data?.message || "Unable to connect to the server" });
    } finally {
      setEmailBusy(false);
    }
  };

  const confirmEmail = async (e) => {
    e.preventDefault();
    if (emailOtpExpired) {
      setEmailMsg({
        type: "err",
        text: "Verification code expired after 2 minutes. Please resend a new code or cancel.",
      });
      return;
    }
    const target = newEmail.trim().toLowerCase();
    setEmailBusy(true);
    try {
      const { data } = await api.post("/api/auth/confirm-email-change", {
        newEmail: target,
        otp: emailOtp,
      });
      migrateUserEmail(email, data.user.email);
      saveSession(data);
      setAddresses(getAddresses(data.user.email));
      cancelEmail();
      setEmailMsg({ type: "ok", text: t("emailUpdated") });
    } catch (err) {
      if (err.response?.data?.expired) {
        forceEmailOtpExpire();
      }
      setEmailMsg({ type: "err", text: err.response?.data?.message || "Failed to verify OTP" });
    } finally {
      setEmailBusy(false);
    }
  };

  // ----- Language -----
  const pickLanguage = (lang) => setLanguage(lang);

  // ----- Addresses -----
  const startAdd = () => {
    setAddrForm({ ...emptyAddress, fullName });
    setAddrError("");
    setAddrMode("new");
  };

  const startEdit = (a) => {
    let target = a;
    // Order wala address pehle saved list me copy hota hai, phir edit khulta hai
    if (a.fromOrder) {
      addAddress(email, {
        fullName: a.fullName,
        phone: a.phone,
        address: a.address,
        city: a.city,
        pincode: a.pincode,
      });
      const fresh = getAddresses(email);
      setAddresses(fresh);
      target = fresh[fresh.length - 1];
    }
    setAddrForm({
      fullName: target.fullName,
      phone: target.phone,
      address: target.address,
      city: target.city,
      pincode: target.pincode,
    });
    setAddrError("");
    setAddrMode(target.id);
  };

  const handleAddrChange = (e) => {
    const { name, value } = e.target;
    const cleaned = name === "phone" || name === "pincode" ? value.replace(/\D/g, "") : value;
    setAddrForm((prev) => ({ ...prev, [name]: cleaned }));
    setAddrError("");
  };

  const saveAddr = (e) => {
    e.preventDefault();
    if (!/^\d{10}$/.test(addrForm.phone)) {
      setAddrError(t("invalidPhone"));
      return;
    }
    if (!/^\d{6}$/.test(addrForm.pincode)) {
      setAddrError(t("invalidPincode"));
      return;
    }
    if (addrMode === "new") {
      addAddress(email, addrForm);
    } else {
      updateAddress(email, addrMode, addrForm);
    }
    setAddresses(getAddresses(email));
    setAddrMode(null);
  };

  const removeAddr = (id) => {
    deleteAddress(email, id);
    setAddresses(getAddresses(email));
  };

  const handleLogout = () => {
    clearSession();
    navigate("/", { replace: true });
  };

  const renderAddressForm = () => (
    <form onSubmit={saveAddr} className="mb-4 space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
      <p className="font-bold text-slate-900">
        {addrMode === "new" ? t("newAddress") : t("editAddress")}
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <input name="fullName" value={addrForm.fullName} onChange={handleAddrChange}
          placeholder={t("fullName")} required className={inputClass} />
        <input name="phone" value={addrForm.phone} onChange={handleAddrChange}
          placeholder={t("phone")} inputMode="numeric" maxLength={10} required className={inputClass} />
        <textarea name="address" value={addrForm.address} onChange={handleAddrChange}
          placeholder={t("addressLine")} rows={2} required className={`${inputClass} sm:col-span-2`} />
        <input name="city" value={addrForm.city} onChange={handleAddrChange}
          placeholder={t("city")} required className={inputClass} />
        <input name="pincode" value={addrForm.pincode} onChange={handleAddrChange}
          placeholder={t("pincode")} inputMode="numeric" maxLength={6} required className={inputClass} />
      </div>
      {addrError && <p className="text-sm text-red-600">{addrError}</p>}
      <div className="flex gap-2">
        <button type="submit"
          className="flex cursor-pointer items-center gap-2 rounded-full bg-[#041E42] px-5 py-2 text-sm font-bold text-white hover:bg-[#0A2E5C]">
          <Save size={14} /> {t("save")}
        </button>
        <button type="button" onClick={() => setAddrMode(null)}
          className="rounded-full border border-slate-200 px-5 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100">
          {t("cancel")}
        </button>
      </div>
    </form>
  );

  return (
    <div className="min-h-screen bg-slate-50 pb-10 text-slate-900">

      {/* HEADER */}
      <section className="border-b border-slate-200 bg-gradient-to-r from-slate-50 via-white to-amber-50/60 py-4">
        <div className="mx-auto flex max-w-[900px] items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#041E42] to-[#FF9F0A] text-sm font-black text-white shadow-sm">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#D97706]">{t("myAccount")}</p>
              <h1 className="truncate text-lg font-black tracking-tight text-slate-900 sm:text-2xl">{fullName}</h1>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="flex shrink-0 items-center gap-1.5 rounded-full bg-red-500 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-red-600 sm:gap-2 sm:px-4 sm:text-sm"
          >
            <LogOut size={15} /> {t("logout")}
          </button>
        </div>
      </section>

      <div className="mx-auto max-w-[900px] px-3 py-5 sm:px-6 sm:py-6">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white sm:rounded-3xl">
          {menuItems.map((item, index) => {
            const Icon = item.icon;
            const open = openPanel === item.id;
            return (
              <div key={item.id} className={index > 0 ? "border-t border-slate-100" : ""}>
                <button
                  onClick={() => handleMenu(item.id)}
                  className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition hover:bg-slate-50 sm:gap-4 sm:px-6 sm:py-4"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-50 text-[#D97706] sm:h-10 sm:w-10">
                    <Icon size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-slate-900 sm:text-base">{item.label}</p>
                    <p className="truncate text-xs text-slate-500 sm:text-sm">{item.desc}</p>
                  </div>
                  {item.id === "orders" || !open ? (
                    <ChevronRight size={18} className="shrink-0 text-slate-400" />
                  ) : (
                    <ChevronDown size={18} className="shrink-0 text-slate-400" />
                  )}
                </button>

                {open && (
                  <div className="border-t border-slate-100 bg-slate-50 px-4 py-4 sm:px-6 sm:py-5">

                    {/* EDIT PROFILE */}
                    {item.id === "edit" && (
                      <div className="space-y-6">
                        <form onSubmit={saveName} className="space-y-4">
                          <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                              <label className="mb-1 block text-sm font-medium text-slate-700">{t("firstName")}</label>
                              <input value={editForm.firstName} required className={inputClass}
                                onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })} />
                            </div>
                            <div>
                              <label className="mb-1 block text-sm font-medium text-slate-700">{t("lastName")}</label>
                              <input value={editForm.lastName} className={inputClass}
                                onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })} />
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <button type="submit"
                              className="flex cursor-pointer items-center gap-2 rounded-full bg-[#041E42] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0A2E5C]">
                              <Save size={16} /> {t("save")}
                            </button>
                            {profileMsg && <span className="text-sm font-bold text-green-600">{profileMsg}</span>}
                          </div>
                        </form>

                        {/* EMAIL */}
                        <div>
                          <label className="mb-1 block text-sm font-medium text-slate-700">{t("email")}</label>
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-600">
                            <span className="flex items-center gap-2">
                              <Mail size={16} /> {email}
                            </span>
                            {emailStep === "idle" && (
                              <button
                                type="button"
                                onClick={() => setEmailStep("enter")}
                                className="cursor-pointer rounded-full border border-[#041E42] px-3 py-1 text-xs font-bold text-[#041E42] hover:bg-amber-50"
                              >
                                {t("changeEmail")}
                              </button>
                            )}
                          </div>
                          {emailStep === "idle" && <p className="mt-1 text-xs text-slate-400">{t("emailHint")}</p>}
                        </div>

                        {emailStep === "enter" && (
                          <form onSubmit={requestEmailOtp} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
                            <input type="email" required value={newEmail} placeholder={t("newEmail")}
                              onChange={(e) => setNewEmail(e.target.value)} className={inputClass} />
                            <div className="flex gap-2">
                              <button type="submit" disabled={emailBusy}
                                className="flex cursor-pointer items-center gap-2 rounded-full bg-[#041E42] px-5 py-2 text-sm font-bold text-white hover:bg-[#0A2E5C] disabled:opacity-50">
                                {emailBusy && <Loader2 size={14} className="animate-spin" />} {t("sendOtp")}
                              </button>
                              <button type="button" onClick={cancelEmail}
                                className="rounded-full border border-slate-200 px-5 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100">
                                {t("cancel")}
                              </button>
                            </div>
                          </form>
                        )}

                        {emailStep === "otp" && (
                          <form onSubmit={confirmEmail} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-sm text-slate-600">
                                {t("otpSentTo")} <span className="font-bold text-slate-900">{newEmail}</span>
                              </p>
                              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                                emailOtpExpired ? "bg-red-100 text-red-700" : "bg-amber-50 text-[#041E42]"
                              }`}>
                                <Clock size={12} />
                                {emailOtpExpired ? "Expired" : formatCountdown(emailOtpSecondsLeft)}
                              </span>
                            </div>

                            {emailOtpExpired ? (
                              <div className="space-y-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                                <p className="font-semibold">
                                  Your 2-minute verification code has expired. Resend a new code or try again.
                                </p>
                                <div className="flex flex-wrap gap-2">
                                  <button type="button" onClick={requestEmailOtp} disabled={emailBusy}
                                    className="flex cursor-pointer items-center gap-1.5 rounded-full bg-[#FF9F0A] px-4 py-1.5 font-bold text-[#041E42] hover:bg-[#F59E0B] disabled:opacity-50">
                                    {emailBusy && <Loader2 size={13} className="animate-spin" />} Resend Code
                                  </button>
                                  <button type="button" onClick={cancelEmail}
                                    className="rounded-full border border-slate-200 bg-white px-4 py-1.5 font-bold text-slate-700 hover:bg-slate-100">
                                    {t("cancel")}
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <>
                                <input type="text" inputMode="numeric" maxLength={6} required value={emailOtp}
                                  placeholder={t("enterOtp")}
                                  onChange={(e) => setEmailOtp(e.target.value.replace(/\D/g, ""))}
                                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-center text-lg tracking-[0.5em] outline-none focus:border-[#041E42]" />
                                <div className="flex flex-wrap gap-2">
                                  <button type="submit" disabled={emailBusy || emailOtp.length !== 6}
                                    className="flex cursor-pointer items-center gap-2 rounded-full bg-[#041E42] px-5 py-2 text-sm font-bold text-white hover:bg-[#0A2E5C] disabled:opacity-50">
                                    {emailBusy && <Loader2 size={14} className="animate-spin" />} {t("verifyOtp")}
                                  </button>
                                  <button type="button" onClick={cancelEmail}
                                    className="rounded-full border border-slate-200 px-5 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100">
                                    {t("cancel")}
                                  </button>
                                </div>
                              </>
                            )}
                          </form>
                        )}

                        {emailMsg.text && (
                          <p className={`text-sm font-bold ${emailMsg.type === "err" ? "text-red-600" : "text-green-600"}`}>
                            {emailMsg.text}
                          </p>
                        )}
                      </div>
                    )}

                    {/* SAVED ADDRESS */}
                    {item.id === "address" && (
                      <div>
                        {addrMode !== null && renderAddressForm()}

                        {addrMode === null && (
                          <button onClick={startAdd}
                            className="mb-4 flex cursor-pointer items-center gap-2 rounded-full border border-[#041E42] px-4 py-2 text-sm font-bold text-[#041E42] hover:bg-amber-50">
                            <Plus size={16} /> {t("addAddress")}
                          </button>
                        )}

                        {allAddresses.length === 0 ? (
                          <p className="text-sm text-slate-500">{t("noAddress")}</p>
                        ) : (
                          <div className="space-y-3">
                            {allAddresses.map((a) => (
                              <div key={a.id} className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 text-sm">
                                <div>
                                  <p className="font-bold text-slate-900">
                                    {a.fullName}
                                    {a.fromOrder && (
                                      <span className="ml-2 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-[#D97706]">
                                        {t("fromOrder")}
                                      </span>
                                    )}
                                  </p>
                                  <p className="text-slate-600">{a.address}, {a.city} - {a.pincode}</p>
                                  <p className="text-slate-500">{t("phoneLabel")}: {a.phone}</p>
                                </div>
                                <div className="flex shrink-0 items-center gap-2">
                                  <button
                                    onClick={() => startEdit(a)}
                                    title={t("edit")}
                                    aria-label={t("edit")}
                                    className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 text-slate-600 hover:border-[#041E42] hover:text-[#041E42]"
                                  >
                                    <Pencil size={13} />
                                  </button>
                                  {!a.fromOrder && (
                                    <button onClick={() => removeAddr(a.id)}
                                      className="flex items-center gap-1 rounded-full border border-red-200 px-2.5 py-1 text-xs font-bold text-red-600 hover:bg-red-50">
                                      <Trash2 size={12} /> {t("delete")}
                                    </button>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* LANGUAGE */}
                    {item.id === "language" && (
                      <div>
                        <p className="mb-3 text-sm text-slate-500">{t("languageHint")}</p>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {languages.map((lang) => (
                            <button
                              key={lang}
                              onClick={() => pickLanguage(lang)}
                              className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left text-sm transition ${
                                language === lang
                                  ? "border-[#041E42] bg-amber-50 font-bold text-[#041E42]"
                                  : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                              }`}
                            >
                              {lang}
                              {language === lang && <Check size={16} />}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* WISHLIST */}
                    {item.id === "wishlist" && (
                      <div>
                        {wishlist.length === 0 ? (
                          <p className="text-sm text-slate-500">{t("wishlistEmpty")}</p>
                        ) : (
                          <div className="space-y-3">
                            {wishlist.map((p) => (
                              <div
                                key={p.id || p.name}
                                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 text-sm"
                              >
                                <Link
                                  to={`/product/${p.id}`}
                                  className="flex min-w-0 flex-1 items-center gap-3"
                                >
                                  <img
                                    src={p.image}
                                    alt={p.name}
                                    className="h-12 w-12 shrink-0 rounded-lg bg-slate-50 object-contain p-1"
                                    onError={(e) => {
                                      e.target.style.display = "none";
                                    }}
                                  />
                                  <div className="min-w-0">
                                    <p className="truncate font-bold text-slate-900">
                                      {p.name}
                                    </p>
                                    <p className="font-black text-[#041E42]">
                                      {formatPrice(toNumber(p.price))}
                                    </p>
                                  </div>
                                </Link>
                                <div className="flex shrink-0 items-center gap-2">
                                  <AddToCartButton
                                    onAdd={() => addToCart(p)}
                                    label={t("addToCart")}
                                    iconSize={12}
                                    className="gap-1 rounded-full px-3 py-1.5 text-xs"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => toggleWishlist(p)}
                                    aria-label="Remove from wishlist"
                                    className="rounded-full border border-red-200 p-1.5 text-red-500 hover:bg-red-50"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default Account;