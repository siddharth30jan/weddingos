import type { ReactNode } from "react";
import type { Notice } from "../events/types";

/** Props for the Budget page. Every amount arrives formatted; nothing is calculated here. */

export interface MoneyField {
  label: string;
  value: string;
  error?: string;
  optional?: string;
  hint?: string;
  onChange: (v: string) => void;
}

export interface Tile {
  label: string;
  value: string;
  note: string;
  tone: "olive" | "sage" | "sand" | "blush" | "plain";
}

export interface SummaryTableRow {
  key: string;
  name: string;
  allocated: string;
  committed: string;
  paid: string;
  outstanding: string;
  /** 0–100 or null. */
  share: number | null;
}

export interface ExpenseRow {
  id: string;
  title: string;
  line: string;
  amount: string;
  status: string;
  paid: boolean;
  current: boolean;
  openLabel: string;
}

export interface BudgetViewProps {
  title: string;
  subtitle: string;
  actions: { allocations: { label: string; onClick: () => void }; add: { label: string; onClick: () => void } } | null;
  notice?: Notice;
  panel?: ReactNode;
  empty?: ReactNode;
  tiles: Tile[];
  table: {
    title: string;
    groupLabel: string;
    modes: { label: string; current: boolean; onClick: () => void }[];
    headers: string[];
    caption: string;
    rows: SummaryTableRow[];
    total: SummaryTableRow;
    note: string;
    empty: string;
  };
  expenses: {
    title: string;
    count: string;
    filters: { label: string; value: string; options: { value: string; label: string }[]; onChange: (v: string) => void }[];
    rows: ExpenseRow[];
    onOpen: (id: string) => void;
    empty: string;
    more?: { label: string; onClick: () => void };
  };
  rowFocus?: { key: string; id: string };
  addFocusKey?: string;
}

export interface ExpensePanelProps {
  title: string;
  subtitle?: string;
  closeLabel: string;
  onClose: () => void;
  busy: boolean;
  problem?: string;
  focusRequest?: { key: string; name: string };
  amountsLegend: string;
  amountsHint: string;
  fields: {
    title: { label: string; value: string; error?: string; max: number; onChange: (v: string) => void };
    category: { label: string; value: string; error?: string; hint: string; options: string[]; max: number; onChange: (v: string) => void };
    event: { label: string; value: string; options: { value: string; label: string }[]; onChange: (v: string) => void };
    committed: MoneyField;
    estimated: MoneyField;
    actual: MoneyField;
    notes: { label: string; optional: string; value: string; max: number; onChange: (v: string) => void };
  };
  submit: { label: string; busyLabel: string; onSubmit: () => void };
  cancel?: { label: string; onClick: () => void };
  /** Only for an expense that exists. */
  figures?: { label: string; value: string; tone: Tile["tone"] }[];
  payments?: {
    title: string;
    headers: string[];
    rows: { id: string; date: string; amount: string; method: string; note: string; removeLabel: string; onRemove: () => void }[];
    empty: string;
    form: {
      title: string;
      amount: MoneyField;
      date: { label: string; value: string; error?: string; max: string; onChange: (v: string) => void };
      method: { label: string; value: string; options: { value: string; label: string }[]; onChange: (v: string) => void };
      note: { label: string; optional: string; value: string; max: number; onChange: (v: string) => void };
      submit: { label: string; onSubmit: () => void };
      disabled?: string;
    };
  };
  remove?: { label: string; confirming: boolean; confirmText: string; confirmLabel: string; cancelLabel: string; onClick: () => void; onConfirm: () => void; onCancel: () => void };
}

export interface AllocationsPanelProps {
  title: string;
  closeLabel: string;
  onClose: () => void;
  busy: boolean;
  problem?: string;
  focusKey?: string;
  total: { title: string; field: MoneyField; save: { label: string; onClick: () => void }; clear?: { label: string; onClick: () => void } };
  list: {
    title: string;
    status: string;
    hint: string;
    headers: string[];
    rows: { id: string; category: string; event: string; amount: MoneyField; dirty: boolean; saveLabel: string; onSave: () => void; removeLabel: string; onRemove: () => void }[];
    empty: string;
  };
  add: {
    title: string;
    category: { label: string; value: string; error?: string; options: string[]; max: number; onChange: (v: string) => void };
    event: { label: string; value: string; options: { value: string; label: string }[]; onChange: (v: string) => void };
    amount: MoneyField;
    submit: { label: string; onSubmit: () => void };
  };
}

export interface BudgetEmptyProps {
  title: string;
  body: string;
  total: { field: MoneyField; save: { label: string; onClick: () => void } };
  add: { label: string; onClick: () => void };
  footnote: string;
}

export interface BudgetPrivateProps {
  title: string;
  body: string;
  back: { label: string; href: string };
}
