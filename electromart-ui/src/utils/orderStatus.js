export const ORDER_STATUSES = [
  "placed",
  "packed",
  "shipped",
  "out_for_delivery",
  "delivered",
  "cancel_requested",
  "cancelled",
  "return_requested",
  "returned",
];

export const STATUS_LABELS = {
  placed: "Placed",
  packed: "Packed",
  shipped: "Shipped",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancel_requested: "Cancel requested",
  cancelled: "Cancelled",
  return_requested: "Return requested",
  returned: "Returned",
};

export const statusClass = (status) =>
  ({
    delivered: "bg-green-50 text-green-700",
    cancel_requested: "bg-amber-50 text-amber-700",
    cancelled: "bg-red-50 text-red-600",
    return_requested: "bg-orange-50 text-orange-600",
    returned: "bg-orange-50 text-orange-600",
  }[status] || "bg-amber-50 text-[#041E42]");