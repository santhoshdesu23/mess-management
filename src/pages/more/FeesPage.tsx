import {
  AlertTriangle,
  Building2,
  Calendar,
  CalendarClock,
  CheckCircle2,
  Clock,
  Info,
  Layers,
  PauseCircle,
  Receipt,
} from 'lucide-react';
import type { MessPlan, PaymentRecord, PaymentStatus } from '../../types';
import {
  formatBillingPeriodRange,
  type ResolvedStudentBilling,
} from '../../lib/billingUtils';
import { formatCurrencyINR, formatShortDate } from '../../lib/dateUtils';
import { Card } from '../../components/ui/Card';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { MoreBackBar } from './MoreBackBar';

interface FeesPageProps {
  assignedPlan?: MessPlan | null;
  billing: ResolvedStudentBilling;
  officeHours: string;
  onBack: () => void;
}

export function FeesPage({
  assignedPlan,
  billing,
  officeHours,
  onBack,
}: FeesPageProps) {
  const statusVariant = (status: PaymentStatus | 'Scheduled' | 'No Plan') => {
    if (status === 'Paid') return 'success';
    if (status === 'Partial' || status === 'Pending') return 'warning';
    if (status === 'Overdue') return 'error';
    return 'sage';
  };

  const latestPaymentForCurrent = billing.currentPeriod?.payments[0] ?? null;
  const activePeriod = billing.currentPeriod;

  return (
    <div className="space-y-6">
      <MoreBackBar
        title="Fees and Payments"
        subtitle="Your individual 30-day rolling billing cycle and recorded payment history"
        onBack={onBack}
        action={
          billing.isPaused ? (
            <StatusBadge variant="warning" dot>
              Mess Paused
            </StatusBadge>
          ) : (
            <StatusBadge variant={statusVariant(billing.overallStatus)} dot>
              {billing.overallStatus}
            </StatusBadge>
          )
        }
      />

      {/* Mess Paused Alert */}
      {billing.isPaused && billing.pauseInfo && (
        <Card padding="md" className="border-[#F0D7A7] bg-[#FDF4E3]/80">
          <div className="flex items-start gap-3">
            <PauseCircle
              size={20}
              className="mt-0.5 shrink-0 text-[#9A5B13]"
              aria-hidden="true"
            />
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-bold text-[#7D490D]">Mess Paused</p>
                <StatusBadge variant="warning">
                  {billing.pauseInfo.frozenRemainingDays} Remaining Days Frozen
                </StatusBadge>
              </div>
              <p className="text-xs leading-relaxed text-[#7D490D]">
                Your mess subscription is temporarily paused. Please contact the
                admin when you are ready to resume.
              </p>
              <div className="flex flex-wrap gap-x-5 gap-y-1 pt-1 text-xs text-[#5E4518]">
                <span>
                  Pause Date:{' '}
                  <strong className="text-[#202923]">
                    {formatShortDate(billing.pauseInfo.pauseEffectiveDate)}
                  </strong>
                </span>
                {billing.currentPeriod && (
                  <span>
                    Previous Billing Period:{' '}
                    <strong className="text-[#202923]">
                      {formatBillingPeriodRange(
                        billing.currentPeriod.period.startDate,
                        billing.pauseInfo.previousCycleEndDate ??
                          billing.currentPeriod.period.endDate
                      )}
                    </strong>
                  </span>
                )}
                {billing.pauseInfo.expectedResumeDate && (
                  <span>
                    Expected Return:{' '}
                    <strong className="text-[#202923]">
                      {formatShortDate(billing.pauseInfo.expectedResumeDate)}
                    </strong>
                  </span>
                )}
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Activation / Plan / Overdue Status Alerts */}
      {billing.activationState === 'no-plan' && (
        <Card padding="md" className="border-[#F0D7A7] bg-[#FDF4E3]/70">
          <p className="text-sm font-semibold text-[#9A5B13]">
            Plan not assigned
          </p>
          <p className="mt-1 text-xs text-[#7A4A10]">
            No active 30-day mess plan and service start date are currently assigned to your account. Contact the mess administrator to activate your plan.
          </p>
        </Card>
      )}

      {billing.activationState === 'not-started' &&
        billing.serviceStartDate &&
        billing.scheduledPreviewCycle && (
          <Card padding="md" className="border-[#DCE5D8] bg-[#EEF3EB]/75">
            <div className="flex items-start gap-3">
              <CalendarClock
                size={18}
                className="mt-0.5 shrink-0 text-[#173F35]"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-semibold text-[#173F35]">
                  Mess Service Scheduled for{' '}
                  {formatShortDate(billing.serviceStartDate)}
                </p>
                <p className="mt-1 text-xs text-[#414B44]">
                  Your first 30-day billing cycle runs{' '}
                  <span className="font-semibold text-[#202923]">
                    {formatBillingPeriodRange(
                      billing.scheduledPreviewCycle.startDate,
                      billing.scheduledPreviewCycle.endDate
                    )}
                  </span>{' '}
                  ({billing.daysUntilServiceStart} days until start). Next renewal
                  follows on{' '}
                  <span className="font-semibold text-[#202923]">
                    {formatShortDate(
                      billing.scheduledPreviewCycle.nextRenewalDate
                    )}
                  </span>
                  .
                </p>
              </div>
            </div>
          </Card>
        )}

      {billing.hasOverdue && (
        <Card padding="md" className="border-[#EFC8C8] bg-[#FCEEEE]/75">
          <div className="flex items-start gap-3">
            <AlertTriangle
              size={18}
              className="mt-0.5 shrink-0 text-[#A63A3A]"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-semibold text-[#A63A3A]">
                Payment Overdue — {formatCurrencyINR(billing.totalUnpaidPastAndCurrent)} Due
              </p>
              <p className="mt-1 text-xs text-[#6B2D2D]">
                Your billing cycle remains scheduled without resetting. Please visit
                the mess office to clear your pending balance via Cash or UPI.
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* Current Billing Overview Cards */}
      {assignedPlan && (
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card
            padding="md"
            className="bg-[#173F35] text-white border-[#173F35]"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-[#C9D6C3]">
                {assignedPlan.name}
              </p>
              <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold text-white">
                30 Days
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums">
              {formatCurrencyINR(assignedPlan.monthlyPrice)}
            </p>
            <p className="mt-1 text-xs text-[#C9D6C3]">
              {activePeriod
                ? `Cycle #${activePeriod.period.cycleNumber}: ${formatBillingPeriodRange(
                    activePeriod.period.startDate,
                    activePeriod.period.endDate
                  )}`
                : billing.scheduledPreviewCycle
                  ? `Starts: ${formatBillingPeriodRange(
                      billing.scheduledPreviewCycle.startDate,
                      billing.scheduledPreviewCycle.endDate
                    )}`
                  : 'Scheduled'}
            </p>
          </Card>

          <Card padding="md">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#6B756E]">
                Current Cycle Paid
              </p>
              <CheckCircle2
                size={15}
                className="text-[#1D6B44]"
                aria-hidden="true"
              />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#1D6B44] tabular-nums">
              {formatCurrencyINR(activePeriod?.paidAmount ?? billing.upcomingPeriod?.paidAmount ?? 0)}
            </p>
            <p className="mt-1 text-xs text-[#6B756E]">
              {latestPaymentForCurrent
                ? `${latestPaymentForCurrent.method} · ${formatShortDate(
                    latestPaymentForCurrent.paymentDate
                  )}`
                : 'No payment logged in current cycle'}
            </p>
          </Card>

          <Card padding="md">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#6B756E]">Amount Due</p>
              <Clock
                size={15}
                className={
                  billing.hasOverdue ? 'text-[#A63A3A]' : 'text-[#9A5B13]'
                }
                aria-hidden="true"
              />
            </div>
            <p
              className={`mt-2 text-2xl font-bold tabular-nums ${
                billing.totalUnpaidPastAndCurrent === 0
                  ? 'text-[#1D6B44]'
                  : billing.hasOverdue
                    ? 'text-[#A63A3A]'
                    : 'text-[#9A5B13]'
              }`}
            >
              {formatCurrencyINR(billing.totalUnpaidPastAndCurrent)}
            </p>
            <p className="mt-1 text-xs text-[#6B756E]">
              {activePeriod
                ? activePeriod.remainingAmount === 0
                  ? 'Current 30-day cycle settled'
                  : `Due by ${formatShortDate(activePeriod.period.dueDate)}`
                : billing.serviceStartDate
                  ? `Service starts ${formatShortDate(billing.serviceStartDate)}`
                  : 'No active dues'}
            </p>
          </Card>

          <Card padding="md">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#6B756E]">
                {billing.isPaused ? 'Subscription Status' : 'Next Renewal Date'}
              </p>
              <Calendar
                size={15}
                className={billing.isPaused ? 'text-[#9A5B13]' : 'text-[#173F35]'}
                aria-hidden="true"
              />
            </div>
            <p className="mt-2 text-lg font-bold text-[#202923]">
              {billing.isPaused
                ? 'Mess Paused'
                : billing.nextRenewalDate
                  ? formatShortDate(billing.nextRenewalDate)
                  : '—'}
            </p>
            <p className="mt-1 text-xs text-[#6B756E]">
              {billing.isPaused && billing.pauseInfo
                ? `${billing.pauseInfo.frozenRemainingDays} days frozen from ${formatShortDate(
                    billing.pauseInfo.pauseEffectiveDate
                  )}`
                : billing.activationState === 'active'
                  ? `${billing.daysRemaining} days left in cycle`
                  : 'Follows Cycle #1 completion'}
            </p>
          </Card>
        </section>
      )}

      {/* Offline Cash / UPI Office Guidance */}
      <Card padding="md" className="bg-[#FAFBF7]">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF3EB] text-[#173F35]">
            <Building2 size={19} aria-hidden="true" />
          </div>
          <div className="space-y-1 text-xs sm:text-sm text-[#414B44]">
            <p className="font-semibold text-[#202923]">
              Rolling 30-Day Billing &amp; Payment Rules
            </p>
            <p className="leading-relaxed">
              Your billing period runs for{' '}
              <span className="font-semibold text-[#202923]">
                30 consecutive calendar days
              </span>{' '}
              from your approved service start date. Fees are accepted at the
              mess desk via <span className="font-semibold text-[#202923]">Cash</span>{' '}
              or <span className="font-semibold text-[#202923]">UPI</span>. Contact the mess admin if your subscription needs to be paused while away.
            </p>
            <p className="pt-0.5 text-xs font-medium text-[#173F35]">
              Office Hours: {officeHours}
            </p>
          </div>
        </div>
      </Card>

      {/* Billing Periods Breakdown */}
      {billing.periodSummaries.length > 0 && (
        <Card padding="none">
          <div className="flex items-center justify-between border-b border-[#E8EBE5] px-5 py-4">
            <div className="flex items-center gap-2">
              <Layers size={17} className="text-[#173F35]" aria-hidden="true" />
              <h3 className="text-base font-semibold text-[#202923]">
                Your 30-Day Billing Periods
              </h3>
            </div>
            <span className="text-xs text-[#6B756E]">
              {billing.periodSummaries.length} cycle
              {billing.periodSummaries.length === 1 ? '' : 's'}
            </span>
          </div>

          <div className="divide-y divide-[#E8EBE5]">
            {billing.periodSummaries.map((summary) => (
              <div
                key={summary.period.id}
                className="flex flex-col gap-3 p-4 sm:px-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-[#202923]">
                      Cycle #{summary.period.cycleNumber}:{' '}
                      {formatBillingPeriodRange(
                        summary.period.startDate,
                        summary.period.endDate
                      )}
                    </span>
                    {summary.isCurrent && (
                      <StatusBadge variant="forest">
                        {billing.isPaused ? 'Paused Cycle' : 'Current'}
                      </StatusBadge>
                    )}
                    {summary.isUpcoming && (
                      <StatusBadge variant="sage">Advance / Upcoming</StatusBadge>
                    )}
                    {summary.period.pausedDaysTotal ? (
                      <StatusBadge variant="warning">
                        Extended +{summary.period.pausedDaysTotal}d pause
                      </StatusBadge>
                    ) : null}
                    <StatusBadge variant={statusVariant(summary.status)} dot>
                      {summary.status}
                    </StatusBadge>
                  </div>
                  <p className="text-xs text-[#6B756E]">
                    {summary.period.planName} ·{' '}
                    {formatCurrencyINR(summary.period.monthlyFee)} (30 days) · Due{' '}
                    {formatShortDate(summary.period.dueDate)}
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 text-xs">
                  <div className="sm:text-right">
                    <p className="text-[#6B756E]">Paid</p>
                    <p className="font-bold text-[#1D6B44] tabular-nums">
                      {formatCurrencyINR(summary.paidAmount)}
                    </p>
                  </div>
                  <div className="sm:text-right">
                    <p className="text-[#6B756E]">Balance</p>
                    <p
                      className={`font-bold tabular-nums ${
                        summary.remainingAmount === 0
                          ? 'text-[#414B44]'
                          : summary.status === 'Overdue'
                            ? 'text-[#A63A3A]'
                            : 'text-[#9A5B13]'
                      }`}
                    >
                      {formatCurrencyINR(summary.remainingAmount)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Payment History — Linked to Specific 30-Day Billing Periods */}
      <Card padding="none">
        <div className="flex items-center justify-between border-b border-[#E8EBE5] px-5 py-4">
          <div className="flex items-center gap-2">
            <Receipt size={17} className="text-[#173F35]" aria-hidden="true" />
            <h3 className="text-base font-semibold text-[#202923]">
              Payment History
            </h3>
          </div>
          <span className="text-xs text-[#6B756E]">
            {billing.paymentHistory.length} transaction
            {billing.paymentHistory.length === 1 ? '' : 's'}
          </span>
        </div>

        {billing.paymentHistory.length === 0 ? (
          <div className="p-6 text-center text-sm text-[#6B756E]">
            No payment transactions recorded yet.
          </div>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="divide-y divide-[#E8EBE5] md:hidden">
              {billing.paymentHistory.map((item: PaymentRecord) => (
                <div key={item.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-[#202923]">
                        {item.billingPeriodLabel}
                      </p>
                      <p className="text-xs text-[#6B756E]">
                        Paid {formatShortDate(item.paymentDate)} · {item.receiptRef}
                        {item.planNameSnapshot ? ` · ${item.planNameSnapshot}` : ''}
                      </p>
                    </div>
                    <StatusBadge variant={statusVariant(item.status)} dot>
                      {item.status}
                    </StatusBadge>
                  </div>
                  <div className="flex items-center justify-between text-xs pt-1">
                    <span className="rounded-lg border border-[#E8EBE5] bg-[#FAFBF7] px-2.5 py-1 font-medium text-[#414B44]">
                      {item.method}
                      {item.transactionRef ? ` · ${item.transactionRef}` : ''}
                    </span>
                    <span className="text-sm font-bold text-[#202923] tabular-nums">
                      {formatCurrencyINR(item.amount)}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E8EBE5] bg-[#FAFBF7] text-[11px] font-semibold uppercase tracking-wider text-[#6B756E]">
                    <th className="px-5 py-3">Billing Period (30 Days)</th>
                    <th className="px-5 py-3">Payment Date</th>
                    <th className="px-5 py-3">Receipt / Txn Ref</th>
                    <th className="px-5 py-3">Method</th>
                    <th className="px-5 py-3">Amount</th>
                    <th className="px-5 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8EBE5] text-sm">
                  {billing.paymentHistory.map((item) => (
                    <tr
                      key={item.id}
                      className="hover:bg-[#FAFBF7]/70 transition-colors"
                    >
                      <td className="px-5 py-3.5 font-semibold text-[#202923]">
                        <p>{item.billingPeriodLabel}</p>
                        {item.planNameSnapshot && (
                          <p className="text-[11px] font-normal text-[#6B756E]">
                            {item.planNameSnapshot}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-[#5E6761]">
                        {formatShortDate(item.paymentDate)}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-[#5E6761]">
                        <p>{item.receiptRef}</p>
                        {item.transactionRef && (
                          <p className="text-[11px] text-[#777F79]">
                            {item.transactionRef}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="inline-flex rounded-lg border border-[#E8EBE5] bg-[#FAFBF7] px-2.5 py-0.5 text-xs font-medium text-[#202923]">
                          {item.method}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-[#202923] tabular-nums">
                        {formatCurrencyINR(item.amount)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <StatusBadge variant={statusVariant(item.status)} dot>
                          {item.status}
                        </StatusBadge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Card>

      <div className="flex items-center gap-2 text-xs text-[#6B756E]">
        <Info size={14} className="shrink-0 text-[#173F35]" aria-hidden="true" />
        <span>
          Every payment transaction is linked directly to its 30-day billing period.
        </span>
      </div>
    </div>
  );
}
