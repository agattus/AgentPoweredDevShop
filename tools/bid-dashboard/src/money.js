const SYMBOLS = [
  ["A$", "AUD"],
  ["C$", "CAD"],
  ["$", "USD"],
  ["£", "GBP"],
  ["€", "EUR"],
  ["₹", "INR"],
];

export function stepFor(amount, period) {
  if (period === "hour") return 1;
  if (period === "year") return 500;
  if (amount < 50) return 1;
  if (amount < 200) return 5;
  if (amount < 2000) return 25;
  return 50;
}

export function snapDown(amount, step) {
  if (!step) return amount;
  return Math.floor((amount + Number.EPSILON) / step) * step;
}

export function formatMoney(amount, currency = "USD") {
  if (amount == null || Number.isNaN(Number(amount))) return "";
  const value = Number(amount);
  const digits = Number.isInteger(value) ? 0 : 2;
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(value);
  } catch {
    return `${currency} ${value}`;
  }
}

export function periodSuffix(period) {
  if (period === "hour") return "/hr";
  if (period === "year") return "/yr";
  return "";
}

export function formatBudget(budget) {
  if (!budget || (budget.min == null && budget.max == null)) return "Not listed";
  const currency = budget.currency || "USD";
  const suffix = periodSuffix(budget.period);
  const min = budget.min ?? budget.max;
  const max = budget.max ?? budget.min;
  if (min === max) return `${formatMoney(min, currency)}${suffix}`;
  return `${formatMoney(min, currency)}–${formatMoney(max, currency)}${suffix}`;
}

export function formatPosted(unixSeconds) {
  if (!unixSeconds) return "Date not listed";
  const date = new Date(Number(unixSeconds) * 1000);
  if (Number.isNaN(date.getTime())) return "Date not listed";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

/**
 * Read a public price string such as "$45 /hr" or "$74k – $129k".
 * Numbers without a currency symbol are ignored so equity percents are not treated as pay.
 */
export function parsePayText(text, { defaultPeriod = "fixed" } = {}) {
  if (!text) return null;
  const cleaned = String(text).replace(/\s+/g, " ").trim();
  const hourly = /\/\s*hr|per\s*hour|an\s*hour/i.test(cleaned);
  const pattern = /(A\$|C\$|[$£€₹])\s*(\d[\d,]*(?:\.\d+)?)(?:\s*([kKlL])(?![A-Za-z]))?/g;
  const amounts = [];
  let currency = null;
  for (const match of cleaned.matchAll(pattern)) {
    if (!currency) {
      currency = SYMBOLS.find(([symbol]) => symbol === match[1])?.[1] || "USD";
    }
    let amount = Number(match[2].replace(/,/g, ""));
    const suffix = (match[3] || "").trim().toLowerCase();
    if (suffix === "k") amount = Math.round(amount * 1000);
    else if (suffix === "l") amount = Math.round(amount * 100000);
    if (Number.isFinite(amount)) amounts.push(amount);
  }
  if (!amounts.length) return null;
  const period = hourly ? "hour" : defaultPeriod;
  const min = amounts[0];
  const max = amounts.length > 1 ? amounts[1] : amounts[0];
  return {
    min: Math.min(min, max),
    max: Math.max(min, max),
    currency: currency || "USD",
    period,
  };
}
