import { formatCurrency } from '../utils/format';

export const SUGGESTED_CATEGORIES = [
  'Food', 'Shopping', 'Travel', 'Rent', 'Electricity', 'Groceries', 'Dining Out',
  'Entertainment', 'Health', 'Transport', 'Subscriptions', 'Fuel / Gas', 'Miscellaneous',
];
export const INCOME_CATEGORIES = ['Salary', 'Freelance', 'Other'];
export const PERIODS = { daily: 'Daily', monthly: 'Monthly', yearly: 'Yearly' };
export const DEFAULT_CATEGORIES = {
  daily: { Food: 200, Travel: 50, Other: 50 }, // chai, nashta, jevan, transport
  monthly: { Food: 0, Rent: 0, Electricity: 0, Travel: 0, Other: 0 },
  yearly: { Insurance: 0, Tax: 0, Trip: 0 },
};

const pad = (n) => String(n).padStart(2, '0');
export const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayISO = () => toISO(new Date());

export function periodRange(period, base = new Date()) {
  const y = base.getFullYear();
  const m = base.getMonth();
  if (period === 'daily') return { start: toISO(base), end: toISO(base) };
  if (period === 'monthly') return { start: toISO(new Date(y, m, 1)), end: toISO(new Date(y, m + 1, 0)) };
  return { start: `${y}-01-01`, end: `${y}-12-31` };
}

const sum = (list) => list.reduce((total, t) => total + Number(t.amount), 0);
const daysUntil = (iso) => Math.round((Date.parse(iso) - Date.parse(todayISO())) / 86400000);

export function summarize(plan, transactions) {
  const inPeriod = transactions.filter((t) => t.date >= plan.start && t.date <= plan.end);
  const expenseTxns = inPeriod.filter((t) => t.type === 'expense');
  const income = Number(plan.income) + sum(inPeriod.filter((t) => t.type === 'income'));
  const expenses = sum(expenseTxns);
  const balance = income - expenses;
  const saved = Math.max(balance, 0);

  // Start with every planned category at 0, then add actual spending.
  const byCategory = Object.fromEntries(Object.keys(plan.categories).map((c) => [c, 0]));
  expenseTxns.forEach((t) => {
    byCategory[t.category] = (byCategory[t.category] || 0) + Number(t.amount);
  });

  return {
    inPeriod,
    income,
    expenses,
    balance,
    saved,
    byCategory,
    budgetUsed: plan.budget ? expenses / plan.budget : 0,
    goalProgress: plan.savingsGoal ? saved / plan.savingsGoal : 0,
    pendingPayments: plan.payments.filter((p) => !p.paid),
  };
}

export function getReminders(plan, s) {
  const items = [];
  s.pendingPayments.forEach((p) => {
    const d = daysUntil(p.dueDate);
    const amt = formatCurrency(p.amount);
    if (d < 0) items.push({ tone: 'danger', text: `${p.name} (${amt}) was due ${-d} day(s) ago` });
    else if (d === 0) items.push({ tone: 'warn', text: `${p.name} (${amt}) is due today` });
    else if (d <= plan.reminderDays) items.push({ tone: 'info', text: `${p.name} (${amt}) is due in ${d} day(s)` });
  });
  if (plan.budget && s.budgetUsed >= 1) {
    items.push({ tone: 'danger', text: 'You have reached your total budget limit' });
  } else if (plan.budget && s.budgetUsed >= 0.8) {
    items.push({ tone: 'warn', text: `You have used ${Math.round(s.budgetUsed * 100)}% of your budget` });
  }
  if (plan.savingsGoal) {
    items.push(
      s.goalProgress >= 1
        ? { tone: 'good', text: 'Savings goal reached' }
        : { tone: 'info', text: `${Math.round(s.goalProgress * 100)}% of your savings goal reached` }
    );
  }
  return items;
}