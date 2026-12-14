const CLOSED_STATUSES = new Set(["collected", "cancelled"]);

export function localToday(now = new Date()) {
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export function isUrgent(order, today) {
  return !CLOSED_STATUSES.has(order.status) && order.dueDate <= today;
}
