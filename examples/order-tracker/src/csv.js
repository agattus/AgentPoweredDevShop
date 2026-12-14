const COLUMNS = [
  ["id", "ID"],
  ["customer", "Customer"],
  ["phone", "Phone"],
  ["item", "Item"],
  ["quantity", "Quantity"],
  ["dueDate", "Due date"],
  ["status", "Status"],
  ["notes", "Notes"],
  ["createdAt", "Created at"],
];

function cell(value) {
  let text = String(value ?? "");
  // Leading formula characters would run as formulas when the file is opened in a spreadsheet.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function ordersToCsv(orders) {
  const lines = [COLUMNS.map(([, header]) => header).join(",")];
  for (const order of orders) {
    lines.push(COLUMNS.map(([key]) => cell(order[key])).join(","));
  }
  return `${lines.join("\r\n")}\r\n`;
}
