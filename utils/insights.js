/**
 * utils/insights.js — Financial insight computations
 *
 * Pure functions — no side effects, easy to unit-test.
 */

const MONTHLY_BUDGET = Number(process.env.MONTHLY_BUDGET) || 20000;

/**
 * computeInsights
 * @param {Array}  expenses  Array of expense documents from Cosmos DB
 * @returns {object}         Insight summary object
 */
function computeInsights(expenses) {
  const now       = new Date();
  const year      = now.getFullYear();
  const month     = now.getMonth(); // 0-indexed

  // ── Filter to current month ────────────────────────────────────────────────
  const thisMonth = expenses.filter((e) => {
    const d = new Date(e.date);
    return d.getFullYear() === year && d.getMonth() === month;
  });

  // ── Totals ────────────────────────────────────────────────────────────────
  const totalSpending = thisMonth.reduce((sum, e) => sum + Number(e.amount), 0);
  const remaining     = MONTHLY_BUDGET - totalSpending;

  // ── Daily average (days elapsed so far this month) ────────────────────────
  const dayOfMonth    = now.getDate();
  const dailyAverage  = dayOfMonth > 0 ? totalSpending / dayOfMonth : 0;

  // ── Days left in the month ────────────────────────────────────────────────
  const lastDay       = new Date(year, month + 1, 0).getDate(); // last day of month
  const daysLeft      = lastDay - dayOfMonth;

  // ── Status ────────────────────────────────────────────────────────────────
  const status = totalSpending > MONTHLY_BUDGET ? 'overspending' : 'safe';

  // ── Projected spend (if daily rate continues) ────────────────────────────
  const projectedSpend = dailyAverage * lastDay;

  // ── Category breakdown ────────────────────────────────────────────────────
  const byCategory = thisMonth.reduce((acc, e) => {
    acc[e.category] = (acc[e.category] || 0) + Number(e.amount);
    return acc;
  }, {});

  return {
    budget:        MONTHLY_BUDGET,
    totalSpending: round(totalSpending),
    remaining:     round(remaining),
    dailyAverage:  round(dailyAverage),
    daysLeft,
    projectedSpend: round(projectedSpend),
    status,
    byCategory,
    expenseCount:  thisMonth.length,
    month:         now.toLocaleString('default', { month: 'long', year: 'numeric' }),
  };
}

/** Round to 2 decimal places */
function round(n) {
  return Math.round(n * 100) / 100;
}

module.exports = { computeInsights };
