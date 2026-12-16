/** Shapes returned by the budget endpoints (API Reference 8). Amounts are whole paise; labels come formatted. */
import type { PaymentMethod } from "@/lib/budgetRules";

export interface Payment {
  id: string;
  amountPaise: number;
  paidAt: string;
  method: PaymentMethod;
  note: string;
  display: { amount: string; date: string; method: string };
}

export interface Expense {
  id: string;
  title: string;
  category: string;
  event: { id: string; name: string } | null;
  estimatedPaise: number | null;
  committedPaise: number;
  actualPaise: number | null;
  paidPaise: number;
  outstandingPaise: number;
  notes: string;
  payments: Payment[];
  version: string;
  display: { line: string; amount: string; estimate: string; agreed: string; actual: string; paid: string; outstanding: string; status: string };
}

export interface Allocation {
  id: string;
  category: string;
  event: { id: string; name: string } | null;
  amountPaise: number;
  notes: string;
  display: { amount: string; event: string };
}

export interface SummaryRow {
  key: string;
  name: string;
  allocatedPaise: number;
  committedPaise: number;
  paidPaise: number;
  outstandingPaise: number;
  share: number | null;
  display: { allocated: string; committed: string; paid: string; outstanding: string };
}

export interface BudgetSummary {
  totalPaise: number | null;
  allocatedPaise: number;
  committedPaise: number;
  paidPaise: number;
  outstandingPaise: number;
  leftPaise: number | null;
  unallocatedPaise: number | null;
  expenseCount: number;
  paymentCount: number;
  byCategory: SummaryRow[];
  byEvent: SummaryRow[];
  totals: SummaryRow;
  display: { total: string; allocated: string; committed: string; paid: string; outstanding: string; left: string; unallocated: string; leftNote: string };
}

export interface BudgetPage {
  summary: BudgetSummary;
  allocations: Allocation[];
  expenses: Expense[];
  events: { id: string; name: string }[];
}

export interface ExpenseInput {
  title: string;
  category: string;
  eventId: string | null;
  committedPaise: number;
  estimatedPaise: number | null;
  actualPaise: number | null;
  notes: string;
}

export interface BudgetService {
  load(weddingId: string): Promise<BudgetPage>;
  setTotal(weddingId: string, totalPaise: number | null): Promise<void>;
  addAllocation(weddingId: string, input: { category: string; eventId: string | null; amountPaise: number; notes: string }): Promise<{ allocation: Allocation }>;
  updateAllocation(weddingId: string, id: string, input: { amountPaise?: number; category?: string; eventId?: string | null }): Promise<{ allocation: Allocation }>;
  removeAllocation(weddingId: string, id: string): Promise<void>;
  addExpense(weddingId: string, input: ExpenseInput): Promise<{ expense: Expense }>;
  updateExpense(weddingId: string, id: string, input: Partial<ExpenseInput> & { version: string }): Promise<{ expense: Expense }>;
  removeExpense(weddingId: string, id: string): Promise<void>;
  addPayment(weddingId: string, id: string, input: { version: string; amountPaise: number; paidAt: string; method: PaymentMethod; note: string }): Promise<{ expense: Expense }>;
  removePayment(weddingId: string, id: string, paymentId: string, version: string): Promise<{ expense: Expense }>;
}
