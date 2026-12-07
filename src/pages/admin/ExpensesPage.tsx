import { Edit3, Plus, Receipt, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import type {
  ExpenseCategory,
  ExpensePaymentMethod,
  ExpenseRecord,
} from '../../types';
import {
  DEMO_TODAY_ISO,
  formatCurrencyINR,
  formatShortDate,
} from '../../lib/dateUtils';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import {
  InputField,
  SelectField,
  TextareaField,
} from '../../components/ui/FormField';
import { ConfirmDialog, Modal } from '../../components/ui/Modal';
import { StatusBadge } from '../../components/ui/StatusBadge';

interface ExpensesPageProps {
  expenses: ExpenseRecord[];
  openAddInitial?: boolean;
  onClearAddInitial?: () => void;
  onAddExpense: (payload: Omit<ExpenseRecord, 'id'>) => void;
  onUpdateExpense: (id: string, payload: Omit<ExpenseRecord, 'id'>) => void;
  onDeleteExpense: (id: string) => void;
}

const CATEGORIES: ExpenseCategory[] = [
  'Groceries',
  'Vegetables',
  'Dairy',
  'Cooking Gas',
  'Transportation',
  'Cleaning',
  'Maintenance',
  'Other',
];

export function ExpensesPage({
  expenses,
  openAddInitial = false,
  onClearAddInitial,
  onAddExpense,
  onUpdateExpense,
  onDeleteExpense,
}: ExpensesPageProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | ExpenseCategory>(
    'All'
  );
  const [dateFilter, setDateFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(openAddInitial);
  const [editingExpense, setEditingExpense] = useState<ExpenseRecord | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] = useState<ExpenseRecord | null>(null);

  // Form state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Groceries');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(DEMO_TODAY_ISO);
  const [paymentMethod, setPaymentMethod] =
    useState<ExpensePaymentMethod>('UPI');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return expenses.filter((ex) => {
      if (categoryFilter !== 'All' && ex.category !== categoryFilter)
        return false;
      if (dateFilter && ex.date !== dateFilter) return false;
      if (q) {
        const hay =
          `${ex.title} ${ex.category} ${ex.paymentMethod} ${ex.notes ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [expenses, categoryFilter, dateFilter, search]);

  const decTotal = useMemo(
    () =>
      expenses
        .filter((e) => e.date.startsWith('2026-12'))
        .reduce((acc, e) => acc + e.amount, 0),
    [expenses]
  );

  const categoryTotals = useMemo(() => {
    const map: Partial<Record<ExpenseCategory, number>> = {};
    expenses.forEach((ex) => {
      map[ex.category] = (map[ex.category] ?? 0) + ex.amount;
    });
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .map(([cat, val]) => ({ category: cat as ExpenseCategory, amount: val }));
  }, [expenses]);

  const maxCategoryAmount = categoryTotals[0]?.amount ?? 1;

  const openAddForm = () => {
    setEditingExpense(null);
    setTitle('');
    setCategory('Groceries');
    setAmount('');
    setDate(DEMO_TODAY_ISO);
    setPaymentMethod('UPI');
    setNotes('');
    setErrors({});
    setModalOpen(true);
  };

  const openEditForm = (ex: ExpenseRecord) => {
    setEditingExpense(ex);
    setTitle(ex.title);
    setCategory(ex.category);
    setAmount(String(ex.amount));
    setDate(ex.date);
    setPaymentMethod(ex.paymentMethod);
    setNotes(ex.notes ?? '');
    setErrors({});
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingExpense(null);
    onClearAddInitial?.();
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!title.trim() || title.trim().length < 3) {
      errs.title = 'Expense title is required.';
    }
    const amt = Number(amount);
    if (!amt || amt <= 0) {
      errs.amount = 'Enter a valid amount greater than 0.';
    }
    if (!date) errs.date = 'Date is required.';
    setErrors(errs);

    if (Object.keys(errs).length === 0) {
      const payload = {
        title: title.trim(),
        category,
        amount: amt,
        date,
        paymentMethod,
        notes: notes.trim() || undefined,
      };
      if (editingExpense) {
        onUpdateExpense(editingExpense.id, payload);
      } else {
        onAddExpense(payload);
      }
      closeModal();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-[#202923]">
            Expense Management
          </h2>
          <p className="mt-1 text-sm text-[#6B756E]">
            Track daily and monthly mess operational expenditure cleanly.
          </p>
        </div>

        <Button
          variant="primary"
          leftIcon={<Plus size={16} />}
          onClick={openAddForm}
        >
          Add Expense
        </Button>
      </div>

      {/* Overview Cards + Category Breakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 grid grid-cols-2 gap-3 sm:gap-4 content-start">
          <Card
            padding="md"
            className="col-span-2 bg-[#173F35] text-white border-[#173F35]"
          >
            <p className="text-xs font-medium text-[#C9D6C3]">
              December 2026 Total Expenses
            </p>
            <p className="mt-2 text-3xl font-bold tabular-nums">
              {formatCurrencyINR(decTotal)}
            </p>
            <p className="mt-1 text-xs text-[#A8B9A0]">
              Across {expenses.length} logged mess vouchers
            </p>
          </Card>

          <Card padding="sm">
            <p className="text-xs font-medium text-[#6B756E]">Expense Records</p>
            <p className="mt-1.5 text-2xl font-bold text-[#202923] tabular-nums">
              {expenses.length}
            </p>
            <p className="text-[11px] text-[#6B756E]">Current month</p>
          </Card>

          <Card padding="sm">
            <p className="text-xs font-medium text-[#6B756E]">Top Category</p>
            <p className="mt-1.5 text-lg font-bold text-[#173F35] truncate">
              {categoryTotals[0]?.category ?? '—'}
            </p>
            <p className="text-[11px] text-[#6B756E]">
              {categoryTotals[0]
                ? formatCurrencyINR(categoryTotals[0].amount)
                : 'No entries'}
            </p>
          </Card>
        </div>

        <Card className="lg:col-span-7" padding="md">
          <div className="flex items-center justify-between pb-3 border-b border-[#E8EBE5]">
            <h3 className="text-base font-semibold text-[#202923]">
              Category Breakdown
            </h3>
            <span className="text-xs text-[#6B756E]">December 2026</span>
          </div>

          <div className="mt-4 space-y-3">
            {categoryTotals.map((row) => {
              const pct = Math.max(
                8,
                Math.round((row.amount / maxCategoryAmount) * 100)
              );
              return (
                <div key={row.category} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#202923]">
                      {row.category}
                    </span>
                    <span className="font-semibold text-[#173F35] tabular-nums">
                      {formatCurrencyINR(row.amount)}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#EFEFE8] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#173F35]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Filters */}
      <Card padding="sm">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="relative">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#777F79]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search expense title or notes..."
              aria-label="Search expenses"
              className="h-10 w-full rounded-xl border border-[#DCE1D7] bg-white pl-9 pr-3 text-xs sm:text-sm text-[#202923] focus:border-[#173F35] focus:outline-none"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) =>
              setCategoryFilter(e.target.value as 'All' | ExpenseCategory)
            }
            aria-label="Filter expense category"
            className="h-10 rounded-xl border border-[#DCE1D7] bg-white px-3 text-xs sm:text-sm text-[#202923] focus:border-[#173F35] focus:outline-none"
          >
            <option value="All">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              aria-label="Filter expense date"
              className="h-10 flex-1 rounded-xl border border-[#DCE1D7] bg-white px-3 text-xs sm:text-sm text-[#202923] focus:border-[#173F35] focus:outline-none"
            />
            {dateFilter && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setDateFilter('')}
              >
                Clear
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Expense List */}
      {filtered.length === 0 ? (
        <Card padding="lg">
          <EmptyState
            icon={<Receipt size={22} />}
            title="No Expenses Match Filters"
            description="Add a new expense record or reset active search filters."
          />
        </Card>
      ) : (
        <>
          <div className="space-y-3 lg:hidden">
            {filtered.map((ex) => (
              <Card key={ex.id} padding="md" className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <StatusBadge variant="sage">{ex.category}</StatusBadge>
                    <p className="mt-1.5 text-sm font-semibold text-[#202923]">
                      {ex.title}
                    </p>
                    <p className="text-xs text-[#6B756E]">
                      {formatShortDate(ex.date)} · {ex.paymentMethod}
                    </p>
                  </div>
                  <p className="text-base font-bold text-[#202923] tabular-nums">
                    {formatCurrencyINR(ex.amount)}
                  </p>
                </div>
                {ex.notes && (
                  <p className="text-xs text-[#5E6761]">{ex.notes}</p>
                )}
                <div className="flex gap-2 pt-1">
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Edit3 size={13} />}
                    onClick={() => openEditForm(ex)}
                    className="flex-1"
                  >
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    leftIcon={<Trash2 size={13} />}
                    onClick={() => setDeleteTarget(ex)}
                    className="text-[#A63A3A] hover:bg-[#FCEEEE]"
                  >
                    Delete
                  </Button>
                </div>
              </Card>
            ))}
          </div>

          <Card padding="none" className="hidden lg:block overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E8EBE5] bg-[#FAFBF7] text-[11px] font-semibold uppercase tracking-wider text-[#6B756E]">
                    <th className="px-5 py-3.5">Expense Title</th>
                    <th className="px-5 py-3.5">Category</th>
                    <th className="px-5 py-3.5">Date</th>
                    <th className="px-5 py-3.5">Method</th>
                    <th className="px-5 py-3.5">Amount</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8EBE5] text-sm">
                  {filtered.map((ex) => (
                    <tr
                      key={ex.id}
                      className="hover:bg-[#FAFBF7]/75 transition-colors"
                    >
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-[#202923]">
                          {ex.title}
                        </p>
                        {ex.notes && (
                          <p className="text-xs text-[#6B756E]">{ex.notes}</p>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge variant="sage">{ex.category}</StatusBadge>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#5E6761]">
                        {formatShortDate(ex.date)}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#414B44]">
                        {ex.paymentMethod}
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-[#202923] tabular-nums">
                        {formatCurrencyINR(ex.amount)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            leftIcon={<Edit3 size={13} />}
                            onClick={() => openEditForm(ex)}
                          >
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeleteTarget(ex)}
                            className="text-[#A63A3A] hover:bg-[#FCEEEE]"
                          >
                            Delete
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      {/* Add / Edit Expense Modal */}
      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editingExpense ? 'Edit Expense Record' : 'Add Mess Expense'}
        subtitle="Expense tracking only — operational purchases and utilities"
        maxWidthClass="sm:max-w-md"
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <InputField
            id="exp-title"
            label="Expense Title"
            required
            placeholder="e.g., Fresh Vegetables Wholesale Purchase"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            error={errors.title}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <SelectField
              id="exp-category"
              label="Category"
              required
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </SelectField>
            <InputField
              id="exp-amount"
              label="Amount (₹)"
              type="number"
              required
              min={1}
              placeholder="e.g., 4500"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              error={errors.amount}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <InputField
              id="exp-date"
              label="Date"
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              error={errors.date}
            />
            <SelectField
              id="exp-method"
              label="Payment Method"
              required
              value={paymentMethod}
              onChange={(e) =>
                setPaymentMethod(e.target.value as ExpensePaymentMethod)
              }
            >
              <option value="UPI">UPI</option>
              <option value="Cash">Cash</option>
              <option value="Bank Transfer">Bank Transfer</option>
            </SelectField>
          </div>
          <TextareaField
            id="exp-notes"
            label="Optional Notes"
            rows={2}
            placeholder="Voucher reference or details..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={closeModal}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editingExpense ? 'Save Changes' : 'Add Expense'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) onDeleteExpense(deleteTarget.id);
        }}
        title="Delete Expense Record?"
        description={
          deleteTarget
            ? `Remove "${deleteTarget.title}" (${formatCurrencyINR(
                deleteTarget.amount
              )}) from demonstration expense records?`
            : ''
        }
        confirmLabel="Delete Expense"
        confirmVariant="danger"
      />
    </div>
  );
}
