import api from "./axios";

// ----- Products -----
export const fetchAdminProducts = () => api.get("/api/products").then((r) => r.data);
export const createProduct = (data) => api.post("/api/admin/products", data).then((r) => r.data);
export const updateProduct = (id, data) => api.put(`/api/admin/products/${id}`, data).then((r) => r.data);
export const deleteProduct = (id) => api.delete(`/api/admin/products/${id}`).then((r) => r.data);
export const deleteAllProducts = () => api.delete("/api/admin/products").then((r) => r.data);
export const fetchAdminUsers = () => api.get("/api/admin/users").then((r) => r.data);

// ----- Orders -----
export const fetchAdminOrders = (status = "") =>
  api.get("/api/admin/orders", { params: status ? { status } : {} }).then((r) => r.data);

export const fetchAdminOrder = (id) => api.get(`/api/admin/orders/${id}`).then((r) => r.data);

export const updateOrderStatus = (id, status, note) =>
  api.patch(`/api/admin/orders/${id}/status`, { status, note }).then((r) => r.data);

export const decideCancelRequest = (id, action, note = "") =>
  api.patch(`/api/admin/orders/${id}/cancel-decision`, { action, note }).then((r) => r.data);

// ----- Contact Messages -----
export const fetchAdminMessages = () => api.get("/api/admin/messages").then((r) => r.data);
export const updateAdminMessageStatus = (id, status) =>
  api.patch(`/api/admin/messages/${id}`, { status }).then((r) => r.data);
export const deleteAdminMessage = (id) =>
  api.delete(`/api/admin/messages/${id}`).then((r) => r.data);