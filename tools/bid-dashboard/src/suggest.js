import { formatBudget, formatMoney, periodSuffix, snapDown, stepFor } from "./money.js";

/**
 * Suggest a bid from a stated budget.
 * A range uses 40% of the way from the low end to the high end.
 * A single figure uses 85% of that figure.
 * Amounts are rounded down to a small step and kept inside the stated band.
 * A missing budget is flagged and no amount is invented.
 * The result is a suggestion, not a guarantee of a win.
 */
export function suggestBid(budget) {
  if (!budget || (budget.min == null && budget.max == null)) {
    return {
      amount: null,
      label: "Budget missing",
      reason:
        "No budget is listed, so there is no suggested amount. Open the listing and price the work from the scope. Suggestion only, not a guarantee of a win.",
      budgetMissing: true,
    };
  }

  const currency = budget.currency || "USD";
  const period = budget.period || "fixed";
  let min = budget.min ?? budget.max;
  let max = budget.max ?? budget.min;
  if (min > max) [min, max] = [max, min];
  const band = formatBudget({ min, max, currency, period });
  const single = min === max;

  const raw = single ? min * 0.85 : min + (max - min) * 0.4;
  const step = stepFor(raw, period);
  let amount = snapDown(raw, step);
  if (single) {
    if (amount > max) amount = max;
    if (amount <= 0) amount = max;
  } else {
    if (amount < min) amount = min;
    if (amount > max) amount = max;
  }

  const label = `${formatMoney(amount, currency)}${periodSuffix(period)}`;
  const stepLabel = formatMoney(step, currency);
  let reason;
  if (single) {
    reason =
      amount === min
        ? `85% of the stated ${band} rounds to the same figure on a ${stepLabel} step. Suggestion only, not a guarantee of a win.`
        : `85% of the stated ${band}, rounded down to the nearest ${stepLabel}, so the offer sits under the client's number. Suggestion only, not a guarantee of a win.`;
  } else if (amount === min && raw - min >= step) {
    reason = `40% of the way up the stated band (${band}) would round under the low end, so the suggestion stays at the minimum. Suggestion only, not a guarantee of a win.`;
  } else {
    reason = `40% of the way up the stated band (${band}), rounded down to the nearest ${stepLabel}. Inside the client's range and under the middle. Suggestion only, not a guarantee of a win.`;
  }

  return { amount, label, reason, budgetMissing: false };
}
