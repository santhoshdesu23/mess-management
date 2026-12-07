import type {
  AdminPaymentEntry,
  BillingPeriod,
  BillingPeriodSource,
  ManagedStudent,
  MealPlanMealKey,
  MealSlotType,
  MessPauseAuditEntry,
  MessPlan,
  MessServiceStatus,
  PaymentMethod,
  PaymentStatus,
} from '../types';
import { addDays, formatShortDate, getActualTodayIso } from './dateUtils';

export const BILLING_CYCLE_LENGTH_DAYS = 30; // Inclusive days: startDate + 29 days = endDate
export const PAYMENT_GRACE_DAYS = 3; // Days after cycle start before unpaid balance becomes Overdue
export const UPCOMING_RENEWAL_WINDOW_DAYS = 5; // Flag renewal coming up within 5 days
const MS_PER_DAY = 86_400_000;

export const DEFAULT_STUDENT_PAUSE_FIELDS: Pick<
  ManagedStudent,
  | 'isMessPaused'
  | 'pauseEffectiveDate'
  | 'frozenRemainingDays'
  | 'pausePreviousCycleEndDate'
  | 'pauseExpectedResumeDate'
  | 'pauseReason'
  | 'pauseAdminNotes'
  | 'pausedByAdminId'
  | 'pausedAtTimestamp'
> = {
  isMessPaused: false,
  pauseEffectiveDate: null,
  frozenRemainingDays: null,
  pausePreviousCycleEndDate: null,
  pauseExpectedResumeDate: null,
  pauseReason: null,
  pauseAdminNotes: null,
  pausedByAdminId: null,
  pausedAtTimestamp: null,
};

export function isValidIsoDate(iso?: string | null): iso is string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function diffCalendarDays(fromIso: string, toIso: string): number {
  const [fy, fm, fd] = fromIso.split('-').map(Number);
  const [ty, tm, td] = toIso.split('-').map(Number);
  const fromUtc = Date.UTC(fy, fm - 1, fd);
  const toUtc = Date.UTC(ty, tm - 1, td);
  return Math.round((toUtc - fromUtc) / MS_PER_DAY);
}

/**
 * Every 30-day billing period covers 30 consecutive inclusive days:
 * startDate -> startDate + 29 calendar days.
 */
export function calculateCycleEndDate(startDateIso: string): string {
  return addDays(startDateIso, BILLING_CYCLE_LENGTH_DAYS - 1);
}

/**
 * The next 30-day billing period starts on the exact day after the previous period ends.
 */
export function calculateNextCycleStartDate(prevEndDateIso: string): string {
  return addDays(prevEndDateIso, 1);
}

export function calculateCycleDueDate(cycleStartDateIso: string): string {
  return addDays(cycleStartDateIso, PAYMENT_GRACE_DAYS);
}

export function formatBillingPeriodRange(
  startDateIso: string,
  endDateIso: string
): string {
  return `${formatShortDate(startDateIso)} – ${formatShortDate(endDateIso)}`;
}

export function buildBillingPeriodId(studentId: string, startDateIso: string): string {
  return `BP-${studentId}-${startDateIso}`;
}

export function createBillingPeriodRecord(params: {
  studentId: string;
  cycleNumber: number;
  planId: string;
  planName: string;
  monthlyFee: number;
  startDate: string;
  createdAt?: string;
  source?: BillingPeriodSource;
  adjustmentNote?: string;
}): BillingPeriod {
  const endDate = calculateCycleEndDate(params.startDate);
  const dueDate = calculateCycleDueDate(params.startDate);
  return {
    id: buildBillingPeriodId(params.studentId, params.startDate),
    studentId: params.studentId,
    cycleNumber: params.cycleNumber,
    planId: params.planId,
    planName: params.planName,
    monthlyFee: params.monthlyFee,
    startDate: params.startDate,
    endDate,
    dueDate,
    createdAt: params.createdAt ?? getActualTodayIso(),
    source: params.source ?? (params.cycleNumber === 1 ? 'initial' : 'renewal'),
    adjustmentNote: params.adjustmentNote,
  };
}

/**
 * Deterministically materializes any elapsed or active rolling 30-day billing cycles
 * from the student's first billing start date up through referenceDateIso, without ever
 * duplicating existing cycles or creating active cycles before serviceStartDate.
 */
export function syncStudentBillingTimeline(params: {
  student: Pick<
    ManagedStudent,
    | 'id'
    | 'accountStatus'
    | 'assignedPlanId'
    | 'messServiceStartDate'
    | 'firstBillingCycleStartDate'
  > & { isMessPaused?: boolean };
  plan: MessPlan | null;
  existingPeriods: BillingPeriod[];
  referenceDateIso?: string;
}): BillingPeriod[] {
  const refIso = params.referenceDateIso ?? getActualTodayIso();
  const anchorStart =
    params.student.firstBillingCycleStartDate ??
    params.student.messServiceStartDate;

  const studentPeriods = params.existingPeriods
    .filter((p) => p.studentId === params.student.id)
    .sort((a, b) => a.startDate.localeCompare(b.startDate));

  if (
    !params.plan ||
    params.student.accountStatus !== 'Active' ||
    !anchorStart ||
    !isValidIsoDate(anchorStart)
  ) {
    return studentPeriods;
  }

  // Deduplicate by startDate defensively
  const byStart = new Map<string, BillingPeriod>();
  studentPeriods.forEach((p) => {
    if (!byStart.has(p.startDate)) {
      byStart.set(p.startDate, p);
    }
  });

  // Do not generate an active billing cycle prior to serviceStartDate unless already explicitly created
  const serviceStart = params.student.messServiceStartDate ?? anchorStart;
  if (refIso < serviceStart) {
    // Still materialize Cycle 1 in advance only if nothing exists? Wait: prompt rule:
    // "The student must not receive an active billing period before their service start date."
    // So before serviceStartDate, return only existing periods (if any) without spawning active cycles!
    return Array.from(byStart.values()).sort((a, b) =>
      a.startDate.localeCompare(b.startDate)
    );
  }

  if (byStart.size === 0) {
    const cycle1 = createBillingPeriodRecord({
      studentId: params.student.id,
      cycleNumber: 1,
      planId: params.plan.id,
      planName: params.plan.name,
      monthlyFee: params.plan.monthlyPrice,
      startDate: anchorStart,
      source: 'initial',
    });
    byStart.set(cycle1.startDate, cycle1);
  }

  // While mess is paused, freeze billing progression and never auto-roll into future cycles
  if (params.student.isMessPaused) {
    return Array.from(byStart.values()).sort((a, b) =>
      a.startDate.localeCompare(b.startDate)
    );
  }

  // Roll forward cycle by cycle (+30 days each) until covering refIso
  let sorted = Array.from(byStart.values()).sort((a, b) =>
    a.startDate.localeCompare(b.startDate)
  );
  let last = sorted[sorted.length - 1];
  let safetyCounter = 0;

  while (last && last.endDate < refIso && safetyCounter < 24) {
    const nextStart = calculateNextCycleStartDate(last.endDate);
    if (byStart.has(nextStart)) {
      last = byStart.get(nextStart)!;
    } else {
      const nextPeriod = createBillingPeriodRecord({
        studentId: params.student.id,
        cycleNumber: last.cycleNumber + 1,
        planId: params.plan.id,
        planName: params.plan.name,
        monthlyFee: params.plan.monthlyPrice,
        startDate: nextStart,
        source: 'renewal',
      });
      byStart.set(nextStart, nextPeriod);
      last = nextPeriod;
    }
    safetyCounter += 1;
  }

  sorted = Array.from(byStart.values()).sort((a, b) =>
    a.startDate.localeCompare(b.startDate)
  );
  return sorted;
}

export interface BillingPeriodSummary {
  period: BillingPeriod;
  paidAmount: number;
  remainingAmount: number;
  status: PaymentStatus;
  payments: AdminPaymentEntry[];
  isUpcoming: boolean;
  isCurrent: boolean;
  isPast: boolean;
}

export type ServiceActivationState = 'no-plan' | 'not-started' | 'active';

export interface StudentPauseInfoSnapshot {
  pauseEffectiveDate: string;
  frozenRemainingDays: number;
  previousCycleEndDate: string | null;
  expectedResumeDate: string | null;
  reason: string | null;
  adminNotes: string | null;
  pausedByAdminId: string | null;
  pausedAtTimestamp: string | null;
}

export interface ResolvedStudentBilling {
  activationState: ServiceActivationState;
  messServiceStatus: MessServiceStatus;
  isPaused: boolean;
  pauseInfo: StudentPauseInfoSnapshot | null;
  serviceStartDate: string | null;
  firstBillingStartDate: string | null;
  currentPeriod: BillingPeriodSummary | null;
  upcomingPeriod: BillingPeriodSummary | null;
  scheduledPreviewCycle: {
    startDate: string;
    endDate: string;
    nextRenewalDate: string;
  } | null;
  nextRenewalDate: string | null;
  daysUntilServiceStart: number;
  daysRemaining: number;
  elapsedDays: number;
  totalCycleDays: number;
  overallStatus: PaymentStatus | 'Scheduled' | 'No Plan';
  isUpcomingRenewal: boolean;
  daysUntilRenewal: number | null;
  totalUnpaidPastAndCurrent: number;
  hasOverdue: boolean;
  periodSummaries: BillingPeriodSummary[];
  paymentHistory: AdminPaymentEntry[];
}

export function getRemainingBillingDays(
  period: Pick<BillingPeriod, 'startDate' | 'endDate'>,
  effectiveDateIso: string
): number {
  if (!isValidIsoDate(effectiveDateIso)) return 0;
  const anchorFrom =
    effectiveDateIso < period.startDate ? period.startDate : effectiveDateIso;
  return Math.max(0, diffCalendarDays(anchorFrom, period.endDate) + 1);
}

export function calculatePausedBillingExtension(params: {
  pauseEffectiveDate: string;
  resumeEffectiveDate: string;
  frozenRemainingDays: number;
}): {
  newEndDate: string;
  nextRenewalDate: string;
  pausedDurationDays: number;
} {
  const remaining = Math.max(1, params.frozenRemainingDays);
  const newEndDate = addDays(params.resumeEffectiveDate, remaining - 1);
  const nextRenewalDate = calculateNextCycleStartDate(newEndDate);
  const pausedDurationDays = Math.max(
    0,
    diffCalendarDays(params.pauseEffectiveDate, params.resumeEffectiveDate)
  );
  return { newEndDate, nextRenewalDate, pausedDurationDays };
}

export function evaluatePeriodSummary(
  period: BillingPeriod,
  allPayments: AdminPaymentEntry[],
  referenceDateIso: string
): BillingPeriodSummary {
  const periodPayments = allPayments
    .filter((p) => p.billingPeriodId === period.id)
    .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate));

  const paidAmount = periodPayments.reduce((sum, p) => sum + p.amount, 0);
  const remainingAmount = Math.max(0, period.monthlyFee - paidAmount);

  const isUpcoming = referenceDateIso < period.startDate;
  const isCurrent =
    referenceDateIso >= period.startDate && referenceDateIso <= period.endDate;
  const isPast = referenceDateIso > period.endDate;

  let status: PaymentStatus;
  if (paidAmount >= period.monthlyFee) {
    status = 'Paid';
  } else if (referenceDateIso > period.dueDate) {
    status = 'Overdue';
  } else if (paidAmount > 0) {
    status = 'Partial';
  } else {
    status = 'Pending';
  }

  return {
    period,
    paidAmount,
    remainingAmount,
    status,
    payments: periodPayments,
    isUpcoming,
    isCurrent,
    isPast,
  };
}

export function resolveStudentBillingSnapshot(params: {
  student: Pick<
    ManagedStudent,
    | 'id'
    | 'accountStatus'
    | 'assignedPlanId'
    | 'messServiceStartDate'
    | 'firstBillingCycleStartDate'
  > &
    Partial<
      Pick<
        ManagedStudent,
        | 'isMessPaused'
        | 'pauseEffectiveDate'
        | 'frozenRemainingDays'
        | 'pausePreviousCycleEndDate'
        | 'pauseExpectedResumeDate'
        | 'pauseReason'
        | 'pauseAdminNotes'
        | 'pausedByAdminId'
        | 'pausedAtTimestamp'
      >
    >;
  plan: MessPlan | null;
  billingPeriods: BillingPeriod[];
  payments: AdminPaymentEntry[];
  referenceDateIso?: string;
}): ResolvedStudentBilling {
  const refIso = params.referenceDateIso ?? getActualTodayIso();
  const { student, plan } = params;

  const studentPayments = params.payments
    .filter((p) => p.studentId === student.id)
    .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate));

  if (!plan || !student.messServiceStartDate) {
    return {
      activationState: 'no-plan',
      messServiceStatus: 'Not Started',
      isPaused: false,
      pauseInfo: null,
      serviceStartDate: null,
      firstBillingStartDate: null,
      currentPeriod: null,
      upcomingPeriod: null,
      scheduledPreviewCycle: null,
      nextRenewalDate: null,
      daysUntilServiceStart: 0,
      daysRemaining: 0,
      elapsedDays: 0,
      totalCycleDays: BILLING_CYCLE_LENGTH_DAYS,
      overallStatus: 'No Plan',
      isUpcomingRenewal: false,
      daysUntilRenewal: null,
      totalUnpaidPastAndCurrent: 0,
      hasOverdue: false,
      periodSummaries: [],
      paymentHistory: studentPayments,
    };
  }

  const serviceStartDate = student.messServiceStartDate;
  const firstBillingStartDate =
    student.firstBillingCycleStartDate ?? serviceStartDate;

  const materialized = syncStudentBillingTimeline({
    student,
    plan,
    existingPeriods: params.billingPeriods,
    referenceDateIso: refIso,
  });

  const periodSummariesDesc = [...materialized]
    .sort((a, b) => b.startDate.localeCompare(a.startDate))
    .map((p) => evaluatePeriodSummary(p, studentPayments, refIso));

  if (refIso < serviceStartDate && !student.isMessPaused) {
    const previewEnd = calculateCycleEndDate(firstBillingStartDate);
    const previewRenewal = calculateNextCycleStartDate(previewEnd);
    const prePaidFirstCycle =
      periodSummariesDesc.find(
        (s) => s.period.startDate === firstBillingStartDate
      ) ?? null;

    return {
      activationState: 'not-started',
      messServiceStatus: 'Not Started',
      isPaused: false,
      pauseInfo: null,
      serviceStartDate,
      firstBillingStartDate,
      currentPeriod: null,
      upcomingPeriod: prePaidFirstCycle,
      scheduledPreviewCycle: {
        startDate: firstBillingStartDate,
        endDate: previewEnd,
        nextRenewalDate: previewRenewal,
      },
      nextRenewalDate: previewRenewal,
      daysUntilServiceStart: Math.max(0, diffCalendarDays(refIso, serviceStartDate)),
      daysRemaining: 0,
      elapsedDays: 0,
      totalCycleDays: BILLING_CYCLE_LENGTH_DAYS,
      overallStatus:
        prePaidFirstCycle?.status === 'Paid' ? 'Paid' : 'Scheduled',
      isUpcomingRenewal: false,
      daysUntilRenewal: null,
      totalUnpaidPastAndCurrent: prePaidFirstCycle
        ? prePaidFirstCycle.remainingAmount
        : plan.monthlyPrice,
      hasOverdue: false,
      periodSummaries: periodSummariesDesc,
      paymentHistory: studentPayments,
    };
  }

  if (student.isMessPaused && student.pauseEffectiveDate) {
    const pauseEff = student.pauseEffectiveDate;
    const pausedPeriod =
      periodSummariesDesc.find(
        (s) => pauseEff >= s.period.startDate && pauseEff <= s.period.endDate
      ) ??
      periodSummariesDesc.find((s) => s.period.startDate <= pauseEff) ??
      periodSummariesDesc[0] ??
      null;

    const frozenDays =
      student.frozenRemainingDays ??
      (pausedPeriod ? getRemainingBillingDays(pausedPeriod.period, pauseEff) : 0);

    const upcomingAfterPaused = pausedPeriod
      ? periodSummariesDesc.find(
          (s) => s.period.cycleNumber > pausedPeriod.period.cycleNumber
        ) ?? null
      : null;

    const elapsedDays = Math.max(0, BILLING_CYCLE_LENGTH_DAYS - frozenDays);

    // Prevent false Overdue alerts while subscription is paused
    const pausedPaymentStatus: PaymentStatus = pausedPeriod
      ? pausedPeriod.paidAmount >= pausedPeriod.period.monthlyFee
        ? 'Paid'
        : pausedPeriod.paidAmount > 0
          ? 'Partial'
          : 'Pending'
      : 'Pending';

    const unpaidUpToPaused = periodSummariesDesc
      .filter(
        (s) =>
          (!pausedPeriod || s.period.cycleNumber <= pausedPeriod.period.cycleNumber) &&
          s.remainingAmount > 0
      )
      .reduce((sum, s) => sum + s.remainingAmount, 0);

    return {
      activationState: 'active',
      messServiceStatus: 'Paused',
      isPaused: true,
      pauseInfo: {
        pauseEffectiveDate: pauseEff,
        frozenRemainingDays: frozenDays,
        previousCycleEndDate:
          student.pausePreviousCycleEndDate ?? pausedPeriod?.period.endDate ?? null,
        expectedResumeDate: student.pauseExpectedResumeDate ?? null,
        reason: student.pauseReason ?? null,
        adminNotes: student.pauseAdminNotes ?? null,
        pausedByAdminId: student.pausedByAdminId ?? null,
        pausedAtTimestamp: student.pausedAtTimestamp ?? null,
      },
      serviceStartDate,
      firstBillingStartDate,
      currentPeriod: pausedPeriod,
      upcomingPeriod: upcomingAfterPaused,
      scheduledPreviewCycle: null,
      nextRenewalDate: null,
      daysUntilServiceStart: 0,
      daysRemaining: frozenDays,
      elapsedDays,
      totalCycleDays: BILLING_CYCLE_LENGTH_DAYS,
      overallStatus: pausedPaymentStatus,
      isUpcomingRenewal: false,
      daysUntilRenewal: null,
      totalUnpaidPastAndCurrent: unpaidUpToPaused,
      hasOverdue: false,
      periodSummaries: periodSummariesDesc,
      paymentHistory: studentPayments,
    };
  }

  const currentPeriod =
    periodSummariesDesc.find((s) => s.isCurrent) ?? periodSummariesDesc[0] ?? null;

  const nextStart = currentPeriod
    ? calculateNextCycleStartDate(currentPeriod.period.endDate)
    : firstBillingStartDate;

  const upcomingPeriod =
    periodSummariesDesc.find((s) => s.period.startDate === nextStart) ?? null;

  const daysRemaining = currentPeriod
    ? Math.max(0, diffCalendarDays(refIso, currentPeriod.period.endDate) + 1)
    : 0;
  const elapsedDays = currentPeriod
    ? Math.min(
        BILLING_CYCLE_LENGTH_DAYS,
        Math.max(0, BILLING_CYCLE_LENGTH_DAYS - daysRemaining)
      )
    : 0;

  const overduePeriod = [...periodSummariesDesc]
    .reverse()
    .find((s) => !s.isUpcoming && s.status === 'Overdue');
  const hasOverdue = Boolean(overduePeriod);

  const unpaidActiveOrPast = periodSummariesDesc.filter(
    (s) => !s.isUpcoming && s.remainingAmount > 0
  );
  const totalUnpaidPastAndCurrent = unpaidActiveOrPast.reduce(
    (sum, s) => sum + s.remainingAmount,
    0
  );

  let overallStatus: PaymentStatus = 'Paid';
  if (hasOverdue) {
    overallStatus = 'Overdue';
  } else if (currentPeriod) {
    overallStatus = currentPeriod.status;
  }

  const daysUntilRenewal = currentPeriod
    ? Math.max(0, diffCalendarDays(refIso, nextStart))
    : null;

  const isUpcomingRenewal =
    daysUntilRenewal !== null &&
    daysUntilRenewal <= UPCOMING_RENEWAL_WINDOW_DAYS &&
    (!upcomingPeriod || upcomingPeriod.remainingAmount > 0);

  const isExpired =
    student.accountStatus !== 'Active' ||
    !plan.isActive ||
    !currentPeriod ||
    refIso > currentPeriod.period.endDate ||
    (currentPeriod.period.cycleNumber > 1 &&
      currentPeriod.paidAmount === 0 &&
      refIso > currentPeriod.period.dueDate);

  return {
    activationState: 'active',
    messServiceStatus: isExpired ? 'Expired' : 'Active',
    isPaused: false,
    pauseInfo: null,
    serviceStartDate,
    firstBillingStartDate,
    currentPeriod,
    upcomingPeriod,
    scheduledPreviewCycle: null,
    nextRenewalDate: nextStart,
    daysUntilServiceStart: 0,
    daysRemaining,
    elapsedDays,
    totalCycleDays: BILLING_CYCLE_LENGTH_DAYS,
    overallStatus,
    isUpcomingRenewal,
    daysUntilRenewal,
    totalUnpaidPastAndCurrent,
    hasOverdue,
    periodSummaries: periodSummariesDesc,
    paymentHistory: studentPayments,
  };
}

/**
 * Computes candidate target billing periods for recording a payment in Admin Portal:
 * 1) Any existing unpaid periods (past overdue -> current unpaid)
 * 2) Upcoming renewal period (allows early advance payment without shortening current period)
 * Never returns duplicate periods for the same startDate.
 */
export function getPayablePeriodOptions(params: {
  student: ManagedStudent;
  plan: MessPlan | null;
  billingPeriods: BillingPeriod[];
  payments: AdminPaymentEntry[];
  referenceDateIso?: string;
}): Array<{
  period: BillingPeriod;
  label: string;
  paidAmount: number;
  remainingAmount: number;
  isVirtualAdvancePeriod: boolean;
}> {
  const refIso = params.referenceDateIso ?? getActualTodayIso();
  if (!params.plan || !params.student.messServiceStartDate) return [];

  const snapshot = resolveStudentBillingSnapshot({
    student: params.student,
    plan: params.plan,
    billingPeriods: params.billingPeriods,
    payments: params.payments,
    referenceDateIso: refIso,
  });

  const options: Array<{
    period: BillingPeriod;
    label: string;
    paidAmount: number;
    remainingAmount: number;
    isVirtualAdvancePeriod: boolean;
  }> = [];

  // Existing unpaid periods oldest -> newest
  const unpaidExisting = [...snapshot.periodSummaries]
    .reverse()
    .filter((s) => s.remainingAmount > 0);

  unpaidExisting.forEach((s) => {
    const tag =
      s.status === 'Overdue'
        ? 'Overdue'
        : s.isUpcoming
          ? 'Upcoming Cycle'
          : 'Current Cycle';
    options.push({
      period: s.period,
      label: `Cycle #${s.period.cycleNumber}: ${formatBillingPeriodRange(
        s.period.startDate,
        s.period.endDate
      )} (${tag} · ₹${s.remainingAmount} due)`,
      paidAmount: s.paidAmount,
      remainingAmount: s.remainingAmount,
      isVirtualAdvancePeriod: false,
    });
  });

  // Determine the next cycle after the latest period so early renewals are always possible
  const sortedPeriods = [...snapshot.periodSummaries].sort((a, b) =>
    a.period.startDate.localeCompare(b.period.startDate)
  );
  const anchorFirstStart =
    params.student.firstBillingCycleStartDate ??
    params.student.messServiceStartDate;

  if (sortedPeriods.length === 0) {
    // Student not started yet -> preview Cycle #1 for advance payment
    const cycle1 = createBillingPeriodRecord({
      studentId: params.student.id,
      cycleNumber: 1,
      planId: params.plan.id,
      planName: params.plan.name,
      monthlyFee: params.plan.monthlyPrice,
      startDate: anchorFirstStart,
      source: 'initial',
    });
    options.push({
      period: cycle1,
      label: `Cycle #1: ${formatBillingPeriodRange(
        cycle1.startDate,
        cycle1.endDate
      )} (Starts ${formatShortDate(cycle1.startDate)} · Advance)`,
      paidAmount: 0,
      remainingAmount: cycle1.monthlyFee,
      isVirtualAdvancePeriod: true,
    });
  } else {
    const latest = sortedPeriods[sortedPeriods.length - 1];
    // Offer the upcoming renewal period only if the latest existing period is already Settled (Paid)
    // or always allow pre-paying exact next cycle after latest
    const nextStart = calculateNextCycleStartDate(latest.period.endDate);
    if (!sortedPeriods.some((s) => s.period.startDate === nextStart)) {
      const nextAdvancePeriod = createBillingPeriodRecord({
        studentId: params.student.id,
        cycleNumber: latest.period.cycleNumber + 1,
        planId: params.plan.id,
        planName: params.plan.name,
        monthlyFee: params.plan.monthlyPrice,
        startDate: nextStart,
        source: 'renewal',
      });
      options.push({
        period: nextAdvancePeriod,
        label: `Cycle #${nextAdvancePeriod.cycleNumber}: ${formatBillingPeriodRange(
          nextAdvancePeriod.startDate,
          nextAdvancePeriod.endDate
        )} (Early Renewal · Next Cycle)`,
        paidAmount: 0,
        remainingAmount: nextAdvancePeriod.monthlyFee,
        isVirtualAdvancePeriod: true,
      });
    }
  }

  return options;
}

export type PaymentValidationResult =
  | {
      ok: true;
      targetPeriod: BillingPeriod;
      shouldPersistNewPeriod: boolean;
      newPeriodStatusAfterPayment: PaymentStatus;
    }
  | {
      ok: false;
      error: string;
    };

export function validateAndPreparePaymentAllocation(params: {
  isAdmin: boolean;
  student: ManagedStudent | null;
  plan: MessPlan | null;
  targetPeriod: BillingPeriod | null;
  isNewPeriod: boolean;
  amount: number;
  paymentDate: string;
  method: PaymentMethod;
  transactionRef?: string;
  existingPayments: AdminPaymentEntry[];
  existingPeriods: BillingPeriod[];
}): PaymentValidationResult {
  if (!params.isAdmin) {
    return {
      ok: false,
      error: 'Only authorized administrators can record or modify payments.',
    };
  }
  if (!params.student || !params.plan) {
    return {
      ok: false,
      error: 'Student must have an active assigned meal plan before payment.',
    };
  }
  if (!params.student.messServiceStartDate) {
    return {
      ok: false,
      error:
        'Assign a mess service start date to this student before recording payments.',
    };
  }
  if (!params.targetPeriod) {
    return { ok: false, error: 'Please select a valid 30-day billing period.' };
  }
  if (!isValidIsoDate(params.paymentDate)) {
    return { ok: false, error: 'Please select a valid payment date.' };
  }
  if (!Number.isFinite(params.amount) || params.amount <= 0) {
    return {
      ok: false,
      error: 'Please enter a valid payment amount greater than ₹0.',
    };
  }

  const trimmedTxn = params.transactionRef?.trim();
  if (
    trimmedTxn &&
    params.existingPayments.some(
      (p) => p.transactionRef?.toLowerCase() === trimmedTxn.toLowerCase()
    )
  ) {
    return {
      ok: false,
      error: `Duplicate transaction reference "${trimmedTxn}" already exists.`,
    };
  }

  // Prevent duplicate billing period with same studentId + startDate
  const existingPeriodForStart = params.existingPeriods.find(
    (p) =>
      p.studentId === params.student!.id &&
      p.startDate === params.targetPeriod!.startDate
  );

  const canonicalPeriod = existingPeriodForStart ?? params.targetPeriod;
  const shouldPersistNewPeriod = params.isNewPeriod && !existingPeriodForStart;

  const alreadyPaid = params.existingPayments
    .filter((p) => p.billingPeriodId === canonicalPeriod.id)
    .reduce((sum, p) => sum + p.amount, 0);

  const remaining = Math.max(0, canonicalPeriod.monthlyFee - alreadyPaid);
  if (remaining <= 0) {
    return {
      ok: false,
      error: `Billing period ${formatBillingPeriodRange(
        canonicalPeriod.startDate,
        canonicalPeriod.endDate
      )} is already paid in full. Allocate payment to the next renewal cycle instead.`,
    };
  }

  if (params.amount > remaining) {
    return {
      ok: false,
      error: `Amount ₹${params.amount} exceeds the remaining balance of ₹${remaining} for ${formatBillingPeriodRange(
        canonicalPeriod.startDate,
        canonicalPeriod.endDate
      )}.`,
    };
  }

  const totalAfter = alreadyPaid + params.amount;
  const newPeriodStatusAfterPayment: PaymentStatus =
    totalAfter >= canonicalPeriod.monthlyFee ? 'Paid' : 'Partial';

  return {
    ok: true,
    targetPeriod: canonicalPeriod,
    shouldPersistNewPeriod,
    newPeriodStatusAfterPayment,
  };
}

export type MealEligibilityFailureCode =
  | 'INACTIVE'
  | 'NO_PLAN'
  | 'PLAN_INACTIVE'
  | 'PAUSED'
  | 'NOT_STARTED'
  | 'EXPIRED'
  | 'MEAL_EXCLUDED';

export function isStudentEligibleForMealToday(params: {
  student: ManagedStudent;
  plan?: MessPlan | null;
  billingPeriods?: BillingPeriod[];
  payments?: AdminPaymentEntry[];
  meal?: MealSlotType;
  todayIso?: string;
}): {
  eligible: boolean;
  code?: MealEligibilityFailureCode;
  reason?: string;
} {
  const today = params.todayIso ?? getActualTodayIso();
  if (params.student.accountStatus !== 'Active') {
    return {
      eligible: false,
      code: 'INACTIVE',
      reason: `${params.student.name}'s account is currently Inactive.`,
    };
  }
  if (params.student.isMessPaused) {
    return {
      eligible: false,
      code: 'PAUSED',
      reason: 'Mess subscription is currently paused. Contact the mess admin.',
    };
  }
  if (!params.student.messServiceStartDate || !params.student.assignedPlanId) {
    return {
      eligible: false,
      code: 'NO_PLAN',
      reason: `No active meal plan or service start date configured for ${params.student.name}.`,
    };
  }
  if (params.plan && !params.plan.isActive) {
    return {
      eligible: false,
      code: 'PLAN_INACTIVE',
      reason: `${params.plan.name} is currently inactive.`,
    };
  }
  if (today < params.student.messServiceStartDate) {
    return {
      eligible: false,
      code: 'NOT_STARTED',
      reason: `${params.student.name}'s mess service begins on ${formatShortDate(
        params.student.messServiceStartDate
      )}. Meals cannot be scanned prior to the start date.`,
    };
  }
  if (params.plan && params.billingPeriods && params.payments) {
    const snapshot = resolveStudentBillingSnapshot({
      student: params.student,
      plan: params.plan,
      billingPeriods: params.billingPeriods,
      payments: params.payments,
      referenceDateIso: today,
    });
    if (snapshot.messServiceStatus === 'Expired') {
      return {
        eligible: false,
        code: 'EXPIRED',
        reason: `${params.student.name}'s mess subscription is expired or overdue. Please settle dues with the mess admin.`,
      };
    }
  }
  if (params.meal && params.plan) {
    const mealKey = params.meal.toLowerCase() as MealPlanMealKey;
    if (!params.plan.includedMeals.includes(mealKey)) {
      return {
        eligible: false,
        code: 'MEAL_EXCLUDED',
        reason: `${params.student.name}'s ${params.plan.name} does not cover ${params.meal}.`,
      };
    }
  }
  return { eligible: true };
}

export type MessPauseTransitionResult =
  | {
      ok: true;
      updatedStudent: ManagedStudent;
      updatedPeriods: BillingPeriod[];
      updatedPayments?: AdminPaymentEntry[];
      auditEntry: MessPauseAuditEntry;
      pausedPeriod: BillingPeriod;
    }
  | {
      ok: false;
      error: string;
    };

function mergeStudentPeriodsIntoTimeline(
  allPeriods: BillingPeriod[],
  studentId: string,
  studentPeriods: BillingPeriod[]
): BillingPeriod[] {
  const others = allPeriods.filter((p) => p.studentId !== studentId);
  return [...others, ...studentPeriods];
}

export function pauseStudentMess(params: {
  student: ManagedStudent;
  plan: MessPlan | null;
  billingPeriods: BillingPeriod[];
  payments: AdminPaymentEntry[];
  pauseEffectiveDate: string;
  expectedResumeDate?: string;
  reason?: string;
  adminNotes?: string;
  adminId: string;
  adminName: string;
  actionTimestampIso?: string;
  referenceDateIso?: string;
}): MessPauseTransitionResult {
  if (params.student.accountStatus !== 'Active') {
    return { ok: false, error: 'Cannot pause mess for an inactive student.' };
  }
  if (params.student.isMessPaused) {
    return { ok: false, error: 'Mess subscription is already paused for this student.' };
  }
  if (!isValidIsoDate(params.pauseEffectiveDate)) {
    return { ok: false, error: 'Please select a valid pause effective date.' };
  }
  if (!params.plan || !params.student.messServiceStartDate) {
    return {
      ok: false,
      error: 'Student must have an assigned meal plan and service start date before pausing.',
    };
  }
  if (params.pauseEffectiveDate < params.student.messServiceStartDate) {
    return {
      ok: false,
      error: `Pause date cannot be earlier than the service start date (${formatShortDate(
        params.student.messServiceStartDate
      )}).`,
    };
  }
  if (params.expectedResumeDate && params.expectedResumeDate.trim()) {
    if (!isValidIsoDate(params.expectedResumeDate.trim())) {
      return { ok: false, error: 'Expected return date must be a valid date.' };
    }
    if (params.expectedResumeDate.trim() < params.pauseEffectiveDate) {
      return {
        ok: false,
        error: 'Expected return date cannot be earlier than the pause date.',
      };
    }
  }

  const refIso = params.referenceDateIso ?? getActualTodayIso();
  const snapshot = resolveStudentBillingSnapshot({
    student: params.student,
    plan: params.plan,
    billingPeriods: params.billingPeriods,
    payments: params.payments,
    referenceDateIso: refIso,
  });

  if (snapshot.messServiceStatus === 'Not Started') {
    return {
      ok: false,
      error: `Cannot pause before the student's mess starts on ${formatShortDate(
        params.student.messServiceStartDate
      )}.`,
    };
  }
  if (snapshot.messServiceStatus === 'Expired') {
    return {
      ok: false,
      error: 'Cannot pause an expired mess plan. Record renewal payment first.',
    };
  }

  const syncedStudentPeriods = syncStudentBillingTimeline({
    student: params.student,
    plan: params.plan,
    existingPeriods: params.billingPeriods,
    referenceDateIso:
      params.pauseEffectiveDate > refIso ? params.pauseEffectiveDate : refIso,
  });

  const targetSummary =
    snapshot.periodSummaries.find(
      (s) =>
        params.pauseEffectiveDate >= s.period.startDate &&
        params.pauseEffectiveDate <= s.period.endDate
    ) ?? snapshot.currentPeriod;

  const targetPeriod =
    syncedStudentPeriods.find(
      (p) =>
        params.pauseEffectiveDate >= p.startDate &&
        params.pauseEffectiveDate <= p.endDate
    ) ??
    (targetSummary ? targetSummary.period : undefined);

  if (!targetPeriod) {
    return {
      ok: false,
      error: 'No active billing cycle found covering the chosen pause date.',
    };
  }
  if (params.pauseEffectiveDate > targetPeriod.endDate) {
    return {
      ok: false,
      error: `Pause date cannot exceed the current billing cycle end date (${formatShortDate(
        targetPeriod.endDate
      )}).`,
    };
  }

  const remainingDays = getRemainingBillingDays(targetPeriod, params.pauseEffectiveDate);
  if (remainingDays <= 0) {
    return {
      ok: false,
      error: 'No remaining billing days are left to freeze on the chosen pause date.',
    };
  }

  const nowTs = params.actionTimestampIso ?? new Date().toISOString();
  const cleanReason = params.reason?.trim() || null;
  const cleanNotes = params.adminNotes?.trim() || null;
  const cleanExpected = params.expectedResumeDate?.trim() || null;

  const updatedStudent: ManagedStudent = {
    ...params.student,
    isMessPaused: true,
    pauseEffectiveDate: params.pauseEffectiveDate,
    frozenRemainingDays: remainingDays,
    pausePreviousCycleEndDate: targetPeriod.endDate,
    pauseExpectedResumeDate: cleanExpected,
    pauseReason: cleanReason,
    pauseAdminNotes: cleanNotes,
    pausedByAdminId: params.adminId,
    pausedAtTimestamp: nowTs,
  };

  const materializedForStudent = syncedStudentPeriods.map((p) =>
    p.id === targetPeriod.id
      ? {
          ...p,
          originalEndDate: p.originalEndDate ?? p.endDate,
        }
      : p
  );

  const auditEntry: MessPauseAuditEntry = {
    id: `MPA-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`,
    studentId: params.student.id,
    studentName: params.student.name,
    action: 'Paused',
    effectiveDate: params.pauseEffectiveDate,
    actionTimestamp: nowTs,
    remainingBillingDaysAtAction: remainingDays,
    previousBillingEndDate: targetPeriod.endDate,
    updatedBillingEndDate: null,
    reason: cleanReason ?? undefined,
    adminId: params.adminId,
    adminName: params.adminName,
    adminNotes: cleanNotes ?? undefined,
  };

  return {
    ok: true,
    updatedStudent,
    updatedPeriods: mergeStudentPeriodsIntoTimeline(
      params.billingPeriods,
      params.student.id,
      materializedForStudent
    ),
    auditEntry,
    pausedPeriod: targetPeriod,
  };
}

export function resumeStudentMess(params: {
  student: ManagedStudent;
  plan: MessPlan | null;
  billingPeriods: BillingPeriod[];
  payments: AdminPaymentEntry[];
  resumeEffectiveDate: string;
  adminNotes?: string;
  adminId: string;
  adminName: string;
  actionTimestampIso?: string;
  referenceDateIso?: string;
}): MessPauseTransitionResult {
  if (!params.student.isMessPaused || !params.student.pauseEffectiveDate) {
    return { ok: false, error: 'This student is not currently paused.' };
  }
  if (!isValidIsoDate(params.resumeEffectiveDate)) {
    return { ok: false, error: 'Please select a valid resume effective date.' };
  }
  if (params.resumeEffectiveDate < params.student.pauseEffectiveDate) {
    return {
      ok: false,
      error: `Resume date cannot be earlier than the pause date (${formatShortDate(
        params.student.pauseEffectiveDate
      )}).`,
    };
  }

  const pauseEff = params.student.pauseEffectiveDate;
  const studentPeriods = params.billingPeriods
    .filter((p) => p.studentId === params.student.id)
    .sort((a, b) => a.cycleNumber - b.cycleNumber);

  const pausedPeriod =
    studentPeriods.find((p) => pauseEff >= p.startDate && pauseEff <= p.endDate) ??
    studentPeriods.find(
      (p) => p.endDate === params.student.pausePreviousCycleEndDate
    ) ??
    studentPeriods.find((p) => p.startDate <= pauseEff) ??
    studentPeriods[studentPeriods.length - 1];

  if (!pausedPeriod) {
    return {
      ok: false,
      error: 'Could not locate the paused billing period for this student.',
    };
  }

  const frozenDays =
    params.student.frozenRemainingDays ??
    getRemainingBillingDays(pausedPeriod, pauseEff);
  if (frozenDays <= 0) {
    return {
      ok: false,
      error: 'Frozen remaining billing days are 0; cannot extend period.',
    };
  }

  const { newEndDate, nextRenewalDate, pausedDurationDays } =
    calculatePausedBillingExtension({
      pauseEffectiveDate: pauseEff,
      resumeEffectiveDate: params.resumeEffectiveDate,
      frozenRemainingDays: frozenDays,
    });

  const updatedPausedPeriod: BillingPeriod = {
    ...pausedPeriod,
    originalEndDate: pausedPeriod.originalEndDate ?? pausedPeriod.endDate,
    endDate: newEndDate,
    pausedDaysTotal: (pausedPeriod.pausedDaysTotal ?? 0) + pausedDurationDays,
    adjustmentNote: `Extended after ${pausedDurationDays}-day mess pause (resumed ${formatShortDate(
      params.resumeEffectiveDate
    )})`,
  };

  // Shift any subsequent pre-created/advance-paid cycles forward sequentially
  let cursorStart = nextRenewalDate;
  const updatedByPeriodId = new Map<string, BillingPeriod>([
    [updatedPausedPeriod.id, updatedPausedPeriod],
  ]);

  const recalculatedStudentPeriods = studentPeriods.map((p) => {
    if (p.id === updatedPausedPeriod.id) {
      return updatedPausedPeriod;
    }
    if (p.cycleNumber > updatedPausedPeriod.cycleNumber) {
      const shiftedStart = cursorStart;
      const shiftedEnd = calculateCycleEndDate(shiftedStart);
      const shiftedDue = calculateCycleDueDate(shiftedStart);
      cursorStart = calculateNextCycleStartDate(shiftedEnd);
      const shifted: BillingPeriod = {
        ...p,
        originalEndDate: p.originalEndDate ?? p.endDate,
        startDate: shiftedStart,
        endDate: shiftedEnd,
        dueDate: shiftedDue,
        adjustmentNote:
          'Advance cycle shifted automatically after mess pause resume',
      };
      updatedByPeriodId.set(shifted.id, shifted);
      return shifted;
    }
    return p;
  });

  const updatedPayments = params.payments.map((pay) => {
    const matchedPeriod = pay.billingPeriodId
      ? updatedByPeriodId.get(pay.billingPeriodId)
      : undefined;
    if (!matchedPeriod) return pay;
    return {
      ...pay,
      billingPeriodLabel: formatBillingPeriodRange(
        matchedPeriod.startDate,
        matchedPeriod.endDate
      ),
      periodStartDate: matchedPeriod.startDate,
      periodEndDate: matchedPeriod.endDate,
    };
  });

  const updatedStudent: ManagedStudent = {
    ...params.student,
    isMessPaused: false,
    pauseEffectiveDate: null,
    frozenRemainingDays: null,
    pausePreviousCycleEndDate: null,
    pauseExpectedResumeDate: null,
    pauseReason: null,
    pauseAdminNotes: null,
    pausedByAdminId: null,
    pausedAtTimestamp: null,
  };

  const mergedBeforeSync = mergeStudentPeriodsIntoTimeline(
    params.billingPeriods,
    params.student.id,
    recalculatedStudentPeriods
  );

  // Sync forward if resume date is in the past and newEndDate already elapsed
  const syncedStudentPeriods = syncStudentBillingTimeline({
    student: updatedStudent,
    plan: params.plan,
    existingPeriods: mergedBeforeSync,
    referenceDateIso: params.referenceDateIso ?? getActualTodayIso(),
  });

  const nowTs = params.actionTimestampIso ?? new Date().toISOString();
  const auditEntry: MessPauseAuditEntry = {
    id: `MPA-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`,
    studentId: params.student.id,
    studentName: params.student.name,
    action: 'Resumed',
    effectiveDate: params.resumeEffectiveDate,
    actionTimestamp: nowTs,
    remainingBillingDaysAtAction: frozenDays,
    previousBillingEndDate: pausedPeriod.endDate,
    updatedBillingEndDate: newEndDate,
    pausedDurationDays,
    reason: params.student.pauseReason ?? undefined,
    adminId: params.adminId,
    adminName: params.adminName,
    adminNotes: params.adminNotes?.trim() || undefined,
  };

  return {
    ok: true,
    updatedStudent,
    updatedPeriods: mergeStudentPeriodsIntoTimeline(
      params.billingPeriods,
      params.student.id,
      syncedStudentPeriods
    ),
    updatedPayments,
    auditEntry,
    pausedPeriod: updatedPausedPeriod,
  };
}

export function updateStudentPauseDate(params: {
  student: ManagedStudent;
  billingPeriods: BillingPeriod[];
  newPauseEffectiveDate: string;
  expectedResumeDate?: string;
  reason?: string;
  adminNotes?: string;
  adminId: string;
  adminName: string;
  actionTimestampIso?: string;
}): MessPauseTransitionResult {
  if (!params.student.isMessPaused || !params.student.pauseEffectiveDate) {
    return { ok: false, error: 'Student mess is not currently paused.' };
  }
  if (!isValidIsoDate(params.newPauseEffectiveDate)) {
    return { ok: false, error: 'Please choose a valid pause effective date.' };
  }
  if (
    params.student.messServiceStartDate &&
    params.newPauseEffectiveDate < params.student.messServiceStartDate
  ) {
    return {
      ok: false,
      error: `Pause date cannot be earlier than service start date (${formatShortDate(
        params.student.messServiceStartDate
      )}).`,
    };
  }
  if (params.expectedResumeDate && params.expectedResumeDate.trim()) {
    if (!isValidIsoDate(params.expectedResumeDate.trim())) {
      return { ok: false, error: 'Expected return date must be a valid date.' };
    }
    if (params.expectedResumeDate.trim() < params.newPauseEffectiveDate) {
      return {
        ok: false,
        error: 'Expected return date cannot be earlier than the pause date.',
      };
    }
  }

  const prevEff = params.student.pauseEffectiveDate;
  const studentPeriods = params.billingPeriods
    .filter((p) => p.studentId === params.student.id)
    .sort((a, b) => a.cycleNumber - b.cycleNumber);

  const pausedPeriod =
    studentPeriods.find(
      (p) => p.endDate === params.student.pausePreviousCycleEndDate
    ) ??
    studentPeriods.find((p) => prevEff >= p.startDate && prevEff <= p.endDate) ??
    studentPeriods[studentPeriods.length - 1];

  if (!pausedPeriod) {
    return { ok: false, error: 'Unable to find paused billing cycle.' };
  }
  if (params.newPauseEffectiveDate > pausedPeriod.endDate) {
    return {
      ok: false,
      error: `Pause date cannot be after the cycle end date (${formatShortDate(
        pausedPeriod.endDate
      )}).`,
    };
  }

  const recalculatedDays = getRemainingBillingDays(
    pausedPeriod,
    params.newPauseEffectiveDate
  );
  if (recalculatedDays <= 0) {
    return {
      ok: false,
      error: 'Selected pause date leaves 0 remaining days in this cycle.',
    };
  }

  const nowTs = params.actionTimestampIso ?? new Date().toISOString();
  const cleanExpected = params.expectedResumeDate?.trim() || null;
  const cleanReason =
    params.reason !== undefined
      ? params.reason.trim() || null
      : params.student.pauseReason;
  const cleanNotes =
    params.adminNotes !== undefined
      ? params.adminNotes.trim() || null
      : params.student.pauseAdminNotes;

  const updatedStudent: ManagedStudent = {
    ...params.student,
    pauseEffectiveDate: params.newPauseEffectiveDate,
    frozenRemainingDays: recalculatedDays,
    pauseExpectedResumeDate: cleanExpected,
    pauseReason: cleanReason,
    pauseAdminNotes: cleanNotes,
  };

  const auditEntry: MessPauseAuditEntry = {
    id: `MPA-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`,
    studentId: params.student.id,
    studentName: params.student.name,
    action: 'Schedule Updated',
    effectiveDate: params.newPauseEffectiveDate,
    actionTimestamp: nowTs,
    remainingBillingDaysAtAction: recalculatedDays,
    previousBillingEndDate: pausedPeriod.endDate,
    updatedBillingEndDate: null,
    reason: cleanReason ?? undefined,
    adminId: params.adminId,
    adminName: params.adminName,
    adminNotes: cleanNotes ?? undefined,
  };

  return {
    ok: true,
    updatedStudent,
    updatedPeriods: params.billingPeriods,
    auditEntry,
    pausedPeriod,
  };
}
