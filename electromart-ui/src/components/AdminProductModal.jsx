import { useState } from "react";
import { X } from "lucide-react";
import { createProduct, updateProduct } from "../api/admin";
import { clearProductCache, isProductOnDeal } from "../data/products";

const CATEGORIES = ["mobile", "laptop", "audio", "fridge", "tv", "wearables"];

const specsToText = (specs = {}) =>
  Object.entries(specs || {})
    .map(([k, v]) => `${k}: ${v}`)
    .join("\n");

const textToSpecs = (text) =>
  Object.fromEntries(
    text
      .split("\n")
      .map((line) => line.split(":"))
      .filter((parts) => parts.length >= 2 && parts[0].trim())
      .map(([key, ...rest]) => [key.trim(), rest.join(":").trim()])
  );

const inputClass =
  "w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#041E42]";

const AdminProductModal = ({ product, onClose, onSaved }) => {
  const isNew = !product;

  const [form, setForm] = useState({
    name: product?.name || "",
    category: product?.category || "mobile",
    price: product ? String(product.price) : "",
    oldPrice: product?.oldPrice ? String(product.oldPrice) : "",
    rating: product ? String(product.rating) : "4",
    reviews: product ? String(product.reviews) : "0",
    image: product?.image || "",
    badge: product?.badge || "",
    isDeal: product ? isProductOnDeal(product) : false,
    specs: specsToText(product?.specs),
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSave = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");

    const payload = {
      name: form.name.trim(),
      category: form.category,
      price: Number(form.price),
      oldPrice: Number(form.oldPrice) || 0,
      rating: Number(form.rating) || 0,
      reviews: Number(form.reviews) || 0,
      image: form.image.trim(),
      badge: form.badge.trim(),
      isDeal: Boolean(form.isDeal),
      specs: textToSpecs(form.specs),
    };

    try {
      if (isNew) {
        await createProduct(payload); // POST /api/admin/products → database me save
      } else {
        await updateProduct(product.id, payload); // PUT → database me update
      }
      clearProductCache(); // store ka cache reset
      onSaved();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save product");
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <form
        onSubmit={handleSave}
        className="max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-2xl bg-white p-5 shadow-xl"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            {isNew ? "Add new product" : "Edit product"}
          </h2>
          <button type="button" onClick={onClose} className="rounded-full p-1 text-slate-500 hover:bg-slate-100">
            <X size={18} />
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-sm font-medium text-slate-700">Name</label>
            <input name="name" value={form.name} onChange={handleChange} required className={inputClass} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Category</label>
            <select name="category" value={form.category} onChange={handleChange} className={inputClass}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Price (₹)</label>
            <input name="price" type="number" value={form.price} onChange={handleChange} required className={inputClass} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Old price (₹)</label>
            <input name="oldPrice" type="number" value={form.oldPrice} onChange={handleChange} className={inputClass} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Rating (0-5)</label>
            <input name="rating" type="number" step="0.1" min="0" max="5" value={form.rating} onChange={handleChange} className={inputClass} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Reviews</label>
            <input name="reviews" type="number" value={form.reviews} onChange={handleChange} className={inputClass} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Badge</label>
            <input name="badge" value={form.badge} onChange={handleChange} placeholder="Best Seller" className={inputClass} />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-sm font-medium text-slate-700">Image path</label>
            <input name="image" value={form.image} onChange={handleChange} placeholder="/images/product-phone.jpg" className={inputClass} />
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700 sm:col-span-2">
            <input
              type="checkbox"
              checked={form.isDeal}
              onChange={(e) => setForm({ ...form, isDeal: e.target.checked })}
              className="h-4 w-4 accent-[#041E42]"
            />
            Show in Today&apos;s Deals
          </label>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Specs (one "Key: Value" per line)
            </label>
            <textarea
              name="specs"
              rows={5}
              value={form.specs}
              onChange={handleChange}
              placeholder={"Processor: Intel Core i5\nRAM: 16 GB"}
              className={`${inputClass} font-mono`}
            />
          </div>
        </div>

        {error && (
          <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-600">{error}</p>
        )}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-slate-200 px-5 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className="cursor-pointer rounded-full bg-[#041E42] px-5 py-2 text-sm font-bold text-white hover:bg-[#0A2E5C] disabled:opacity-50"
          >
            {busy ? "Saving..." : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AdminProductModal;