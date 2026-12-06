import { useEffect, useMemo, useState } from "react";
import { Pencil, Trash2, Plus, AlertTriangle, Loader2 } from "lucide-react";
import { fetchAdminProducts, deleteProduct, deleteAllProducts } from "../../api/admin";
import { clearProductCache, formatPrice, isProductOnDeal } from "../../data/products";
import AdminProductModal from "../../components/AdminProductModal";
import LoadingSpinner from "../../components/LoadingSpinner";

const AdminProducts = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(null);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const [deletingAll, setDeletingAll] = useState(false);
  const [error, setError] = useState("");

  const load = () => {
    setLoading(true);
    fetchAdminProducts()
      .then(setProducts)
      .catch(() => setError("Failed to load products"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    let active = true;
    fetchAdminProducts()
      .then((list) => {
        if (active) setProducts(list);
      })
      .catch(() => {
        if (active) setError("Failed to load products");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) => p.name.toLowerCase().includes(q) || p.category.includes(q));
  }, [products, search]);

  const handleDelete = async (p) => {
    if (!window.confirm(`Delete "${p.name}"?`)) return;
    try {
      await deleteProduct(p.id);
      clearProductCache();
      load();
    } catch {
      setError("Failed to delete product");
    }
  };

  const handleDeleteAll = async () => {
    setDeletingAll(true);
    setError("");
    try {
      await deleteAllProducts();
      clearProductCache();
      setConfirmDeleteAll(false);
      setProducts([]);
      load();
    } catch {
      setError("Failed to delete all products");
    } finally {
      setDeletingAll(false);
    }
  };

  const handleSaved = () => {
    setModal(null);
    load();
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search products..."
          className="w-full max-w-sm rounded-full border border-slate-200 bg-white px-4 py-2 text-sm outline-none focus:border-[#041E42]"
        />
        <button
          onClick={() => setModal({ product: null })}
          className="flex cursor-pointer items-center gap-2 rounded-full bg-[#041E42] px-5 py-2 text-sm font-bold text-[#FF9F0A] hover:bg-[#0A2E5C]"
        >
          <Plus size={16} /> Add Product
        </button>
      </div>

      {error && (
        <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-600">{error}</p>
      )}

      {loading ? (
        <LoadingSpinner label="Loading products..." className="py-16" />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-left text-slate-500">
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Rating</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {p.name}
                    {isProductOnDeal(p) && (
                      <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                        Deal
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 capitalize text-slate-600">{p.category}</td>
                  <td className="px-4 py-3 font-bold">{formatPrice(p.price)}</td>
                  <td className="px-4 py-3">{p.rating}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => setModal({ product: p })}
                        className="flex cursor-pointer items-center gap-1 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-[#041E42] hover:text-[#041E42]"
                      >
                        <Pencil size={12} /> Edit
                      </button>
                      <button
                        onClick={() => handleDelete(p)}
                        className="flex items-center gap-1 rounded-full border border-red-200 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50"
                      >
                        <Trash2 size={12} /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <p className="py-10 text-center text-slate-500">No products found.</p>
          )}
        </div>
      )}

      {!loading && products.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200/80 bg-red-50/60 px-4 py-3.5 sm:px-5">
          <div>
            <p className="text-sm font-bold text-slate-900">
              Total Products: {products.length}
            </p>
            <p className="text-xs text-slate-500">
              Permanently remove all products from the store catalog.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setConfirmDeleteAll(true)}
            className="flex cursor-pointer items-center gap-2 rounded-full bg-red-600 px-5 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-red-700"
          >
            <Trash2 size={15} /> Delete All Products
          </button>
        </div>
      )}

      {confirmDeleteAll && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-red-100 text-red-600">
              <AlertTriangle size={22} />
            </div>
            <h2 className="text-lg font-black text-slate-900">Delete All Products?</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              Are you sure you want to permanently delete all{" "}
              <span className="font-bold text-slate-900">{products.length}</span> products from the
              database? This action cannot be undone.
            </p>
            <div className="mt-5 flex flex-wrap justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmDeleteAll(false)}
                disabled={deletingAll}
                className="cursor-pointer rounded-full border border-slate-200 px-5 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteAll}
                disabled={deletingAll}
                className="flex cursor-pointer items-center gap-2 rounded-full bg-red-600 px-5 py-2 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deletingAll && <Loader2 size={15} className="animate-spin" />}
                <span>{deletingAll ? "Deleting..." : "Yes, Delete All"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {modal && (
        <AdminProductModal
          product={modal.product}
          onClose={() => setModal(null)}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
};

export default AdminProducts;
