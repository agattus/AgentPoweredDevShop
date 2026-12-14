import { isUrgent, localToday } from "./urgency.js";

const FIELDS = ["customer", "item", "quantity", "dueDate"];

const form = document.querySelector("#order-form");
const formMessage = document.querySelector("#form-message");
const searchInput = document.querySelector("#search");
const statusFilter = document.querySelector("#status-filter");
const exportLink = document.querySelector("#export-link");
const ordersBody = document.querySelector("#orders-body");
const emptyMessage = document.querySelector("#empty-message");
const loadError = document.querySelector("#load-error");

let statuses = [];
let searchTimer;

function currentQuery() {
  const params = new URLSearchParams();
  if (statusFilter.value) params.set("status", statusFilter.value);
  if (searchInput.value.trim()) params.set("search", searchInput.value.trim());
  return params.toString();
}

function cell(text) {
  const td = document.createElement("td");
  td.textContent = text;
  return td;
}

function statusSelect(order) {
  const select = document.createElement("select");
  select.setAttribute("aria-label", `Status for ${order.customer}, ${order.item}`);
  for (const status of statuses) {
    const option = new Option(status, status, false, status === order.status);
    select.append(option);
  }
  select.addEventListener("change", async () => {
    select.disabled = true;
    try {
      const res = await fetch(`/api/orders/${order.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: select.value }),
      });
      if (!res.ok) throw new Error((await res.json()).error || "Could not update the status.");
      await loadOrders();
    } catch (err) {
      loadError.textContent = err.message;
      select.value = order.status;
      select.disabled = false;
    }
  });
  return select;
}

function renderOrders(orders) {
  const today = localToday();
  ordersBody.replaceChildren(
    ...orders.map((order) => {
      const row = document.createElement("tr");
      row.dataset.orderId = order.id;
      if (isUrgent(order, today)) {
        row.classList.add("urgent");
        row.dataset.urgent = "true";
      }
      const statusCell = document.createElement("td");
      statusCell.append(statusSelect(order));
      const customer = order.phone ? `${order.customer} (${order.phone})` : order.customer;
      row.append(
        cell(order.dueDate),
        cell(customer),
        cell(order.item),
        cell(String(order.quantity)),
        cell(order.notes),
        statusCell,
      );
      return row;
    }),
  );
  emptyMessage.hidden = orders.length > 0;
}

async function loadOrders() {
  const query = currentQuery();
  exportLink.href = `/api/orders.csv${query ? `?${query}` : ""}`;
  try {
    const res = await fetch(`/api/orders${query ? `?${query}` : ""}`);
    if (!res.ok) throw new Error("Could not load orders.");
    loadError.textContent = "";
    renderOrders(await res.json());
  } catch (err) {
    loadError.textContent = err.message;
  }
}

function showErrors(errors) {
  for (const field of FIELDS) {
    // Not form.elements[field]: form.elements.item is the collection's item() method, not the Item field.
    const input = document.getElementById(field);
    const message = errors[field] || "";
    document.querySelector(`#${field}-error`).textContent = message;
    input.setAttribute("aria-invalid", message ? "true" : "false");
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  formMessage.textContent = "";
  const body = Object.fromEntries(new FormData(form));
  try {
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (res.status === 400 && data.errors) {
      showErrors(data.errors);
      return;
    }
    if (!res.ok) throw new Error(data.error || "Could not save the order.");
    showErrors({});
    form.reset();
    form.elements.dueDate.value = localToday();
    formMessage.textContent = `Order for ${data.customer} added.`;
    await loadOrders();
  } catch (err) {
    formMessage.textContent = err.message;
  }
});

searchInput.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(loadOrders, 200);
});
statusFilter.addEventListener("change", loadOrders);

async function init() {
  form.elements.dueDate.value = localToday();
  try {
    statuses = await (await fetch("/api/statuses")).json();
    for (const status of statuses) statusFilter.append(new Option(status, status));
  } catch {
    loadError.textContent = "Could not load statuses.";
  }
  await loadOrders();
}

init();
