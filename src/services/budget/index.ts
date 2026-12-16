import { apiRequest } from "../api/http";
import type { Allocation, BudgetService, Expense } from "./types";

export type * from "./types";

const w = (weddingId: string) => `/weddings/${encodeURIComponent(weddingId)}`;
const ex = (weddingId: string, id: string) => `${w(weddingId)}/expenses/${encodeURIComponent(id)}`;
type OneExpense = { expense: Expense };
type OneAllocation = { allocation: Allocation };

export const budgetService: BudgetService = {
  load: (weddingId) => apiRequest("GET", `${w(weddingId)}/budget`),
  setTotal: (weddingId, totalPaise) => apiRequest<void>("PATCH", `${w(weddingId)}/budget`, { totalPaise }),
  addAllocation: (weddingId, input) => apiRequest<OneAllocation>("POST", `${w(weddingId)}/budget/allocations`, input),
  updateAllocation: (weddingId, id, input) => apiRequest<OneAllocation>("PATCH", `${w(weddingId)}/budget/allocations/${encodeURIComponent(id)}`, input),
  removeAllocation: (weddingId, id) => apiRequest<void>("DELETE", `${w(weddingId)}/budget/allocations/${encodeURIComponent(id)}`),
  addExpense: (weddingId, input) => apiRequest<OneExpense>("POST", `${w(weddingId)}/expenses`, input),
  updateExpense: (weddingId, id, input) => apiRequest<OneExpense>("PATCH", ex(weddingId, id), input),
  removeExpense: (weddingId, id) => apiRequest<void>("DELETE", ex(weddingId, id)),
  addPayment: (weddingId, id, input) => apiRequest<OneExpense>("POST", `${ex(weddingId, id)}/payments`, input),
  removePayment: (weddingId, id, paymentId, version) =>
    apiRequest<OneExpense>("DELETE", `${ex(weddingId, id)}/payments/${encodeURIComponent(paymentId)}?${new URLSearchParams({ version }).toString()}`),
};
