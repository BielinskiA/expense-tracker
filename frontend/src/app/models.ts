export const STATUSES = ['pending', 'paid', 'cancelled'];

export interface Expense {
  _id: string;
  description: string;
  amount: number;
  category: string;
  status: string;
  date: string;
  notes: string[];
  createdAt: string;
  updatedAt: string;
}

export type ExpenseInput = Pick<Expense, 'description' | 'amount' | 'category' | 'status' | 'date'>;

export interface ExpenseFilters {
  category: string;
  status: string;
  minAmount: string;
  maxAmount: string;
  from: string;
  to: string;
  sort: string;
}

export interface Category {
  _id: string;
  name: string;
}

export interface Budget {
  _id: string;
  category: string;
  limit: number;
}

export interface Stats {
  total: number;
  count: number;
  byCategory: { category: string; total: number; count: number; budget: number | null; overBudget: boolean }[];
  byStatus: Record<string, number>;
  topExpenses: Expense[];
  recentlyPaid: Expense[];
}
