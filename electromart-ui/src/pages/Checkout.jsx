import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { MapPin, CreditCard, Banknote, Smartphone, Loader2, Pencil, Check } from "lucide-react";
import { useShop } from "../context/ShopContext";
import { useLanguage } from "../context/LanguageContext";
import { formatPrice, toNumber } from "../data/products";
import { getUser } from "../utils/auth";
import { getAddresses, addAddress, updateAddress } from "../utils/addresses";
import { lookupPincode } from "../utils/pincode";
import api from "../api/axios";

// Apna real UPI ID yahan daalo. Isi par payment aayega.
const MERCHANT_VPA = "chandanpandit9478@ibl";
const MERCHANT_NAME = "ElectroMart";

const paymentOptions = [
  { id: "cod", labelKey: "cod", icon: Banknote },
  { id: "upi", labelKey: "payUpi", icon: Smartphone },
  { id: "card", labelKey: "payCard", icon: CreditCard },
];

const inputClass =
  "w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-[#041E42] focus:ring-2 focus:ring-amber-100";

const emptyForm = { fullName: "", phone: "", address: "", city: "", pincode: "" };

const Checkout = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { cart, buyNowItem, clearCart, clearBuyNow } = useShop();

  const user = getUser();
  const email = user?.email;

  // Buy Now item ho to sirf wahi, warna poora cart
  const items = buyNowItem ? [buyNowItem] : cart;

  const subtotal = items.reduce((sum, item) => sum + toNumber(item.price) * item.qty, 0);
  const delivery = subtotal === 0 || subtotal >= 999 ? 0 : 49;
  const total = subtotal + delivery;

  // ----- Saved addresses (saved list + purane orders ke address) -----
  const [savedAddresses, setSavedAddresses] = useState(() => getAddresses(email));
  const [pastOrders, setPastOrders] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [editingId, setEditingId] = useState(null);

  useEffect(() => {
    let active = true;
    api
      .get("/api/orders/mine")
      .then(({ data }) => {
        if (active) setPastOrders(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const seen = new Set(savedAddresses.map((a) => `${a.address}|${a.pincode}`));
  const orderAddresses = [];
  pastOrders
    .filter((o) => o.address)
    .forEach((o) => {
      const key = `${o.address.address}|${o.address.pincode}`;
      if (seen.has(key)) return;
      seen.add(key);
      orderAddresses.push({ ...o.address, id: `order-${o.id}`, fromOrder: true });
    });
  const allAddresses = [...savedAddresses, ...orderAddresses];

  // ----- Form -----
  const [form, setForm] = useState({ ...emptyForm, fullName: user?.name || "" });
  const [payment, setPayment] = useState("cod");
  const [utr, setUtr] = useState("");
  const [error, setError] = useState("");
  const [pincodeInfo, setPincodeInfo] = useState({ code: "", status: "" });
  const [placing, setPlacing] = useState(false);

  const isValidPincode = /^\d{6}$/.test(form.pincode);
  const pincodeLoading = isValidPincode && pincodeInfo.code !== form.pincode;
  const pincodeStatus = isValidPincode && pincodeInfo.code === form.pincode ? pincodeInfo.status : "";

  // Pincode 6 digit hone par city fetch karo
  useEffect(() => {
    if (!isValidPincode) return;

    const controller = new AbortController();

    const fetchCity = async () => {
      try {
        const result = await lookupPincode(form.pincode, controller.signal);
        if (result.found && result.city) {
          setForm((prev) => ({ ...prev, city: result.city }));
          setPincodeInfo({
            code: form.pincode,
            status: [result.city, result.state].filter(Boolean).join(", "),
          });
        } else if (result.found && result.state) {
          setPincodeInfo({ code: form.pincode, status: result.state });
        } else {
          setPincodeInfo({
            code: form.pincode,
            status: "Pincode details not found. Please enter your city manually.",
          });
        }
      } catch (err) {
        if (err.name !== "AbortError") {
          setPincodeInfo({
            code: form.pincode,
            status: "Could not verify pincode. Please enter your city manually.",
          });
        }
      }
    };

    fetchCity();
    return () => controller.abort();
  }, [form.pincode, isValidPincode]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    const cleaned = name === "phone" || name === "pincode" ? value.replace(/\D/g, "") : value;
    setForm((prev) => ({ ...prev, [name]: cleaned }));
    setError("");
  };

  const validate = () => {
    if (!/^\d{10}$/.test(form.phone)) return "Phone number must be 10 digits";
    if (!/^\d{6}$/.test(form.pincode)) return "Pincode must be 6 digits";
    return "";
  };

  // ----- Saved address: select aur edit -----
  const selectAddress = (a) => {
    setSelectedId(a.id);
    setEditingId(null);
    setForm({
      fullName: a.fullName,
      phone: a.phone,
      address: a.address,
      city: a.city,
      pincode: a.pincode,
    });
    setError("");
  };

  const startEdit = (a) => {
    selectAddress(a);
    setEditingId(a.id);
  };

  const saveEdit = () => {
    const msg = validate();
    if (msg) {
      setError(msg);
      return;
    }
    if (String(editingId).startsWith("order-")) {
      // Order wala address pehli baar saved list me jayega
      addAddress(email, form);
    } else {
      updateAddress(email, editingId, form);
    }
    setSavedAddresses(getAddresses(email));
    setSelectedId(null);
    setEditingId(null);
  };

  // ----- Place order (backend API) -----
  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setError("");

    const msg = validate();
    if (msg) {
      setError(msg);
      return;
    }
    if (payment === "upi" && !/^[0-9A-Za-z]{8,22}$/.test(utr.trim())) {
      setError("Please enter a valid UPI transaction ID (UTR) after payment");
      return;
    }
    if (!items.length) {
      setError("Your cart is empty");
      return;
    }

    setPlacing(true);
    try {
      const { data } = await api.post("/api/orders", {
        items: items.map((item) => ({ productId: item.id, qty: item.qty })),
        address: form,
        payment,
        paymentRef: payment === "upi" ? utr.trim() : "",
      });

      if (buyNowItem) {
        clearBuyNow();
      } else {
        clearCart();
      }

      navigate(`/order-success/${data.orderNumber}`, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Failed to place order. Please try again.");
      setPlacing(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-[1400px] px-4 py-24 text-center sm:px-6">
        <h1 className="text-2xl font-black text-slate-900">{t("checkoutEmpty")}</h1>
        <Link to="/" className="mt-4 inline-block font-bold text-[#041E42] hover:text-[#D97706]">
          {t("continueShopping")}
        </Link>
      </div>
    );
  }

  const upiLink = `upi://pay?pa=${MERCHANT_VPA}&pn=${encodeURIComponent(MERCHANT_NAME)}&am=${total}&cu=INR&tn=${encodeURIComponent("ElectroMart order")}`;

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 sm:py-10">
      <h1 className="mb-5 text-2xl font-black text-slate-900 sm:mb-8 sm:text-3xl">
        {t("checkoutTitle")}
      </h1>

      <form onSubmit={handlePlaceOrder} className="grid gap-6 lg:grid-cols-3 lg:gap-8">

        {/* LEFT: saved addresses, address + QR (side by side), payment */}
        <div className="space-y-5 lg:col-span-2">

          {/* SAVED ADDRESSES */}
          {allAddresses.length > 0 && (
            <div className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6">
              <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-slate-900">
                <MapPin size={18} className="text-[#FF9F0A]" /> {t("savedAddresses")}
              </h2>

              <div className="space-y-2">
                {allAddresses.map((a) => {
                  const active = selectedId === a.id;
                  return (
                    <div
                      key={a.id}
                      className={`rounded-2xl border p-3 transition ${
                        active ? "border-[#041E42] bg-amber-50/70" : "border-slate-200"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => selectAddress(a)}
                        className="w-full text-left"
                      >
                        <p className="flex items-center gap-2 text-sm font-bold text-slate-900">
                          {a.fullName}
                          {active && <Check size={14} className="text-[#D97706]" />}
                        </p>
                        <p className="text-xs text-slate-600 sm:text-sm">
                          {a.address}, {a.city} - {a.pincode}
                        </p>
                        <p className="text-xs text-slate-500">Phone: {a.phone}</p>
                      </button>

                      <button
                        type="button"
                        onClick={() => startEdit(a)}
                        className="mt-2 flex cursor-pointer items-center gap-1 rounded-full border border-slate-200 px-3 py-1 text-xs font-bold text-slate-700 hover:border-[#041E42] hover:text-[#041E42]"
                      >
                        <Pencil size={12} /> Edit
                      </button>

                      {editingId === a.id && (
                        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-white p-2 text-xs text-slate-600">
                          Update the address below, then:
                          <button
                            type="button"
                            onClick={saveEdit}
                            className="rounded-full bg-[#041E42] px-3 py-1 font-bold text-white hover:bg-[#0A2E5C]"
                          >
                            Save changes
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="rounded-full border border-slate-200 px-3 py-1 font-bold text-slate-700"
                          >
                            Cancel
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ADDRESS + QR: UPI select hone par QR address ke right side me */}
          <div className={`grid gap-5 ${payment === "upi" ? "md:grid-cols-2" : ""}`}>

            {/* DELIVERY ADDRESS FORM */}
            <div className="h-fit rounded-3xl border border-slate-200 bg-white p-4 sm:p-6">
              <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-900">
                <MapPin size={18} className="text-[#FF9F0A]" /> {t("deliveryAddress")}
              </h2>

              <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
                <input
                  name="fullName"
                  value={form.fullName}
                  onChange={handleChange}
                  placeholder={t("fullName")}
                  required
                  className={inputClass}
                />
                <input
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder={t("phone")}
                  inputMode="numeric"
                  maxLength={10}
                  required
                  className={inputClass}
                />
                <textarea
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  placeholder={t("addressLine")}
                  rows={3}
                  required
                  className={`${inputClass} sm:col-span-2`}
                />
                <div>
                  <input
                    name="pincode"
                    value={form.pincode}
                    onChange={handleChange}
                    placeholder={t("pincode")}
                    inputMode="numeric"
                    maxLength={6}
                    required
                    className={inputClass}
                  />
                  {pincodeStatus && <p className="mt-1 text-xs text-slate-500">{pincodeStatus}</p>}
                </div>
                <div className="relative">
                  <input
                    name="city"
                    value={form.city}
                    onChange={handleChange}
                    placeholder={t("city")}
                    required
                    className={inputClass}
                  />
                  {pincodeLoading && (
                    <Loader2 size={16} className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-slate-400" />
                  )}
                </div>
              </div>
            </div>

            {/* UPI QR (address ke right side) */}
            {payment === "upi" && (
              <div className="h-fit rounded-3xl border border-slate-200 bg-slate-50 p-4 text-center sm:p-6">
                <p className="text-sm text-slate-600">
                  Scan this QR using any UPI app (GPay, PhonePe, Paytm) to pay{" "}
                  <span className="font-black text-slate-900">{formatPrice(total)}</span>.
                </p>
                <div className="mt-3 inline-block rounded-2xl bg-white p-3">
                  <QRCodeSVG value={upiLink} size={160} includeMargin />
                </div>
                <p className="mt-2 text-xs text-slate-500">UPI ID: {MERCHANT_VPA}</p>

                <div className="mt-4 text-left">
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    UPI transaction ID (UTR)
                  </label>
                  <input
                    value={utr}
                    onChange={(e) => {
                      setUtr(e.target.value);
                      setError("");
                    }}
                    placeholder="Enter transaction ID shown in your UPI app"
                    className={inputClass}
                  />
                  <p className="mt-1 text-xs text-slate-500">
                    Enter the transaction ID generated after completing payment. Your order will be verified using this ID.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* PAYMENT */}
          <div className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6">
            <h2 className="mb-4 text-base font-bold text-slate-900">{t("paymentMethod")}</h2>
            <div className="space-y-2">
              {paymentOptions.map((opt) => {
                const Icon = opt.icon;
                const active = payment === opt.id;
                return (
                  <label
                    key={opt.id}
                    className={`flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 transition ${
                      active ? "border-[#041E42] bg-amber-50/70" : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment"
                      value={opt.id}
                      checked={active}
                      onChange={() => {
                        setPayment(opt.id);
                        setError("");
                      }}
                      className="accent-[#041E42]"
                    />
                    <Icon size={18} className="text-slate-500" />
                    <span className="font-medium text-slate-800">{t(opt.labelKey)}</span>
                  </label>
                );
              })}
            </div>

            {payment === "card" && (
              <p className="mt-3 text-xs text-slate-400">{t("cardNotice")}</p>
            )}
          </div>
        </div>

        {/* RIGHT: summary */}
        <div className="h-fit rounded-3xl border border-slate-200 bg-white p-4 sm:p-6">
          <h2 className="mb-4 text-base font-bold text-slate-900 sm:text-lg">{t("orderSummary")}</h2>

          <div className="space-y-3 border-b border-slate-200 pb-4">
            {items.map((item) => (
              <div key={item.id} className="flex items-center gap-3">
                <img
                  src={item.image}
                  alt={item.name}
                  className="h-12 w-12 rounded-lg bg-slate-50 object-contain p-1"
                  onError={(e) => { e.target.style.display = "none"; }}
                />
                <div className="min-w-0 flex-1 text-sm">
                  <p className="line-clamp-1 font-medium text-slate-900">{item.name}</p>
                  <p className="text-slate-500">{t("qtyLabel")}: {item.qty}</p>
                </div>
                <p className="shrink-0 text-sm font-bold">{formatPrice(toNumber(item.price) * item.qty)}</p>
              </div>
            ))}
          </div>

          <div className="space-y-2 py-4 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>{t("subtotal")}</span>
              <span>{formatPrice(subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>{t("deliveryFee")}</span>
              <span className={delivery === 0 ? "font-bold text-green-600" : ""}>
                {delivery === 0 ? t("free") : formatPrice(delivery)}
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-black text-slate-900">
              <span>{t("total")}</span>
              <span>{formatPrice(total)}</span>
            </div>
          </div>

          {error && (
            <p className="mb-3 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={placing}
            className="w-full cursor-pointer rounded-full bg-gradient-to-r from-[#FF9F0A] to-[#EA580C] py-3 font-bold text-white shadow-md shadow-amber-500/25 transition hover:opacity-95 disabled:opacity-50"
          >
            {placing ? t("placingOrder") : `${t("placeOrder")} (${formatPrice(total)})`}
          </button>
        </div>
      </form>
    </div>
  );
};

export default Checkout;