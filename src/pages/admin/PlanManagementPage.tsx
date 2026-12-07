import {
  Check,
  Edit3,
  IndianRupee,
  Layers,
  Plus,
  Power,
  Search,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import type {
  ManagedStudent,
  MealPlanMealKey,
  MessPlan,
} from '../../types';
import { formatCurrencyINR } from '../../lib/dateUtils';
import { formatIncludedMeals } from '../../lib/planUtils';
import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { InputField, TextareaField } from '../../components/ui/FormField';
import { ConfirmDialog, Modal } from '../../components/ui/Modal';
import { StatusBadge } from '../../components/ui/StatusBadge';

interface PlanManagementPageProps {
  plans: MessPlan[];
  students: ManagedStudent[];
  onCreatePlan: (payload: {
    name: string;
    description?: string;
    monthlyPrice: number;
    includedMeals: MealPlanMealKey[];
  }) => void;
  onUpdatePlan: (
    planId: string,
    payload: {
      name: string;
      description?: string;
      monthlyPrice: number;
      includedMeals: MealPlanMealKey[];
    }
  ) => void;
  onTogglePlanStatus: (planId: string) => void;
}

const MEAL_OPTIONS: Array<{ key: MealPlanMealKey; label: string; timing: string }> = [
  { key: 'breakfast', label: 'Breakfast', timing: 'Morning meal' },
  { key: 'lunch', label: 'Lunch', timing: 'Afternoon meal' },
  { key: 'dinner', label: 'Dinner', timing: 'Evening meal' },
];

export function PlanManagementPage({
  plans,
  students,
  onCreatePlan,
  onUpdatePlan,
  onTogglePlanStatus,
}: PlanManagementPageProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Inactive'>(
    'All'
  );

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<MessPlan | null>(null);
  const [toggleTarget, setToggleTarget] = useState<MessPlan | null>(null);
  const [inspectingPlan, setInspectingPlan] = useState<MessPlan | null>(null);

  // Form state
  const [planName, setPlanName] = useState('');
  const [planDesc, setPlanDesc] = useState('');
  const [monthlyPrice, setMonthlyPrice] = useState('');
  const [includedMeals, setIncludedMeals] = useState<MealPlanMealKey[]>([
    'lunch',
    'dinner',
  ]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const assignedCountByPlan = useMemo(() => {
    const map: Record<string, number> = {};
    students.forEach((st) => {
      if (st.assignedPlanId) {
        map[st.assignedPlanId] = (map[st.assignedPlanId] ?? 0) + 1;
      }
    });
    return map;
  }, [students]);

  const totalAssignedStudents = useMemo(
    () => students.filter((s) => Boolean(s.assignedPlanId)).length,
    [students]
  );

  const activePlansCount = useMemo(
    () => plans.filter((p) => p.isActive).length,
    [plans]
  );

  const filteredPlans = useMemo(() => {
    const q = search.trim().toLowerCase();
    return plans.filter((p) => {
      if (statusFilter === 'Active' && !p.isActive) return false;
      if (statusFilter === 'Inactive' && p.isActive) return false;
      if (q) {
        const hay = `${p.name} ${p.description ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [plans, statusFilter, search]);

  const openCreateModal = () => {
    setEditingPlan(null);
    setPlanName('');
    setPlanDesc('');
    setMonthlyPrice('');
    setIncludedMeals(['breakfast', 'lunch', 'dinner']);
    setErrors({});
    setFormModalOpen(true);
  };

  const openEditModal = (plan: MessPlan) => {
    setEditingPlan(plan);
    setPlanName(plan.name);
    setPlanDesc(plan.description ?? '');
    setMonthlyPrice(String(plan.monthlyPrice));
    setIncludedMeals([...plan.includedMeals]);
    setErrors({});
    setFormModalOpen(true);
  };

  const toggleMealSelection = (key: MealPlanMealKey) => {
    setIncludedMeals((prev) =>
      prev.includes(key) ? prev.filter((m) => m !== key) : [...prev, key]
    );
    setErrors((prev) => {
      const next = { ...prev };
      delete next.meals;
      return next;
    });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const trimmedName = planName.trim();
    if (!trimmedName || trimmedName.length < 2) {
      errs.name = 'Plan name is required.';
    } else {
      const duplicate = plans.some(
        (p) =>
          p.name.trim().toLowerCase() === trimmedName.toLowerCase() &&
          p.id !== editingPlan?.id
      );
      if (duplicate) {
        errs.name = 'A meal plan with this name already exists.';
      }
    }

    const priceNum = Number(monthlyPrice);
    if (!priceNum || priceNum <= 0) {
      errs.price = 'Monthly price must be greater than ₹0.';
    }

    if (includedMeals.length === 0) {
      errs.meals = 'Select at least one included meal (Breakfast, Lunch, or Dinner).';
    }

    setErrors(errs);
    if (Object.keys(errs).length === 0) {
      const orderedMeals = (
        ['breakfast', 'lunch', 'dinner'] as MealPlanMealKey[]
      ).filter((m) => includedMeals.includes(m));
      const payload = {
        name: trimmedName,
        description: planDesc.trim() || undefined,
        monthlyPrice: priceNum,
        includedMeals: orderedMeals,
      };
      if (editingPlan) {
        onUpdatePlan(editingPlan.id, payload);
      } else {
        onCreatePlan(payload);
      }
      setFormModalOpen(false);
    }
  };

  const inspectingStudents = useMemo(() => {
    if (!inspectingPlan) return [];
    return students.filter((s) => s.assignedPlanId === inspectingPlan.id);
  }, [inspectingPlan, students]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-[#202923]">Plan Management</h2>
          <p className="mt-1 text-sm text-[#6B756E]">
            Create and manage monthly meal plans with flexible Breakfast, Lunch, and Dinner combinations.
          </p>
        </div>

        <Button
          variant="primary"
          leftIcon={<Plus size={16} />}
          onClick={openCreateModal}
        >
          Create New Plan
        </Button>
      </div>

      {/* Summary KPIs */}
      <section className="grid grid-cols-3 gap-3 sm:gap-4">
        <Card padding="sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#6B756E]">
              Total Plans
            </span>
            <Layers size={15} className="hidden sm:block text-[#173F35]" />
          </div>
          <p className="mt-1.5 text-2xl font-bold text-[#202923] tabular-nums">
            {plans.length}
          </p>
          <p className="text-[11px] text-[#6B756E]">Configured plans</p>
        </Card>

        <Card padding="sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#6B756E]">
              Active Plans
            </span>
            <Check size={15} className="hidden sm:block text-[#1D6B44]" />
          </div>
          <p className="mt-1.5 text-2xl font-bold text-[#1D6B44] tabular-nums">
            {activePlansCount}
          </p>
          <p className="text-[11px] text-[#6B756E]">Available to assign</p>
        </Card>

        <Card padding="sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#6B756E]">
              Students Assigned
            </span>
            <Users size={15} className="hidden sm:block text-[#173F35]" />
          </div>
          <p className="mt-1.5 text-2xl font-bold text-[#173F35] tabular-nums">
            {totalAssignedStudents}
          </p>
          <p className="text-[11px] text-[#6B756E]">Active subscriptions</p>
        </Card>
      </section>

      {/* Search & Filter */}
      <Card padding="sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Plan status filter">
            {(['All', 'Active', 'Inactive'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={statusFilter === tab}
                onClick={() => setStatusFilter(tab)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  statusFilter === tab
                    ? 'border-[#173F35] bg-[#173F35] text-white'
                    : 'border-[#E8EBE5] bg-white text-[#5E6761] hover:bg-[#FAFBF7]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#777F79]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search plan name..."
              aria-label="Search mess plans"
              className="h-10 w-full rounded-xl border border-[#DCE1D7] bg-white pl-9 pr-3 text-xs sm:text-sm text-[#202923] focus:border-[#173F35] focus:outline-none"
            />
          </div>
        </div>
      </Card>

      {/* Plans List */}
      {filteredPlans.length === 0 ? (
        <Card padding="lg">
          <EmptyState
            icon={<Layers size={22} />}
            title="No Plans Found"
            description="Create a monthly mess plan or reset your active filter."
            action={
              <Button variant="primary" size="sm" onClick={openCreateModal}>
                Create New Plan
              </Button>
            }
          />
        </Card>
      ) : (
        <>
          {/* Mobile Plan Cards */}
          <div className="space-y-3 lg:hidden">
            {filteredPlans.map((plan) => {
              const count = assignedCountByPlan[plan.id] ?? 0;
              return (
                <Card key={plan.id} padding="md" className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-[#202923]">
                          {plan.name}
                        </h3>
                        <StatusBadge
                          variant={plan.isActive ? 'success' : 'neutral'}
                          dot
                        >
                          {plan.isActive ? 'Active' : 'Inactive'}
                        </StatusBadge>
                      </div>
                      {plan.description && (
                        <p className="mt-1 text-xs leading-relaxed text-[#6B756E]">
                          {plan.description}
                        </p>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-lg font-bold text-[#173F35] tabular-nums">
                        {formatCurrencyINR(plan.monthlyPrice)}
                      </p>
                      <p className="text-[11px] text-[#6B756E]">
                        {plan.billingDuration}
                      </p>
                    </div>
                  </div>

                  {/* Included Meal Badges */}
                  <div className="flex flex-wrap gap-1.5">
                    {MEAL_OPTIONS.map((m) => {
                      const included = plan.includedMeals.includes(m.key);
                      return (
                        <span
                          key={m.key}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium ${
                            included
                              ? 'border-[#C6E3D0] bg-[#EAF5EE] text-[#1D6B44]'
                              : 'border-[#E8EBE5] bg-[#FAFBF7] text-[#8E9690] line-through'
                          }`}
                        >
                          {m.label}
                        </span>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between border-t border-[#E8EBE5] pt-3 text-xs">
                    <button
                      type="button"
                      onClick={() => setInspectingPlan(plan)}
                      className="inline-flex items-center gap-1.5 font-semibold text-[#173F35] hover:underline cursor-pointer"
                    >
                      <Users size={13} />
                      <span>
                        {count} {count === 1 ? 'student' : 'students'} assigned
                      </span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        leftIcon={<Edit3 size={13} />}
                        onClick={() => openEditModal(plan)}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setToggleTarget(plan)}
                        aria-label={
                          plan.isActive
                            ? `Deactivate ${plan.name}`
                            : `Activate ${plan.name}`
                        }
                        className={
                          plan.isActive
                            ? 'text-[#9A5B13] hover:bg-[#FDF4E3]'
                            : 'text-[#1D6B44] hover:bg-[#EAF5EE]'
                        }
                      >
                        <Power size={15} />
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>

          {/* Desktop Plans Table */}
          <Card padding="none" className="hidden lg:block overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E8EBE5] bg-[#FAFBF7] text-[11px] font-semibold uppercase tracking-wider text-[#6B756E]">
                    <th className="px-5 py-3.5">Plan Name & Description</th>
                    <th className="px-5 py-3.5">Monthly Price</th>
                    <th className="px-5 py-3.5">Included Meals</th>
                    <th className="px-5 py-3.5">Assigned</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8EBE5] text-sm">
                  {filteredPlans.map((plan) => {
                    const count = assignedCountByPlan[plan.id] ?? 0;
                    return (
                      <tr
                        key={plan.id}
                        className="hover:bg-[#FAFBF7]/75 transition-colors"
                      >
                        <td className="px-5 py-4 max-w-xs">
                          <p className="font-semibold text-[#202923]">
                            {plan.name}
                          </p>
                          {plan.description && (
                            <p className="mt-0.5 text-xs text-[#6B756E] line-clamp-2">
                              {plan.description}
                            </p>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <p className="font-bold text-[#173F35] tabular-nums">
                            {formatCurrencyINR(plan.monthlyPrice)}
                          </p>
                          <p className="text-[11px] text-[#6B756E]">
                            {plan.billingDuration}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex flex-wrap gap-1.5">
                            {MEAL_OPTIONS.map((m) => {
                              const included = plan.includedMeals.includes(m.key);
                              return (
                                <span
                                  key={m.key}
                                  className={`rounded-lg border px-2 py-0.5 text-xs font-medium ${
                                    included
                                      ? 'border-[#C6E3D0] bg-[#EAF5EE] text-[#1D6B44]'
                                      : 'border-[#E8EBE5] bg-[#FAFBF7] text-[#9AA29C] line-through'
                                  }`}
                                >
                                  {m.label}
                                </span>
                              );
                            })}
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <button
                            type="button"
                            onClick={() => setInspectingPlan(plan)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8EBE5] bg-white px-2.5 py-1 text-xs font-semibold text-[#173F35] hover:bg-[#EEF3EB] cursor-pointer"
                          >
                            <Users size={13} />
                            <span>{count}</span>
                          </button>
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge
                            variant={plan.isActive ? 'success' : 'neutral'}
                            dot
                          >
                            {plan.isActive ? 'Active' : 'Inactive'}
                          </StatusBadge>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              variant="outline"
                              size="sm"
                              leftIcon={<Edit3 size={13} />}
                              onClick={() => openEditModal(plan)}
                            >
                              Edit
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setToggleTarget(plan)}
                              className={
                                plan.isActive
                                  ? 'text-[#9A5B13] hover:bg-[#FDF4E3]'
                                  : 'text-[#1D6B44] hover:bg-[#EAF5EE]'
                              }
                            >
                              {plan.isActive ? 'Deactivate' : 'Activate'}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      {/* Create / Edit Plan Modal */}
      <Modal
        open={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        title={editingPlan ? 'Edit Mess Plan' : 'Create New Monthly Plan'}
        subtitle="Configure pricing and choose any combination of included meals"
        maxWidthClass="sm:max-w-lg"
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <InputField
            id="plan-name"
            label="Plan Name"
            required
            placeholder="e.g., Lunch + Dinner Plan"
            value={planName}
            onChange={(e) => setPlanName(e.target.value)}
            error={errors.name}
          />

          <TextareaField
            id="plan-desc"
            label="Description (Optional)"
            rows={2}
            placeholder="Describe who this meal plan is suited for..."
            value={planDesc}
            onChange={(e) => setPlanDesc(e.target.value)}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <InputField
              id="plan-price"
              label="Monthly Price (INR)"
              type="number"
              required
              min={1}
              placeholder="e.g., 2700"
              value={monthlyPrice}
              onChange={(e) => setMonthlyPrice(e.target.value)}
              error={errors.price}
              leftIcon={<IndianRupee size={15} />}
            />

            <InputField
              id="plan-duration"
              label="Billing Duration"
              value="Monthly"
              disabled
              className="bg-[#FAFBF7] text-[#5E6761]"
            />
          </div>

          {/* Three Independent Meal Checkboxes */}
          <div className="space-y-2">
            <span className="block text-sm font-medium text-[#202923]">
              Included Meals <span className="text-[#A63A3A]">*</span>
            </span>
            <p className="text-xs text-[#6B756E]">
              Select any valid combination of meals covered by this plan.
            </p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 pt-1">
              {MEAL_OPTIONS.map((opt) => {
                const checked = includedMeals.includes(opt.key);
                return (
                  <label
                    key={opt.key}
                    className={`flex items-center gap-2.5 rounded-xl border p-3 transition-colors cursor-pointer ${
                      checked
                        ? 'border-[#173F35] bg-[#EEF3EB]/80 text-[#173F35]'
                        : 'border-[#E8EBE5] bg-white text-[#414B44] hover:bg-[#FAFBF7]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleMealSelection(opt.key)}
                      className="h-4 w-4 rounded accent-[#173F35]"
                    />
                    <div>
                      <span className="block text-xs font-semibold">
                        {opt.label}
                      </span>
                      <span className="block text-[11px] text-[#6B756E]">
                        {opt.timing}
                      </span>
                    </div>
                  </label>
                );
              })}
            </div>
            {errors.meals && (
              <p role="alert" className="text-xs font-medium text-[#A63A3A]">
                {errors.meals}
              </p>
            )}
          </div>

          <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
            <Button
              variant="outline"
              onClick={() => setFormModalOpen(false)}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              leftIcon={<Check size={15} />}
              className="w-full sm:w-auto"
            >
              Save Plan
            </Button>
          </div>
        </form>
      </Modal>

      {/* Assigned Students Modal */}
      <Modal
        open={Boolean(inspectingPlan)}
        onClose={() => setInspectingPlan(null)}
        title="Assigned Students"
        subtitle={
          inspectingPlan
            ? `${inspectingPlan.name} · ${formatCurrencyINR(
                inspectingPlan.monthlyPrice
              )}/month (${formatIncludedMeals(inspectingPlan.includedMeals)})`
            : undefined
        }
        maxWidthClass="sm:max-w-md"
      >
        {inspectingPlan && (
          <div className="space-y-3">
            {inspectingStudents.length === 0 ? (
              <EmptyState
                icon={<Users size={20} />}
                title="No Students Currently Assigned"
                description="Assign this plan to students during registration approval or from the Students page."
              />
            ) : (
              <div className="divide-y divide-[#E8EBE5] max-h-72 overflow-y-auto">
                {inspectingStudents.map((st) => (
                  <div
                    key={st.id}
                    className="flex items-center justify-between gap-3 py-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar name={st.name} src={st.avatarUrl} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#202923]">
                          {st.name}
                        </p>
                        <p className="text-xs text-[#6B756E]">
                          {st.id} · {st.hostel}
                        </p>
                      </div>
                    </div>
                    <StatusBadge
                      variant={
                        st.accountStatus === 'Active' ? 'success' : 'neutral'
                      }
                    >
                      {st.accountStatus}
                    </StatusBadge>
                  </div>
                ))}
              </div>
            )}

            <Button
              variant="outline"
              fullWidth
              onClick={() => setInspectingPlan(null)}
            >
              Close
            </Button>
          </div>
        )}
      </Modal>

      {/* Activate / Deactivate Confirmation */}
      <ConfirmDialog
        open={Boolean(toggleTarget)}
        onClose={() => setToggleTarget(null)}
        onConfirm={() => {
          if (toggleTarget) onTogglePlanStatus(toggleTarget.id);
        }}
        title={
          toggleTarget?.isActive
            ? 'Deactivate Mess Plan?'
            : 'Activate Mess Plan?'
        }
        description={
          toggleTarget
            ? toggleTarget.isActive
              ? `Deactivating "${toggleTarget.name}" archives it from new student assignments while preserving existing student and payment records.`
              : `Re-activating "${toggleTarget.name}" makes it available for assigning to students.`
            : ''
        }
        confirmLabel={toggleTarget?.isActive ? 'Deactivate Plan' : 'Activate Plan'}
        confirmVariant={toggleTarget?.isActive ? 'danger' : 'primary'}
      />
    </div>
  );
}
