import {
  AlertTriangle,
  CalendarClock,
  CalendarRange,
  History,
  IndianRupee,
  Info,
  PauseCircle,
  PlayCircle,
  Plus,
  Receipt,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import type {
  AdminPaymentEntry,
  BillingAdjustmentAudit,
  BillingPeriod,
  ManagedStudent,
  MessPlan,
  MessServiceStatus,
  PaymentMethod,
  PaymentStatus,
} from '../../types';
import {
  calculateCycleEndDate,
  calculateNextCycleStartDate,
  formatBillingPeriodRange,
  getPayablePeriodOptions,
  isValidIsoDate,
  resolveStudentBillingSnapshot,
  UPCOMING_RENEWAL_WINDOW_DAYS,
} from '../../lib/billingUtils';
import {
  formatCurrencyINR,
  formatShortDate,
  getActualTodayIso,
} from '../../lib/dateUtils';
import { formatIncludedMeals } from '../../lib/planUtils';
import {
  MessServiceStatusBadge,
  PauseMessModal,
  ResumeMessModal,
} from '../../components/admin/MessPauseModals';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import {
  InputField,
  SelectField,
  TextareaField,
} from '../../components/ui/FormField';
import { Modal } from '../../components/ui/Modal';
import { StatusBadge } from '../../components/ui/StatusBadge';

interface AdminFeesPageProps {
  students: ManagedStudent[];
  plans: MessPlan[];
  billingPeriods: BillingPeriod[];
  payments: AdminPaymentEntry[];
  billingAdjustments: BillingAdjustmentAudit[];
  onRecordPayment: (payload: {
    studentId: string;
    billingPeriodId: string;
    targetPeriod: BillingPeriod;
    isNewPeriod: boolean;
    amount: number;
    paymentDate: string;
    method: PaymentMethod;
    transactionRef?: string;
    notes?: string;
  }) => { ok: boolean; error?: string };
  onAdjustBillingSchedule: (payload: {
    studentId: string;
    newServiceStartDate: string;
    newFirstBillingStartDate: string;
    reason: string;
  }) => { ok: boolean; error?: string };
  onPauseMess?: (payload: {
    studentId: string;
    pauseEffectiveDate: string;
    expectedResumeDate?: string;
    reason?: string;
    adminNotes?: string;
  }) => string | null;
  onResumeMess?: (payload: {
    studentId: string;
    resumeEffectiveDate: string;
    adminNotes?: string;
  }) => string | null;
}

type LedgerStatusFilter =
  | 'All'
  | PaymentStatus
  | 'Scheduled'
  | 'No Plan';

type RenewalFilter =
  | 'All'
  | 'Upcoming5'
  | 'Upcoming7'
  | 'Overdue'
  | 'ExactDate';

export function AdminFeesPage({
  students,
  plans,
  billingPeriods,
  payments,
  billingAdjustments,
  onRecordPayment,
  onAdjustBillingSchedule,
  onPauseMess,
  onResumeMess,
}: AdminFeesPageProps) {
  const todayIso = getActualTodayIso();

  const [viewMode, setViewMode] = useState<'ledger' | 'history' | 'audit'>(
    'ledger'
  );
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<LedgerStatusFilter>('All');
  const [serviceFilter, setServiceFilter] = useState<'All' | MessServiceStatus>(
    'All'
  );
  const [renewalFilter, setRenewalFilter] = useState<RenewalFilter>('All');
  const [exactRenewalDate, setExactRenewalDate] = useState('');
  const [methodFilter, setMethodFilter] = useState<'All' | PaymentMethod>('All');
  const [historyDateFrom, setHistoryDateFrom] = useState('');
  const [historyDateTo, setHistoryDateTo] = useState('');

  const [recordOpen, setRecordOpen] = useState(false);
  const [adjustTargetStudent, setAdjustTargetStudent] =
    useState<ManagedStudent | null>(null);
  const [pauseModalStudentId, setPauseModalStudentId] = useState<string | null>(
    null
  );
  const [resumeModalStudentId, setResumeModalStudentId] = useState<string | null>(
    null
  );
  const [detailPayment, setDetailPayment] =
    useState<AdminPaymentEntry | null>(null);

  // Record Payment form state
  const [payStudentId, setPayStudentId] = useState(
    students[0]?.id ?? 'MM2026001'
  );
  const [payPeriodId, setPayPeriodId] = useState('');
  const [payAmount, setPayAmount] = useState('');
  const [payDate, setPayDate] = useState(todayIso);
  const [payMethod, setPayMethod] = useState<PaymentMethod>('UPI');
  const [payTxnRef, setPayTxnRef] = useState('');
  const [payNotes, setPayNotes] = useState('');
  const [payError, setPayError] = useState('');

  // Adjust Billing Schedule Modal state
  const [adjServiceStart, setAdjServiceStart] = useState(todayIso);
  const [adjBillingStart, setAdjBillingStart] = useState(todayIso);
  const [adjReason, setAdjReason] = useState('');
  const [adjError, setAdjError] = useState('');

  const resolveStudentPlan = useCallback(
    (st: ManagedStudent) =>
      st.assignedPlanId
        ? plans.find((p) => p.id === st.assignedPlanId) ?? null
        : null,
    [plans]
  );

  // Resolve individual rolling 30-day billing state for every active student
  const allStudentRows = useMemo(() => {
    return students
      .filter((s) => s.accountStatus === 'Active')
      .map((st) => {
        const plan = resolveStudentPlan(st);
        const billing = resolveStudentBillingSnapshot({
          student: st,
          plan,
          billingPeriods,
          payments,
          referenceDateIso: todayIso,
        });
        const latestPayment = billing.paymentHistory[0] ?? null;
        return { student: st, plan, billing, latestPayment };
      });
  }, [students, resolveStudentPlan, billingPeriods, payments, todayIso]);

  const filteredLedger = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allStudentRows.filter(({ student, plan, billing }) => {
      if (statusFilter !== 'All' && billing.overallStatus !== statusFilter) {
        return false;
      }
      if (
        serviceFilter !== 'All' &&
        billing.messServiceStatus !== serviceFilter
      ) {
        return false;
      }

      if (renewalFilter === 'Upcoming5') {
        if (
          billing.daysUntilRenewal === null ||
          billing.daysUntilRenewal > UPCOMING_RENEWAL_WINDOW_DAYS
        ) {
          return false;
        }
      } else if (renewalFilter === 'Upcoming7') {
        if (
          billing.daysUntilRenewal === null ||
          billing.daysUntilRenewal > 7
        ) {
          return false;
        }
      } else if (renewalFilter === 'Overdue') {
        if (!billing.hasOverdue) return false;
      } else if (renewalFilter === 'ExactDate' && exactRenewalDate) {
        if (billing.nextRenewalDate !== exactRenewalDate) return false;
      }

      if (q) {
        const hay = `${student.name} ${student.id} ${student.hostel} ${
          plan?.name ?? ''
        }`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    allStudentRows,
    statusFilter,
    serviceFilter,
    renewalFilter,
    exactRenewalDate,
    search,
  ]);

  const overviewStats = useMemo(() => {
    let expectedTotal = 0;
    let collectedCycleTotal = 0;
    let outstandingTotal = 0;
    let paidStudents = 0;
    let overdueStudents = 0;
    let upcomingRenewals = 0;

    allStudentRows.forEach(({ plan, billing }) => {
      if (!plan) return;
      if (billing.currentPeriod) {
        expectedTotal += billing.currentPeriod.period.monthlyFee;
        collectedCycleTotal += billing.currentPeriod.paidAmount;
      }
      outstandingTotal += billing.totalUnpaidPastAndCurrent;

      if (billing.overallStatus === 'Paid') paidStudents += 1;
      if (billing.hasOverdue) overdueStudents += 1;
      if (billing.isUpcomingRenewal) upcomingRenewals += 1;
    });

    const totalCashCollectedAllTime = payments.reduce(
      (sum, p) => sum + p.amount,
      0
    );

    return {
      expectedTotal,
      collectedCycleTotal,
      totalCashCollectedAllTime,
      outstandingTotal,
      paidStudents,
      overdueStudents,
      upcomingRenewals,
    };
  }, [allStudentRows, payments]);

  const filteredHistory = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...payments]
      .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate))
      .filter((p) => {
        if (methodFilter !== 'All' && p.method !== methodFilter) return false;
        if (statusFilter !== 'All' && p.status !== statusFilter) return false;
        if (historyDateFrom && p.paymentDate < historyDateFrom) return false;
        if (historyDateTo && p.paymentDate > historyDateTo) return false;
        if (q) {
          const hay =
            `${p.studentName} ${p.studentId} ${p.receiptRef} ${
              p.transactionRef ?? ''
            } ${p.billingPeriodLabel} ${p.studentHostel}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [
    payments,
    methodFilter,
    statusFilter,
    historyDateFrom,
    historyDateTo,
    search,
  ]);

  const badgeVariant = (
    status: PaymentStatus | 'Scheduled' | 'No Plan'
  ) => {
    if (status === 'Paid') return 'success';
    if (status === 'Partial' || status === 'Pending') return 'warning';
    if (status === 'Overdue') return 'error';
    if (status === 'Scheduled') return 'sage';
    return 'neutral';
  };

  const selectedPayStudent = useMemo(
    () => students.find((s) => s.id === payStudentId) ?? null,
    [students, payStudentId]
  );
  const selectedPayStudentPlan = selectedPayStudent
    ? resolveStudentPlan(selectedPayStudent)
    : null;

  const payablePeriodOptions = useMemo(() => {
    if (!selectedPayStudent) return [];
    return getPayablePeriodOptions({
      student: selectedPayStudent,
      plan: selectedPayStudentPlan,
      billingPeriods,
      payments,
      referenceDateIso: todayIso,
    });
  }, [
    selectedPayStudent,
    selectedPayStudentPlan,
    billingPeriods,
    payments,
    todayIso,
  ]);

  const selectedPeriodOption =
    payablePeriodOptions.find((o) => o.period.id === payPeriodId) ??
    payablePeriodOptions[0] ??
    null;

  const handleOpenRecordModal = (presetStudentId?: string) => {
    const firstActive = students.find((s) => s.accountStatus === 'Active');
    const targetId = presetStudentId ?? firstActive?.id ?? students[0]?.id ?? '';
    const targetSt = students.find((s) => s.id === targetId);
    const targetPlan = targetSt ? resolveStudentPlan(targetSt) : null;
    const opts = targetSt
      ? getPayablePeriodOptions({
          student: targetSt,
          plan: targetPlan,
          billingPeriods,
          payments,
          referenceDateIso: todayIso,
        })
      : [];

    setPayStudentId(targetId);
    setPayPeriodId(opts[0]?.period.id ?? '');
    setPayAmount(opts[0] ? String(opts[0].remainingAmount) : '');
    setPayDate(todayIso);
    setPayMethod('UPI');
    setPayTxnRef('');
    setPayNotes('');
    setPayError('');
    setRecordOpen(true);
  };

  const handleSubmitPayment = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedPayStudent || !selectedPayStudentPlan) {
      setPayError(
        'Selected student must have an assigned meal plan and service start date before recording fees.'
      );
      return;
    }
    if (!selectedPeriodOption) {
      setPayError(
        'No eligible 30-day billing period available. Ensure service start date is set.'
      );
      return;
    }

    const amt = Number(payAmount);
    const outcome = onRecordPayment({
      studentId: payStudentId,
      billingPeriodId: selectedPeriodOption.period.id,
      targetPeriod: selectedPeriodOption.period,
      isNewPeriod: selectedPeriodOption.isVirtualAdvancePeriod,
      amount: amt,
      paymentDate: payDate,
      method: payMethod,
      transactionRef: payTxnRef.trim() || undefined,
      notes: payNotes.trim() || undefined,
    });

    if (!outcome.ok) {
      setPayError(outcome.error ?? 'Could not record payment.');
      return;
    }

    setRecordOpen(false);
  };

  const openAdjustModal = (st: ManagedStudent) => {
    const baseStart = st.messServiceStartDate ?? todayIso;
    setAdjustTargetStudent(st);
    setAdjServiceStart(baseStart);
    setAdjBillingStart(st.firstBillingCycleStartDate ?? baseStart);
    setAdjReason('');
    setAdjError('');
  };

  const handleSubmitAdjustment = (e: FormEvent) => {
    e.preventDefault();
    if (!adjustTargetStudent) return;
    if (!isValidIsoDate(adjServiceStart) || !isValidIsoDate(adjBillingStart)) {
      setAdjError('Enter valid dates for service start and billing start.');
      return;
    }
    if (adjBillingStart < adjServiceStart) {
      setAdjError('Billing cycle cannot begin before the service start date.');
      return;
    }
    if (!adjReason.trim() || adjReason.trim().length < 4) {
      setAdjError(
        'Enter an explicit audit reason for adjusting this student’s billing schedule.'
      );
      return;
    }
    const outcome = onAdjustBillingSchedule({
      studentId: adjustTargetStudent.id,
      newServiceStartDate: adjServiceStart,
      newFirstBillingStartDate: adjBillingStart,
      reason: adjReason.trim(),
    });
    if (!outcome.ok) {
      setAdjError(outcome.error ?? 'Failed to adjust schedule.');
      return;
    }
    setAdjustTargetStudent(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-[#202923]">
            Fees &amp; Payments (30-Day Rolling Cycles)
          </h2>
          <p className="mt-1 text-sm text-[#6B756E]">
            Individual 30-day billing schedules per student, manual Cash/UPI
            collection, renewal tracking, and audit adjustments.
          </p>
        </div>

        <Button
          variant="primary"
          leftIcon={<Plus size={16} />}
          onClick={() => handleOpenRecordModal()}
        >
          Record Payment
        </Button>
      </div>

      {/* A. Billing Overview Cards */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-6 sm:gap-4">
        <Card
          padding="sm"
          className="bg-[#173F35] text-white border-[#173F35] col-span-2 lg:col-span-2"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-[#C9D6C3]">
                Active 30-Day Cycle Expected Total
              </p>
              <p className="mt-1.5 text-2xl font-bold tabular-nums">
                {formatCurrencyINR(overviewStats.expectedTotal)}
              </p>
              <p className="mt-0.5 text-xs text-[#A8B9A0]">
                Total recorded revenue:{' '}
                {formatCurrencyINR(overviewStats.totalCashCollectedAllTime)}
              </p>
            </div>
            <IndianRupee
              size={22}
              className="text-[#A8B9A0]"
              aria-hidden="true"
            />
          </div>
        </Card>

        <Card padding="sm">
          <p className="text-xs font-medium text-[#6B756E]">Cycle Collected</p>
          <p className="mt-1.5 text-xl font-bold text-[#1D6B44] tabular-nums">
            {formatCurrencyINR(overviewStats.collectedCycleTotal)}
          </p>
          <p className="text-[11px] text-[#6B756E]">
            {overviewStats.paidStudents} settled
          </p>
        </Card>

        <Card padding="sm">
          <p className="text-xs font-medium text-[#6B756E]">
            Outstanding Balance
          </p>
          <p className="mt-1.5 text-xl font-bold text-[#9A5B13] tabular-nums">
            {formatCurrencyINR(overviewStats.outstandingTotal)}
          </p>
          <p className="text-[11px] text-[#6B756E]">Pending &amp; overdue</p>
        </Card>

        <Card padding="sm">
          <p className="text-xs font-medium text-[#6B756E]">Overdue</p>
          <p className="mt-1.5 text-xl font-bold text-[#A63A3A] tabular-nums">
            {overviewStats.overdueStudents}
          </p>
          <p className="text-[11px] text-[#6B756E]">Students past due date</p>
        </Card>

        <Card padding="sm">
          <p className="text-xs font-medium text-[#6B756E]">
            Upcoming Renewals
          </p>
          <p className="mt-1.5 text-xl font-bold text-[#173F35] tabular-nums">
            {overviewStats.upcomingRenewals}
          </p>
          <p className="text-[11px] text-[#6B756E]">Within next 5 days</p>
        </Card>
      </section>

      {/* Tabs + Filters */}
      <Card padding="sm" className="space-y-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="inline-flex flex-wrap rounded-xl border border-[#E8EBE5] bg-[#FAFBF7] p-1 w-fit">
            <button
              type="button"
              onClick={() => setViewMode('ledger')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === 'ledger'
                  ? 'bg-[#173F35] text-white'
                  : 'text-[#5E6761] hover:text-[#202923]'
              }`}
            >
              Student Billing Ledger ({filteredLedger.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('history')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === 'history'
                  ? 'bg-[#173F35] text-white'
                  : 'text-[#5E6761] hover:text-[#202923]'
              }`}
            >
              Payment History ({filteredHistory.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('audit')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === 'audit'
                  ? 'bg-[#173F35] text-white'
                  : 'text-[#5E6761] hover:text-[#202923]'
              }`}
            >
              Schedule Audit ({billingAdjustments.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search
                size={14}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#777F79]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search student, ID, period, ref..."
                aria-label="Search fees"
                className="h-9 w-full rounded-xl border border-[#DCE1D7] bg-white pl-8 pr-3 text-xs text-[#202923] focus:border-[#173F35] focus:outline-none"
              />
            </div>

            {viewMode === 'ledger' && (
              <>
                <select
                  value={serviceFilter}
                  onChange={(e) =>
                    setServiceFilter(e.target.value as 'All' | MessServiceStatus)
                  }
                  aria-label="Filter by mess service status"
                  className="h-9 rounded-xl border border-[#DCE1D7] bg-white px-2.5 text-xs text-[#202923] focus:border-[#173F35] focus:outline-none"
                >
                  <option value="All">All Mess States</option>
                  <option value="Active">Active</option>
                  <option value="Paused">Paused</option>
                  <option value="Not Started">Not Started</option>
                  <option value="Expired">Expired</option>
                </select>
                <select
                  value={renewalFilter}
                  onChange={(e) =>
                    setRenewalFilter(e.target.value as RenewalFilter)
                  }
                  aria-label="Filter by renewal schedule"
                  className="h-9 rounded-xl border border-[#DCE1D7] bg-white px-2.5 text-xs text-[#202923] focus:border-[#173F35] focus:outline-none"
                >
                  <option value="All">All Renewal Dates</option>
                  <option value="Upcoming5">Renewing ≤ 5 Days</option>
                  <option value="Upcoming7">Renewing ≤ 7 Days</option>
                  <option value="Overdue">Overdue Only</option>
                  <option value="ExactDate">Specific Renewal Date</option>
                </select>

                {renewalFilter === 'ExactDate' && (
                  <input
                    type="date"
                    value={exactRenewalDate}
                    onChange={(e) => setExactRenewalDate(e.target.value)}
                    aria-label="Exact renewal date"
                    className="h-9 rounded-xl border border-[#DCE1D7] bg-white px-2.5 text-xs text-[#202923]"
                  />
                )}
              </>
            )}

            {viewMode === 'history' && (
              <>
                <input
                  type="date"
                  value={historyDateFrom}
                  onChange={(e) => setHistoryDateFrom(e.target.value)}
                  aria-label="Payment date from"
                  className="h-9 rounded-xl border border-[#DCE1D7] bg-white px-2.5 text-xs text-[#202923]"
                />
                <input
                  type="date"
                  value={historyDateTo}
                  onChange={(e) => setHistoryDateTo(e.target.value)}
                  aria-label="Payment date to"
                  className="h-9 rounded-xl border border-[#DCE1D7] bg-white px-2.5 text-xs text-[#202923]"
                />
                <select
                  value={methodFilter}
                  onChange={(e) =>
                    setMethodFilter(e.target.value as 'All' | PaymentMethod)
                  }
                  aria-label="Filter payment method"
                  className="h-9 rounded-xl border border-[#DCE1D7] bg-white px-2.5 text-xs text-[#202923] focus:border-[#173F35] focus:outline-none"
                >
                  <option value="All">All Methods</option>
                  <option value="UPI">UPI</option>
                  <option value="Cash">Cash</option>
                </select>
              </>
            )}

            {viewMode !== 'audit' && (
              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as LedgerStatusFilter)
                }
                aria-label="Filter payment status"
                className="h-9 rounded-xl border border-[#DCE1D7] bg-white px-2.5 text-xs text-[#202923] focus:border-[#173F35] focus:outline-none"
              >
                <option value="All">All Statuses</option>
                <option value="Paid">Paid</option>
                <option value="Partial">Partial</option>
                <option value="Pending">Pending</option>
                <option value="Overdue">Overdue</option>
                {viewMode === 'ledger' && (
                  <>
                    <option value="Scheduled">Scheduled (Future Start)</option>
                    <option value="No Plan">No Plan</option>
                  </>
                )}
              </select>
            )}
          </div>
        </div>
      </Card>

      {/* B. Individual Student Billing Ledger */}
      {viewMode === 'ledger' && (
        <>
          {filteredLedger.length === 0 ? (
            <Card padding="lg">
              <EmptyState
                icon={<IndianRupee size={22} />}
                title="No Student Billing Records Found"
                description="Adjust status, renewal window, or search filters."
              />
            </Card>
          ) : (
            <>
              <div className="space-y-3 lg:hidden">
                {filteredLedger.map(
                  ({ student, plan, billing, latestPayment }) => (
                    <Card key={student.id} padding="md" className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-[#202923]">
                            {student.name}
                          </p>
                          <p className="text-xs text-[#6B756E]">
                            {student.id} · {student.hostel}
                          </p>
                          <p className="mt-0.5 text-xs font-medium text-[#173F35]">
                            {plan ? plan.name : 'Plan not assigned'}
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <StatusBadge
                            variant={badgeVariant(billing.overallStatus)}
                            dot
                          >
                            {billing.overallStatus}
                          </StatusBadge>
                          <MessServiceStatusBadge
                            status={billing.messServiceStatus}
                            dot={false}
                          />
                        </div>
                      </div>

                      <div className="rounded-xl border border-[#E8EBE5] bg-[#FAFBF7] p-3 text-xs space-y-1.5">
                        <div className="flex justify-between">
                          <span className="text-[#6B756E]">
                            {billing.isPaused
                              ? 'Paused Since:'
                              : billing.activationState === 'not-started'
                                ? 'Service Starts:'
                                : 'Current 30d Cycle:'}
                          </span>
                          <span className="font-semibold text-[#202923]">
                            {billing.isPaused && billing.pauseInfo
                              ? `${formatShortDate(
                                  billing.pauseInfo.pauseEffectiveDate
                                )} (${billing.pauseInfo.frozenRemainingDays}d frozen)`
                              : billing.currentPeriod
                                ? formatBillingPeriodRange(
                                    billing.currentPeriod.period.startDate,
                                    billing.currentPeriod.period.endDate
                                  )
                                : billing.scheduledPreviewCycle
                                  ? formatBillingPeriodRange(
                                      billing.scheduledPreviewCycle.startDate,
                                      billing.scheduledPreviewCycle.endDate
                                    )
                                  : '—'}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#6B756E]">Next Renewal:</span>
                          <span className="font-medium text-[#173F35]">
                            {billing.isPaused
                              ? 'Paused until resumed'
                              : billing.nextRenewalDate
                                ? formatShortDate(billing.nextRenewalDate)
                                : '—'}
                            {billing.isUpcomingRenewal && ' (Soon)'}
                          </span>
                        </div>
                        {latestPayment && (
                          <div className="flex justify-between">
                            <span className="text-[#6B756E]">Last Paid:</span>
                            <span className="text-[#202923]">
                              {formatCurrencyINR(latestPayment.amount)} on{' '}
                              {formatShortDate(latestPayment.paymentDate)}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-xs">
                        <div>
                          <span className="text-[#777F79]">Plan Fee</span>
                          <p className="font-semibold text-[#202923]">
                            {plan ? formatCurrencyINR(plan.monthlyPrice) : '—'}
                          </p>
                        </div>
                        <div>
                          <span className="text-[#777F79]">Cycle Paid</span>
                          <p className="font-semibold text-[#1D6B44]">
                            {formatCurrencyINR(
                              billing.currentPeriod?.paidAmount ?? 0
                            )}
                          </p>
                        </div>
                        <div>
                          <span className="text-[#777F79]">Balance Due</span>
                          <p
                            className={`font-semibold ${
                              billing.hasOverdue
                                ? 'text-[#A63A3A]'
                                : 'text-[#9A5B13]'
                            }`}
                          >
                            {formatCurrencyINR(billing.totalUnpaidPastAndCurrent)}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {plan && student.messServiceStartDate && (
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => handleOpenRecordModal(student.id)}
                            className="flex-1"
                          >
                            Record Payment
                          </Button>
                        )}
                        {onResumeMess &&
                          billing.messServiceStatus === 'Paused' && (
                            <Button
                              variant="primary"
                              size="sm"
                              leftIcon={<PlayCircle size={13} />}
                              onClick={() => setResumeModalStudentId(student.id)}
                            >
                              Resume Mess
                            </Button>
                          )}
                        {onPauseMess &&
                          billing.messServiceStatus === 'Active' && (
                            <Button
                              variant="outline"
                              size="sm"
                              leftIcon={<PauseCircle size={13} />}
                              onClick={() => setPauseModalStudentId(student.id)}
                              className="border-[#F0D7A7] text-[#9A5B13] hover:bg-[#FDF4E3]"
                            >
                              Pause Mess
                            </Button>
                          )}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openAdjustModal(student)}
                        >
                          Adjust
                        </Button>
                      </div>
                    </Card>
                  )
                )}
              </div>

              <Card padding="none" className="hidden lg:block overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#E8EBE5] bg-[#FAFBF7] text-[11px] font-semibold uppercase tracking-wider text-[#6B756E]">
                        <th className="px-5 py-3.5">Student</th>
                        <th className="px-5 py-3.5">Plan &amp; Fee</th>
                        <th className="px-5 py-3.5">Current 30-Day Period</th>
                        <th className="px-5 py-3.5">Next Renewal</th>
                        <th className="px-5 py-3.5">Paid / Due</th>
                        <th className="px-5 py-3.5">Status</th>
                        <th className="px-5 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E8EBE5] text-sm">
                      {filteredLedger.map(
                        ({ student, plan, billing, latestPayment }) => (
                          <tr
                            key={student.id}
                            className="hover:bg-[#FAFBF7]/75 transition-colors"
                          >
                            <td className="px-5 py-3.5">
                              <p className="font-semibold text-[#202923]">
                                {student.name}
                              </p>
                              <p className="text-xs text-[#6B756E]">
                                <span className="font-mono font-semibold text-[#173F35]">
                                  {student.id}
                                </span>{' '}
                                · {student.hostel}
                              </p>
                            </td>
                            <td className="px-5 py-3.5 text-xs">
                              {plan ? (
                                <div>
                                  <p className="font-semibold text-[#202923]">
                                    {plan.name}
                                  </p>
                                  <p className="text-[#173F35] font-medium tabular-nums">
                                    {formatCurrencyINR(plan.monthlyPrice)} / 30d
                                  </p>
                                </div>
                              ) : (
                                <span className="font-medium text-[#9A5B13]">
                                  Plan not assigned
                                </span>
                              )}
                            </td>
                            <td className="px-5 py-3.5 text-xs text-[#202923]">
                              {billing.isPaused && billing.pauseInfo ? (
                                <div>
                                  <p className="font-semibold text-[#9A5B13]">
                                    Paused ·{' '}
                                    {billing.pauseInfo.frozenRemainingDays}d
                                    frozen
                                  </p>
                                  <p className="text-[#6B756E]">
                                    From{' '}
                                    {formatShortDate(
                                      billing.pauseInfo.pauseEffectiveDate
                                    )}
                                  </p>
                                </div>
                              ) : billing.currentPeriod ? (
                                <div>
                                  <p className="font-semibold">
                                    {formatBillingPeriodRange(
                                      billing.currentPeriod.period.startDate,
                                      billing.currentPeriod.period.endDate
                                    )}
                                  </p>
                                  <p className="text-[#6B756E]">
                                    Cycle #{billing.currentPeriod.period.cycleNumber}{' '}
                                    · {billing.daysRemaining}d left
                                  </p>
                                </div>
                              ) : billing.scheduledPreviewCycle ? (
                                <div>
                                  <p className="font-semibold text-[#173F35]">
                                    Starts{' '}
                                    {formatShortDate(
                                      billing.scheduledPreviewCycle.startDate
                                    )}
                                  </p>
                                  <p className="text-[#6B756E]">
                                    Ends{' '}
                                    {formatShortDate(
                                      billing.scheduledPreviewCycle.endDate
                                    )}
                                  </p>
                                </div>
                              ) : (
                                '—'
                              )}
                            </td>
                            <td className="px-5 py-3.5 text-xs">
                              {billing.isPaused ? (
                                <span className="font-medium text-[#9A5B13]">
                                  Paused until resumed
                                </span>
                              ) : billing.nextRenewalDate ? (
                                <div>
                                  <p className="font-semibold text-[#202923]">
                                    {formatShortDate(billing.nextRenewalDate)}
                                  </p>
                                  {billing.isUpcomingRenewal && (
                                    <span className="text-[11px] font-semibold text-[#9A5B13]">
                                      In {billing.daysUntilRenewal}d
                                    </span>
                                  )}
                                  {billing.upcomingPeriod?.status === 'Paid' && (
                                    <span className="text-[11px] font-medium text-[#1D6B44]">
                                      Advance Paid
                                    </span>
                                  )}
                                </div>
                              ) : (
                                '—'
                              )}
                            </td>
                            <td className="px-5 py-3.5 text-xs tabular-nums">
                              <p className="font-semibold text-[#1D6B44]">
                                Paid:{' '}
                                {formatCurrencyINR(
                                  billing.currentPeriod?.paidAmount ??
                                    billing.upcomingPeriod?.paidAmount ??
                                    0
                                )}
                              </p>
                              <p
                                className={
                                  billing.totalUnpaidPastAndCurrent > 0
                                    ? billing.hasOverdue
                                      ? 'font-semibold text-[#A63A3A]'
                                      : 'font-semibold text-[#9A5B13]'
                                    : 'text-[#6B756E]'
                                }
                              >
                                Due:{' '}
                                {formatCurrencyINR(
                                  billing.totalUnpaidPastAndCurrent
                                )}
                              </p>
                              {latestPayment && (
                                <p className="text-[11px] text-[#777F79]">
                                  Last: {formatShortDate(latestPayment.paymentDate)}
                                </p>
                              )}
                            </td>
                            <td className="px-5 py-3.5">
                              <div className="flex flex-col items-start gap-1">
                                <StatusBadge
                                  variant={badgeVariant(billing.overallStatus)}
                                  dot
                                >
                                  {billing.overallStatus}
                                </StatusBadge>
                                <MessServiceStatusBadge
                                  status={billing.messServiceStatus}
                                  dot={false}
                                />
                              </div>
                            </td>
                            <td className="px-5 py-3.5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                {plan && student.messServiceStartDate ? (
                                  <Button
                                    variant={
                                      billing.totalUnpaidPastAndCurrent > 0
                                        ? 'secondary'
                                        : 'outline'
                                    }
                                    size="sm"
                                    onClick={() =>
                                      handleOpenRecordModal(student.id)
                                    }
                                  >
                                    {billing.totalUnpaidPastAndCurrent > 0
                                      ? 'Record Payment'
                                      : 'Advance Renewal'}
                                  </Button>
                                ) : null}
                                {onResumeMess &&
                                  billing.messServiceStatus === 'Paused' && (
                                    <Button
                                      variant="secondary"
                                      size="sm"
                                      leftIcon={<PlayCircle size={13} />}
                                      onClick={() =>
                                        setResumeModalStudentId(student.id)
                                      }
                                      className="text-[#1D6B44]"
                                    >
                                      Resume
                                    </Button>
                                  )}
                                {onPauseMess &&
                                  billing.messServiceStatus === 'Active' && (
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      leftIcon={<PauseCircle size={13} />}
                                      onClick={() =>
                                        setPauseModalStudentId(student.id)
                                      }
                                      className="text-[#9A5B13] hover:bg-[#FDF4E3]"
                                    >
                                      Pause
                                    </Button>
                                  )}
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  leftIcon={<SlidersHorizontal size={13} />}
                                  onClick={() => openAdjustModal(student)}
                                >
                                  Adjust
                                </Button>
                              </div>
                            </td>
                          </tr>
                        )
                      )}
                    </tbody>
                  </table>
                </div>
              </Card>
            </>
          )}
        </>
      )}

      {/* D. Payment History View */}
      {viewMode === 'history' && (
        <>
          {filteredHistory.length === 0 ? (
            <Card padding="lg">
              <EmptyState
                icon={<Receipt size={22} />}
                title="No Payment Transactions Found"
                description="No recorded payments match the selected date window, method, or search filters."
              />
            </Card>
          ) : (
            <>
              <div className="space-y-3 lg:hidden">
                {filteredHistory.map((item) => (
                  <Card key={item.id} padding="md" className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-[#202923]">
                          {item.studentName}
                        </p>
                        <p className="text-xs text-[#6B756E]">
                          {item.studentId} · Paid{' '}
                          {formatShortDate(item.paymentDate)}
                        </p>
                        <p className="text-xs font-medium text-[#173F35]">
                          Period: {item.billingPeriodLabel}
                        </p>
                      </div>
                      <StatusBadge variant={badgeVariant(item.status)} dot>
                        {item.status}
                      </StatusBadge>
                    </div>
                    <div className="flex items-center justify-between text-xs pt-1">
                      <span className="rounded-lg border border-[#E8EBE5] bg-[#FAFBF7] px-2.5 py-1 font-medium">
                        {item.method} · {item.receiptRef}
                      </span>
                      <span className="text-sm font-bold text-[#202923] tabular-nums">
                        {formatCurrencyINR(item.amount)}
                      </span>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      fullWidth
                      onClick={() => setDetailPayment(item)}
                    >
                      View Receipt Details
                    </Button>
                  </Card>
                ))}
              </div>

              <Card padding="none" className="hidden lg:block overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#E8EBE5] bg-[#FAFBF7] text-[11px] font-semibold uppercase tracking-wider text-[#6B756E]">
                        <th className="px-5 py-3.5">Student</th>
                        <th className="px-5 py-3.5">30-Day Billing Period</th>
                        <th className="px-5 py-3.5">Payment Date</th>
                        <th className="px-5 py-3.5">Method &amp; Ref</th>
                        <th className="px-5 py-3.5">Amount</th>
                        <th className="px-5 py-3.5">Status</th>
                        <th className="px-5 py-3.5 text-right">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E8EBE5] text-sm">
                      {filteredHistory.map((item) => (
                        <tr
                          key={item.id}
                          className="hover:bg-[#FAFBF7]/75 transition-colors"
                        >
                          <td className="px-5 py-3.5">
                            <p className="font-semibold text-[#202923]">
                              {item.studentName}
                            </p>
                            <p className="text-xs text-[#6B756E]">
                              {item.studentId} · {item.studentHostel}
                            </p>
                          </td>
                          <td className="px-5 py-3.5 text-xs text-[#202923] font-medium">
                            {item.billingPeriodLabel}
                          </td>
                          <td className="px-5 py-3.5 text-xs text-[#5E6761]">
                            {formatShortDate(item.paymentDate)}
                          </td>
                          <td className="px-5 py-3.5 text-xs">
                            <span className="rounded-lg border border-[#E8EBE5] bg-[#FAFBF7] px-2 py-0.5 font-medium">
                              {item.method}
                            </span>
                            <p className="mt-1 font-mono text-[11px] text-[#5E6761]">
                              {item.receiptRef}
                              {item.transactionRef ? ` · ${item.transactionRef}` : ''}
                            </p>
                          </td>
                          <td className="px-5 py-3.5 font-semibold text-[#202923] tabular-nums">
                            {formatCurrencyINR(item.amount)}
                          </td>
                          <td className="px-5 py-3.5">
                            <StatusBadge variant={badgeVariant(item.status)} dot>
                              {item.status}
                            </StatusBadge>
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setDetailPayment(item)}
                            >
                              View
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </>
          )}
        </>
      )}

      {/* E. Billing Schedule Adjustments Audit Log */}
      {viewMode === 'audit' && (
        <Card padding="lg">
          <div className="flex items-center justify-between border-b border-[#E8EBE5] pb-3.5">
            <div className="flex items-center gap-2">
              <History size={18} className="text-[#173F35]" aria-hidden="true" />
              <div>
                <h3 className="text-base font-semibold text-[#202923]">
                  Explicit Schedule Adjustment Audit Log
                </h3>
                <p className="text-xs text-[#6B756E]">
                  All manual start-date and billing-schedule overrides by administrators
                </p>
              </div>
            </div>
            <StatusBadge variant="sage">
              {billingAdjustments.length} Entries
            </StatusBadge>
          </div>

          {billingAdjustments.length === 0 ? (
            <p className="py-6 text-center text-sm text-[#6B756E]">
              No manual schedule adjustments recorded yet. Late payments preserve the existing rolling schedule automatically.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {billingAdjustments.map((adj) => (
                <div
                  key={adj.id}
                  className="rounded-xl border border-[#E8EBE5] bg-[#FAFBF8] p-4 space-y-1.5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-[#202923]">
                      {adj.studentName} ({adj.studentId})
                    </span>
                    <span className="text-[#6B756E]">{adj.timestamp}</span>
                  </div>
                  <p className="text-[#414B44]">
                    <span className="font-semibold">Previous:</span>{' '}
                    {adj.previousSchedule} →{' '}
                    <span className="font-semibold text-[#173F35]">New:</span>{' '}
                    {adj.newSchedule}
                  </p>
                  <p className="text-[#5E6761]">
                    <span className="font-semibold">Reason:</span> {adj.reason} · By{' '}
                    {adj.adminName} ({adj.adminId})
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      <div className="flex items-start gap-2 text-xs text-[#6B756E]">
        <Info size={14} className="mt-0.5 shrink-0 text-[#173F35]" aria-hidden="true" />
        <span>
          Late payments do not silently restart billing dates; upcoming periods
          strictly start the day after the prior 30-day cycle ends unless adjusted
          explicitly via Admin Schedule Audit.
        </span>
      </div>

      {/* Record Manual Payment Modal */}
      <Modal
        open={recordOpen}
        onClose={() => setRecordOpen(false)}
        title="Record Manual Payment"
        subtitle="Allocate a verified offline Cash or UPI payment to an individual 30-day billing period"
        maxWidthClass="sm:max-w-lg"
      >
        <form onSubmit={handleSubmitPayment} noValidate className="space-y-4">
          <SelectField
            id="pay-student"
            label="Select Student"
            required
            value={payStudentId}
            onChange={(e) => {
              const nextId = e.target.value;
              setPayStudentId(nextId);
              const nextSt = students.find((s) => s.id === nextId);
              const nextPlan = nextSt ? resolveStudentPlan(nextSt) : null;
              const opts = nextSt
                ? getPayablePeriodOptions({
                    student: nextSt,
                    plan: nextPlan,
                    billingPeriods,
                    payments,
                    referenceDateIso: todayIso,
                  })
                : [];
              setPayPeriodId(opts[0]?.period.id ?? '');
              setPayAmount(opts[0] ? String(opts[0].remainingAmount) : '');
              setPayError('');
            }}
          >
            {students
              .filter((s) => s.accountStatus === 'Active')
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.id} · {s.hostel})
                </option>
              ))}
          </SelectField>

          {selectedPayStudentPlan && selectedPayStudent?.messServiceStartDate ? (
            <div className="rounded-xl border border-[#DCE5D8] bg-[#EEF3EB]/70 px-3.5 py-2.5 text-xs space-y-1">
              <div className="flex items-center justify-between font-semibold text-[#173F35]">
                <span>{selectedPayStudentPlan.name}</span>
                <span>
                  {formatCurrencyINR(selectedPayStudentPlan.monthlyPrice)} / 30 days
                </span>
              </div>
              <p className="text-[#414B44]">
                Service start:{' '}
                {formatShortDate(selectedPayStudent.messServiceStartDate)} ·{' '}
                {formatIncludedMeals(selectedPayStudentPlan.includedMeals)}
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-[#F0D7A7] bg-[#FDF4E3] px-3.5 py-2.5 text-xs text-[#9A5B13]">
              Assign both a meal plan and service start date to this student
              before recording payments.
            </div>
          )}

          {payablePeriodOptions.length > 0 && (
            <SelectField
              id="pay-period"
              label="Target 30-Day Billing Period"
              required
              value={selectedPeriodOption?.period.id ?? ''}
              onChange={(e) => {
                const nextPid = e.target.value;
                setPayPeriodId(nextPid);
                const opt = payablePeriodOptions.find(
                  (o) => o.period.id === nextPid
                );
                if (opt) {
                  setPayAmount(String(opt.remainingAmount));
                }
                setPayError('');
              }}
              hint="Early payments apply cleanly to the upcoming cycle without shortening the current one."
            >
              {payablePeriodOptions.map((opt) => (
                <option key={opt.period.id} value={opt.period.id}>
                  {opt.label}
                </option>
              ))}
            </SelectField>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <InputField
              id="pay-amount"
              label="Payment Amount (₹)"
              type="number"
              required
              min={1}
              value={payAmount}
              onChange={(e) => {
                setPayAmount(e.target.value);
                if (payError) setPayError('');
              }}
            />
            <InputField
              id="pay-date"
              label="Payment Date"
              type="date"
              required
              value={payDate}
              onChange={(e) => setPayDate(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <SelectField
              id="pay-method"
              label="Payment Method"
              required
              value={payMethod}
              onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
            >
              <option value="UPI">UPI</option>
              <option value="Cash">Cash</option>
            </SelectField>
            <InputField
              id="pay-txn-ref"
              label="Transaction Ref (Optional)"
              placeholder="e.g., UPI UTR / Voucher #"
              value={payTxnRef}
              onChange={(e) => {
                setPayTxnRef(e.target.value);
                if (payError) setPayError('');
              }}
            />
          </div>

          <TextareaField
            id="pay-notes"
            label="Notes (Optional)"
            rows={2}
            placeholder="e.g., Late renewal fee collected at counter..."
            value={payNotes}
            onChange={(e) => setPayNotes(e.target.value)}
          />

          {payError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-[#EFC8C8] bg-[#FCEEEE] p-3 text-xs font-medium text-[#A63A3A]"
            >
              <AlertTriangle size={15} className="mt-0.5 shrink-0" />
              <span>{payError}</span>
            </div>
          )}

          <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setRecordOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save Payment Record
            </Button>
          </div>
        </form>
      </Modal>

      {/* Adjust Billing Schedule Modal (Admin Explicit Override with Audit) */}
      <Modal
        open={Boolean(adjustTargetStudent)}
        onClose={() => setAdjustTargetStudent(null)}
        title="Adjust Student Billing Schedule"
        subtitle={
          adjustTargetStudent
            ? `${adjustTargetStudent.name} (${adjustTargetStudent.id})`
            : undefined
        }
        maxWidthClass="sm:max-w-md"
      >
        {adjustTargetStudent && (
          <form
            onSubmit={handleSubmitAdjustment}
            noValidate
            className="space-y-4"
          >
            <div className="rounded-xl border border-[#DCE5D8] bg-[#EEF3EB]/65 p-3 text-xs text-[#414B44] space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-[#173F35]">
                <CalendarClock size={14} />
                <span>Explicit Audit-Tracked Adjustment</span>
              </div>
              <p>
                Changing the service or cycle start date resets the student’s
                current anchor schedule and logs an audit record. Historical paid
                receipts remain intact.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <InputField
                id="adj-service-start"
                label="Service Start Date"
                type="date"
                required
                value={adjServiceStart}
                onChange={(e) => {
                  setAdjServiceStart(e.target.value);
                  setAdjBillingStart(e.target.value);
                  setAdjError('');
                }}
              />
              <InputField
                id="adj-billing-start"
                label="Billing Cycle Start"
                type="date"
                required
                value={adjBillingStart}
                onChange={(e) => {
                  setAdjBillingStart(e.target.value);
                  setAdjError('');
                }}
              />
            </div>

            {isValidIsoDate(adjBillingStart) && (
              <div className="flex items-center gap-2 rounded-xl border border-[#E8EBE5] bg-[#FAFBF7] px-3 py-2 text-xs text-[#202923]">
                <CalendarRange size={14} className="text-[#173F35]" />
                <span>
                  Adjusted 30-day cycle:{' '}
                  <span className="font-semibold">
                    {formatBillingPeriodRange(
                      adjBillingStart,
                      calculateCycleEndDate(adjBillingStart)
                    )}
                  </span>{' '}
                  · Renews{' '}
                  {formatShortDate(
                    calculateNextCycleStartDate(
                      calculateCycleEndDate(adjBillingStart)
                    )
                  )}
                </span>
              </div>
            )}

            <TextareaField
              id="adj-reason"
              label="Reason for Schedule Adjustment"
              required
              rows={2}
              placeholder="e.g., Medical break pause or administrative onboarding correction..."
              value={adjReason}
              onChange={(e) => {
                setAdjReason(e.target.value);
                if (adjError) setAdjError('');
              }}
              error={adjError}
            />

            <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => setAdjustTargetStudent(null)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Save Schedule Adjustment
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Payment Detail Modal */}
      <Modal
        open={Boolean(detailPayment)}
        onClose={() => setDetailPayment(null)}
        title="Payment Record Detail"
        subtitle={
          detailPayment ? `Receipt ${detailPayment.receiptRef}` : undefined
        }
        maxWidthClass="sm:max-w-md"
      >
        {detailPayment && (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-2xl border border-[#E8EBE5] bg-[#FAFBF7] p-4">
              <div>
                <p className="text-sm font-bold text-[#202923]">
                  {detailPayment.studentName}
                </p>
                <p className="text-xs text-[#6B756E]">
                  {detailPayment.studentId} · {detailPayment.studentHostel}
                </p>
              </div>
              <StatusBadge variant={badgeVariant(detailPayment.status)} dot>
                {detailPayment.status}
              </StatusBadge>
            </div>

            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between border-b border-[#E8EBE5] pb-2">
                <dt className="text-[#6B756E]">Amount Recorded</dt>
                <dd className="font-bold text-[#173F35]">
                  {formatCurrencyINR(detailPayment.amount)}
                </dd>
              </div>
              <div className="flex justify-between border-b border-[#E8EBE5] pb-2">
                <dt className="text-[#6B756E]">30-Day Billing Period</dt>
                <dd className="font-medium text-[#202923]">
                  {detailPayment.billingPeriodLabel}
                </dd>
              </div>
              {detailPayment.planNameSnapshot && (
                <div className="flex justify-between border-b border-[#E8EBE5] pb-2">
                  <dt className="text-[#6B756E]">Plan Snapshot</dt>
                  <dd className="font-medium text-[#202923]">
                    {detailPayment.planNameSnapshot}
                    {detailPayment.monthlyFeeSnapshot
                      ? ` (${formatCurrencyINR(detailPayment.monthlyFeeSnapshot)})`
                      : ''}
                  </dd>
                </div>
              )}
              <div className="flex justify-between border-b border-[#E8EBE5] pb-2">
                <dt className="text-[#6B756E]">Payment Method</dt>
                <dd className="font-medium text-[#202923]">
                  {detailPayment.method} (Manual Entry)
                </dd>
              </div>
              {detailPayment.transactionRef && (
                <div className="flex justify-between border-b border-[#E8EBE5] pb-2">
                  <dt className="text-[#6B756E]">Transaction Reference</dt>
                  <dd className="font-mono text-xs font-medium text-[#202923]">
                    {detailPayment.transactionRef}
                  </dd>
                </div>
              )}
              <div className="flex justify-between border-b border-[#E8EBE5] pb-2">
                <dt className="text-[#6B756E]">Payment Date</dt>
                <dd className="font-medium text-[#202923]">
                  {formatShortDate(detailPayment.paymentDate)}
                </dd>
              </div>
              {detailPayment.notes && (
                <div className="rounded-xl border border-[#E8EBE5] bg-[#FAFBF7] p-3 text-xs text-[#414B44]">
                  <span className="font-semibold text-[#202923]">Notes: </span>
                  {detailPayment.notes}
                </div>
              )}
            </dl>

            <Button
              variant="outline"
              fullWidth
              onClick={() => setDetailPayment(null)}
            >
              Close
            </Button>
          </div>
        )}
      </Modal>

      {onPauseMess &&
        (() => {
          const targetRow = pauseModalStudentId
            ? allStudentRows.find((r) => r.student.id === pauseModalStudentId)
            : null;
          return (
            <PauseMessModal
              open={Boolean(targetRow)}
              onClose={() => setPauseModalStudentId(null)}
              student={targetRow?.student ?? null}
              plan={targetRow?.plan ?? null}
              billingSnapshot={targetRow?.billing ?? null}
              onConfirmPause={onPauseMess}
            />
          );
        })()}

      {onResumeMess &&
        (() => {
          const targetRow = resumeModalStudentId
            ? allStudentRows.find((r) => r.student.id === resumeModalStudentId)
            : null;
          return (
            <ResumeMessModal
              open={Boolean(targetRow)}
              onClose={() => setResumeModalStudentId(null)}
              student={targetRow?.student ?? null}
              plan={targetRow?.plan ?? null}
              billingSnapshot={targetRow?.billing ?? null}
              onConfirmResume={onResumeMess}
            />
          );
        })()}
    </div>
  );
}
