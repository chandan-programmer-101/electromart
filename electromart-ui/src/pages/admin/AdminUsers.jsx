import { useEffect, useMemo, useState } from "react";
import { Eye, X } from "lucide-react";
import { fetchAdminUsers } from "../../api/admin";

const UserModal = ({ user, onClose }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
    <div className="w-full max-w-md space-y-4 rounded-2xl bg-white p-5 shadow-xl">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-900">User details</h2>
        <button onClick={onClose} className="rounded-full p-1 text-slate-500 hover:bg-slate-100">
          <X size={18} />
        </button>
      </div>

      <div className="space-y-3 text-sm">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Name</p>
          <p className="font-medium text-slate-900">{user.name || "—"}</p>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Email</p>
          <p className="font-medium text-slate-900">{user.email || "—"}</p>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Phone</p>
          <p className="font-medium text-slate-900">{user.phone || "No phone number on file"}</p>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Address</p>
          <p className="font-medium text-slate-900">
            {user.address
              ? `${user.address}, ${user.city} - ${user.pincode}`
              : "No address on file (no orders placed yet)"}
          </p>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Total orders</p>
          <p className="font-medium text-slate-900">{user.orderCount}</p>
        </div>
      </div>

      <button
        onClick={onClose}
        className="w-full cursor-pointer rounded-full bg-[#041E42] py-2.5 text-sm font-bold text-white hover:bg-[#0A2E5C]"
      >
        Close
      </button>
    </div>
  </div>
);

const AdminUsers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchAdminUsers()
      .then(setUsers)
      .catch(() => setError("Failed to load users"))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.phone.includes(q)
    );
  }, [users, search]);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, email, or phone..."
          className="w-full max-w-sm rounded-full border border-slate-200 bg-white px-4 py-2 text-sm outline-none focus:border-[#041E42]"
        />
        <p className="text-sm text-slate-600">{filtered.length} users</p>
      </div>

      {error && (
        <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-600">{error}</p>
      )}

      {loading ? (
        <p className="py-16 text-center text-slate-500">Loading users...</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-left text-slate-500">
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Orders</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filtered.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3 font-medium text-slate-900">{u.name}</td>
                  <td className="px-4 py-3 text-slate-600">{u.email}</td>
                  <td className="px-4 py-3 text-slate-600">{u.phone || "—"}</td>
                  <td className="px-4 py-3">{u.orderCount}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end">
                      <button
                        onClick={() => setSelected(u)}
                        className="flex cursor-pointer items-center gap-1 rounded-full bg-[#041E42] px-3 py-1.5 text-xs font-bold text-[#FF9F0A] hover:bg-[#0A2E5C]"
                      >
                        <Eye size={13} /> Details
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <p className="py-10 text-center text-slate-500">
              {users.length === 0
                ? "No customer accounts yet."
                : "No users matched your search."}
            </p>
          )}
        </div>
      )}

      {selected && <UserModal user={selected} onClose={() => setSelected(null)} />}
    </div>
  );
};

export default AdminUsers;
