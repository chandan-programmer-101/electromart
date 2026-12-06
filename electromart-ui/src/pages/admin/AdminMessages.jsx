import { useEffect, useState } from "react";
import { Trash2, CheckCircle2, Mail } from "lucide-react";
import {
  fetchAdminMessages,
  updateAdminMessageStatus,
  deleteAdminMessage,
} from "../../api/admin";
import LoadingSpinner from "../../components/LoadingSpinner";

const formatDateTime = (iso) =>
  new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const AdminMessages = () => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetchAdminMessages()
      .then((list) => {
        if (active) setMessages(list);
      })
      .catch(() => {
        if (active) setError("Failed to load messages");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const toggleStatus = async (m) => {
    const next = m.status === "resolved" ? "new" : "resolved";
    try {
      const updated = await updateAdminMessageStatus(m.id, next);
      setMessages((prev) => prev.map((x) => (x.id === m.id ? updated : x)));
    } catch {
      setError("Failed to update status");
    }
  };

  const remove = async (m) => {
    if (!window.confirm(`Delete message from "${m.name}"?`)) return;
    try {
      await deleteAdminMessage(m.id);
      setMessages((prev) => prev.filter((x) => x.id !== m.id));
    } catch {
      setError("Failed to delete message");
    }
  };

  if (loading) return <LoadingSpinner label="Loading messages..." />;

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-900">
          Customer Messages ({messages.length})
        </h2>
      </div>

      {error && (
        <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-600">
          {error}
        </p>
      )}

      {messages.length === 0 ? (
        <p className="py-16 text-center text-slate-500">No contact messages yet.</p>
      ) : (
        <div className="space-y-3">
          {messages.map((m) => (
            <div
              key={m.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-bold text-slate-900">{m.subject}</p>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        m.status === "resolved"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-[#D97706]"
                      }`}
                    >
                      {m.status === "resolved" ? "Resolved" : "New"}
                    </span>
                  </div>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                    <Mail size={12} /> {m.name} ({m.email}) · {formatDateTime(m.createdAt)}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleStatus(m)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:border-[#041E42] hover:text-[#041E42]"
                  >
                    <CheckCircle2 size={13} />
                    {m.status === "resolved" ? "Reopen" : "Mark Resolved"}
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(m)}
                    aria-label="Delete message"
                    className="cursor-pointer rounded-full border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
              <p className="mt-3 whitespace-pre-line text-sm text-slate-700">{m.message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminMessages;
