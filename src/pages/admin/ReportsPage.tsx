import {
  BarChart3,
  CalendarClock,
  Download,
  Info,
  Receipt,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
  AdminAttendanceEntry,
  AdminPaymentEntry,
  BillingPeriod,
  ExpenseRecord,
  ManagedStudent,
  MessPlan,
  StudentApplication,
} from '../../types';
import {
  formatBillingPeriodRange,
  resolveStudentBillingSnapshot,
} from '../../lib/billingUtils';
import {
  addDays,
  formatCurrencyINR,
  formatShortDate,
  getActualTodayIso,
} from '../../lib/dateUtils';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { StatusBadge } from '../../components/ui/StatusBadge';

type ReportCategory =
  | 'Overview'
  | 'Students'
  | 'Attendance'
  | 'Fees'
  | 'Expenses';

interface ReportsPageProps {
  students: ManagedStudent[];
  plans: MessPlan[];
  applications: StudentApplication[];
  attendanceEntries: AdminAttendanceEntry[];
  billingPeriods: BillingPeriod[];
  payments: AdminPaymentEntry[];
  expenses: ExpenseRecord[];
  onExportSuccess: (filename: string) => void;
}

const MONTH_OPTIONS = [
  { key: '2026-12', label: 'December 2026' },
  { key: '2026-11', label: 'November 2026' },
  { key: '2026-10', label: 'October 2026' },
];

const CATEGORIES: ReportCategory[] = [
  'Overview',
  'Students',
  'Attendance',
  'Fees',
  'Expenses',
];

export function ReportsPage({
  students,
  plans,
  applications,
  attendanceEntries,
  billingPeriods,
  payments,
  expenses,
  onExportSuccess,
}: ReportsPageProps) {
  const todayIso = getActualTodayIso();
  const [monthKey, setMonthKey] = useState(todayIso.slice(0, 7));
  const [categoryTab, setCategoryTab] = useState<ReportCategory>('Overview');
  const [dateFrom, setDateFrom] = useState(`${todayIso.slice(0, 7)}-01`);
  const [dateTo, setDateTo] = useState(addDays(`${todayIso.slice(0, 7)}-01`, 30));

  const monthLabel =
    MONTH_OPTIONS.find((m) => m.key === monthKey)?.label ?? monthKey;

  const stats = useMemo(() => {
    const activeStudentList = students.filter(
      (s) => s.accountStatus === 'Active'
    );
    const activeStudents = activeStudentList.length;
    const approvedApps = applications.filter(
      (a) => a.status === 'Approved'
    ).length;
    const byHostel = Object.entries(
      students.reduce<Record<string, number>>((acc, s) => {
        acc[s.hostel] = (acc[s.hostel] ?? 0) + 1;
        return acc;
      }, {})
    );

    // Attendance
    const monthAtt = attendanceEntries.filter(
      (a) =>
        (!dateFrom || a.date >= dateFrom) && (!dateTo || a.date <= dateTo)
    );
    const breakfastTotal = monthAtt.filter((a) => Boolean(a.breakfastAt)).length;
    const lunchTotal = monthAtt.filter((a) => Boolean(a.lunchAt)).length;
    const dinnerTotal = monthAtt.filter((a) => Boolean(a.dinnerAt)).length;
    const totalMealScans = breakfastTotal + lunchTotal + dinnerTotal;

    // Rolling 30-day student billing snapshots
    const studentBillings = activeStudentList.map((st) => {
      const plan = st.assignedPlanId
        ? plans.find((p) => p.id === st.assignedPlanId) ?? null
        : null;
      const billing = resolveStudentBillingSnapshot({
        student: st,
        plan,
        billingPeriods,
        payments,
        referenceDateIso: todayIso,
      });
      return { student: st, plan, billing };
    });

    // Revenue strictly by actual payment dates
    const paymentsInDateRange = [...payments]
      .filter(
        (p) =>
          (!dateFrom || p.paymentDate >= dateFrom) &&
          (!dateTo || p.paymentDate <= dateTo)
      )
      .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate));

    const monthlyRevenueByPaymentDate = payments
      .filter((p) => p.paymentDate.startsWith(monthKey))
      .reduce((sum, p) => sum + p.amount, 0);

    const totalRevenueInRange = paymentsInDateRange.reduce(
      (sum, p) => sum + p.amount,
      0
    );
    const totalRevenueAllTime = payments.reduce((sum, p) => sum + p.amount, 0);

    let pendingAmount = 0;
    let overdueAmount = 0;
    let pendingCount = 0;
    let overdueCount = 0;

    const upcomingRenewals: Array<{
      student: ManagedStudent;
      planName: string;
      renewalDate: string;
      daysLeft: number;
    }> = [];

    studentBillings.forEach(({ student, plan, billing }) => {
      if (billing.hasOverdue) {
        overdueCount += 1;
        overdueAmount += billing.totalUnpaidPastAndCurrent;
      } else if (
        billing.totalUnpaidPastAndCurrent > 0 &&
        billing.activationState === 'active'
      ) {
        pendingCount += 1;
        pendingAmount += billing.totalUnpaidPastAndCurrent;
      }

      if (
        billing.daysUntilRenewal !== null &&
        billing.daysUntilRenewal <= 7 &&
        billing.nextRenewalDate
      ) {
        upcomingRenewals.push({
          student,
          planName: plan?.name ?? student.planName,
          renewalDate: billing.nextRenewalDate,
          daysLeft: billing.daysUntilRenewal,
        });
      }
    });

    upcomingRenewals.sort((a, b) => a.renewalDate.localeCompare(b.renewalDate));

    // Expenses
    const monthExpenses = expenses.filter(
      (e) =>
        (!dateFrom || e.date >= dateFrom) && (!dateTo || e.date <= dateTo)
    );
    const totalExpenditure = monthExpenses.reduce((s, e) => s + e.amount, 0);
    const expensesByCategory = Object.entries(
      monthExpenses.reduce<Record<string, number>>((acc, e) => {
        acc[e.category] = (acc[e.category] ?? 0) + e.amount;
        return acc;
      }, {})
    ).sort((a, b) => b[1] - a[1]);

    return {
      activeStudents,
      approvedApps,
      byHostel,
      monthAtt,
      breakfastTotal,
      lunchTotal,
      dinnerTotal,
      totalMealScans,
      studentBillings,
      paymentsInDateRange,
      monthlyRevenueByPaymentDate,
      totalRevenueInRange,
      totalRevenueAllTime,
      pendingAmount,
      pendingCount,
      overdueAmount,
      overdueCount,
      upcomingRenewals,
      monthExpenses,
      totalExpenditure,
      expensesByCategory,
    };
  }, [
    students,
    plans,
    applications,
    attendanceEntries,
    billingPeriods,
    payments,
    expenses,
    monthKey,
    dateFrom,
    dateTo,
    todayIso,
  ]);

  const handleExportCsv = () => {
    const csvRows = [
      ['Report Section', 'Metric', 'Value'],
      ['Reporting Month (By Payment Date)', 'Month', monthLabel],
      ['Students', 'Active Students', String(stats.activeStudents)],
      ['Students', 'Approved Applications', String(stats.approvedApps)],
      ['Attendance', 'Breakfast Scans', String(stats.breakfastTotal)],
      ['Attendance', 'Lunch Scans', String(stats.lunchTotal)],
      ['Attendance', 'Dinner Scans', String(stats.dinnerTotal)],
      ['Attendance', 'Total Meal Scans', String(stats.totalMealScans)],
      [
        'Revenue',
        'Monthly Revenue by Payment Date (INR)',
        String(stats.monthlyRevenueByPaymentDate),
      ],
      [
        'Revenue',
        'Total Revenue All-Time (INR)',
        String(stats.totalRevenueAllTime),
      ],
      ['Fees', 'Pending Payments (INR)', String(stats.pendingAmount)],
      ['Fees', 'Overdue Payments (INR)', String(stats.overdueAmount)],
      [
        'Renewals',
        'Upcoming Renewals Next 7 Days',
        String(stats.upcomingRenewals.length),
      ],
      ['Expenses', 'Total Expenditure (INR)', String(stats.totalExpenditure)],
    ];
    const csvContent = csvRows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const filename = `majestic-mess-rolling-report-${monthKey}.csv`;
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onExportSuccess(filename);
  };

  const maxMealVal = Math.max(
    1,
    stats.breakfastTotal,
    stats.lunchTotal,
    stats.dinnerTotal
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-[#202923]">
            Reports &amp; Analytics
          </h2>
          <p className="mt-1 text-sm text-[#6B756E]">
            Rolling 30-day student billing periods, payment-date revenue,
            pending/overdue balances, renewals, attendance, and expenses.
          </p>
        </div>

        <Button
          variant="secondary"
          leftIcon={<Download size={16} />}
          onClick={handleExportCsv}
        >
          Export CSV
        </Button>
      </div>

      {/* Filters */}
      <Card padding="sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div
            className="flex flex-wrap gap-1.5"
            role="tablist"
            aria-label="Report categories"
          >
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={categoryTab === cat}
                onClick={() => setCategoryTab(cat)}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  categoryTab === cat
                    ? 'border-[#173F35] bg-[#173F35] text-white'
                    : 'border-[#E8EBE5] bg-white text-[#5E6761] hover:bg-[#FAFBF7]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={monthKey}
              onChange={(e) => {
                const mk = e.target.value;
                setMonthKey(mk);
                setDateFrom(`${mk}-01`);
                setDateTo(addDays(`${mk}-01`, 30));
              }}
              aria-label="Payment month"
              className="h-9 rounded-xl border border-[#DCE1D7] bg-white px-3 text-xs font-medium text-[#202923] focus:border-[#173F35] focus:outline-none"
            >
              {MONTH_OPTIONS.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.label}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              aria-label="Report start date"
              className="h-9 rounded-xl border border-[#DCE1D7] bg-white px-2.5 text-xs text-[#202923]"
            />
            <span className="text-xs text-[#777F79]">to</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              aria-label="Report end date"
              className="h-9 rounded-xl border border-[#DCE1D7] bg-white px-2.5 text-xs text-[#202923]"
            />
          </div>
        </div>
      </Card>

      {/* A. Student Summary */}
      {(categoryTab === 'Overview' || categoryTab === 'Students') && (
        <Card padding="md" className="space-y-4">
          <div className="flex items-center justify-between border-b border-[#E8EBE5] pb-3">
            <h3 className="text-base font-semibold text-[#202923]">
              A. Student Summary
            </h3>
            <StatusBadge variant="sage">Active Schedules</StatusBadge>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-[#E8EBE5] bg-[#FAFBF7] p-3.5">
              <p className="text-xs text-[#6B756E]">Total Active Students</p>
              <p className="mt-1 text-2xl font-bold text-[#173F35]">
                {stats.activeStudents}
              </p>
            </div>
            <div className="rounded-xl border border-[#E8EBE5] bg-[#FAFBF7] p-3.5">
              <p className="text-xs text-[#6B756E]">Registration Approvals</p>
              <p className="mt-1 text-2xl font-bold text-[#1D6B44]">
                {stats.approvedApps}
              </p>
            </div>
            <div className="rounded-xl border border-[#E8EBE5] bg-[#FAFBF7] p-3.5">
              <p className="text-xs text-[#6B756E]">Hostels Represented</p>
              <p className="mt-1 text-2xl font-bold text-[#202923]">
                {stats.byHostel.length}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#6B756E]">
              Students by Hostel
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {stats.byHostel.map(([hostel, count]) => (
                <div
                  key={hostel}
                  className="flex items-center justify-between rounded-xl border border-[#E8EBE5] px-3.5 py-2.5 text-sm"
                >
                  <span className="font-medium text-[#202923]">{hostel}</span>
                  <span className="font-bold text-[#173F35]">{count}</span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      )}

      {/* B. Fee Collection & Rolling Cycles Report */}
      {(categoryTab === 'Overview' || categoryTab === 'Fees') && (
        <div className="space-y-6">
          <Card padding="md" className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#E8EBE5] pb-3">
              <h3 className="text-base font-semibold text-[#202923]">
                B. Revenue &amp; Rolling Billing Analytics
              </h3>
              <span className="text-xs text-[#6B756E]">
                Based on actual payment dates ({monthLabel})
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
              <div className="rounded-xl border border-[#DCE5D8] bg-[#EEF3EB]/60 p-3.5">
                <p className="text-xs text-[#173F35]">
                  Revenue ({monthLabel})
                </p>
                <p className="mt-1 text-xl font-bold text-[#173F35] tabular-nums">
                  {formatCurrencyINR(stats.monthlyRevenueByPaymentDate)}
                </p>
                <p className="text-[11px] text-[#414B44]">
                  Actual payment dates
                </p>
              </div>
              <div className="rounded-xl border border-[#C6E3D0] bg-[#EAF5EE]/60 p-3.5">
                <p className="text-xs text-[#1D6B44]">Total Revenue</p>
                <p className="mt-1 text-xl font-bold text-[#1D6B44] tabular-nums">
                  {formatCurrencyINR(stats.totalRevenueAllTime)}
                </p>
                <p className="text-[11px] text-[#24593D]">
                  Range: {formatCurrencyINR(stats.totalRevenueInRange)}
                </p>
              </div>
              <div className="rounded-xl border border-[#F0D7A7] bg-[#FDF4E3]/70 p-3.5">
                <p className="text-xs text-[#9A5B13]">Pending Payments</p>
                <p className="mt-1 text-xl font-bold text-[#9A5B13] tabular-nums">
                  {formatCurrencyINR(stats.pendingAmount)}
                </p>
                <p className="text-[11px] text-[#7A4A10]">
                  {stats.pendingCount} student{stats.pendingCount === 1 ? '' : 's'}
                </p>
              </div>
              <div className="rounded-xl border border-[#EFC8C8] bg-[#FCEEEE]/60 p-3.5">
                <p className="text-xs text-[#A63A3A]">Overdue Payments</p>
                <p className="mt-1 text-xl font-bold text-[#A63A3A] tabular-nums">
                  {formatCurrencyINR(stats.overdueAmount)}
                </p>
                <p className="text-[11px] text-[#8A2F2F]">
                  {stats.overdueCount} student{stats.overdueCount === 1 ? '' : 's'}
                </p>
              </div>
              <div className="rounded-xl border border-[#E8EBE5] bg-[#FAFBF7] p-3.5">
                <p className="text-xs text-[#6B756E]">Upcoming Renewals</p>
                <p className="mt-1 text-xl font-bold text-[#202923] tabular-nums">
                  {stats.upcomingRenewals.length}
                </p>
                <p className="text-[11px] text-[#6B756E]">Next 7 calendar days</p>
              </div>
            </div>

            {/* Upcoming Renewals & Student-Wise Periods */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <div className="rounded-xl border border-[#E8EBE5] bg-[#FAFBF7] p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#173F35]">
                  <CalendarClock size={14} />
                  <span>Upcoming Renewals (Next 7 Days)</span>
                </div>
                {stats.upcomingRenewals.length === 0 ? (
                  <p className="text-xs text-[#6B756E]">
                    No student cycles renewing within the next 7 days.
                  </p>
                ) : (
                  <ul className="space-y-2 text-xs">
                    {stats.upcomingRenewals.map((r) => (
                      <li
                        key={r.student.id}
                        className="flex items-center justify-between rounded-lg border border-[#E8EBE5] bg-white px-3 py-2"
                      >
                        <div>
                          <p className="font-semibold text-[#202923]">
                            {r.student.name} ({r.student.id})
                          </p>
                          <p className="text-[#6B756E]">{r.planName}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-[#173F35]">
                            {formatShortDate(r.renewalDate)}
                          </p>
                          <p className="text-[#9A5B13]">in {r.daysLeft}d</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-xl border border-[#E8EBE5] bg-[#FAFBF7] p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#173F35]">
                  <Receipt size={14} />
                  <span>Payment History by Date ({stats.paymentsInDateRange.length})</span>
                </div>
                {stats.paymentsInDateRange.length === 0 ? (
                  <p className="text-xs text-[#6B756E]">
                    No payments recorded between {dateFrom} and {dateTo}.
                  </p>
                ) : (
                  <ul className="space-y-2 text-xs max-h-56 overflow-y-auto">
                    {stats.paymentsInDateRange.map((p) => (
                      <li
                        key={p.id}
                        className="flex items-center justify-between rounded-lg border border-[#E8EBE5] bg-white px-3 py-2"
                      >
                        <div>
                          <p className="font-semibold text-[#202923]">
                            {p.studentName} · {p.method}
                          </p>
                          <p className="text-[#6B756E]">
                            {formatShortDate(p.paymentDate)} · {p.billingPeriodLabel}
                          </p>
                        </div>
                        <span className="font-bold text-[#1D6B44] tabular-nums">
                          {formatCurrencyINR(p.amount)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* Student-wise Billing Periods */}
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#6B756E]">
                Student-Wise 30-Day Billing Periods
              </p>
              <div className="overflow-x-auto rounded-xl border border-[#E8EBE5]">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E8EBE5] bg-[#FAFBF7] text-[11px] font-semibold uppercase text-[#6B756E]">
                    <tr>
                      <th className="px-4 py-2.5">Student</th>
                      <th className="px-4 py-2.5">Service Start</th>
                      <th className="px-4 py-2.5">Active Cycle</th>
                      <th className="px-4 py-2.5">Next Renewal</th>
                      <th className="px-4 py-2.5">Balance Due</th>
                      <th className="px-4 py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8EBE5] bg-white">
                    {stats.studentBillings.map(({ student, billing }) => (
                      <tr key={student.id}>
                        <td className="px-4 py-2.5 font-semibold text-[#202923]">
                          {student.name} ({student.id})
                        </td>
                        <td className="px-4 py-2.5 text-[#5E6761]">
                          {billing.serviceStartDate
                            ? formatShortDate(billing.serviceStartDate)
                            : '—'}
                        </td>
                        <td className="px-4 py-2.5 text-[#202923]">
                          {billing.currentPeriod
                            ? formatBillingPeriodRange(
                                billing.currentPeriod.period.startDate,
                                billing.currentPeriod.period.endDate
                              )
                            : billing.scheduledPreviewCycle
                              ? `Scheduled ${formatShortDate(
                                  billing.scheduledPreviewCycle.startDate
                                )}`
                              : '—'}
                        </td>
                        <td className="px-4 py-2.5 text-[#5E6761]">
                          {billing.nextRenewalDate
                            ? formatShortDate(billing.nextRenewalDate)
                            : '—'}
                        </td>
                        <td className="px-4 py-2.5 font-semibold tabular-nums">
                          {formatCurrencyINR(billing.totalUnpaidPastAndCurrent)}
                        </td>
                        <td className="px-4 py-2.5">
                          <StatusBadge
                            variant={
                              billing.overallStatus === 'Paid'
                                ? 'success'
                                : billing.overallStatus === 'Overdue'
                                  ? 'error'
                                  : billing.overallStatus === 'Pending' ||
                                      billing.overallStatus === 'Partial'
                                    ? 'warning'
                                    : 'sage'
                            }
                            dot
                          >
                            {billing.overallStatus}
                          </StatusBadge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* C. Attendance & D. Expenses */}
      {(categoryTab === 'Overview' || categoryTab === 'Attendance') && (
        <Card padding="md" className="space-y-4">
          <div className="flex items-center justify-between border-b border-[#E8EBE5] pb-3">
            <div className="flex items-center gap-2">
              <BarChart3 size={17} className="text-[#173F35]" />
              <h3 className="text-base font-semibold text-[#202923]">
                C. Attendance Report ({dateFrom} – {dateTo})
              </h3>
            </div>
            <span className="text-xs font-semibold text-[#173F35]">
              {stats.totalMealScans} Total Scans
            </span>
          </div>

          <div className="space-y-3">
            {(
              [
                ['Breakfast', stats.breakfastTotal],
                ['Lunch', stats.lunchTotal],
                ['Dinner', stats.dinnerTotal],
              ] as const
            ).map(([label, val]) => (
              <div key={label} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-[#202923]">{label}</span>
                  <span className="font-semibold text-[#173F35] tabular-nums">
                    {val} scans
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#EFEFE8] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#173F35]"
                    style={{
                      width: `${Math.max(4, Math.round((val / maxMealVal) * 100))}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {(categoryTab === 'Overview' || categoryTab === 'Expenses') && (
        <Card padding="md" className="space-y-4">
          <div className="flex items-center justify-between border-b border-[#E8EBE5] pb-3">
            <h3 className="text-base font-semibold text-[#202923]">
              D. Expense Summary ({dateFrom} – {dateTo})
            </h3>
            <span className="text-sm font-bold text-[#173F35]">
              {formatCurrencyINR(stats.totalExpenditure)}
            </span>
          </div>

          {stats.expensesByCategory.length === 0 ? (
            <p className="text-xs text-[#6B756E]">
              No expense entries recorded in this date window.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4 text-xs">
              {stats.expensesByCategory.map(([cat, amt]) => (
                <div
                  key={cat}
                  className="flex items-center justify-between rounded-xl border border-[#E8EBE5] bg-[#FAFBF7] px-3 py-2"
                >
                  <span className="font-medium text-[#202923]">{cat}</span>
                  <span className="font-semibold text-[#173F35] tabular-nums">
                    {formatCurrencyINR(amt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      <div className="flex items-start gap-2 text-xs text-[#6B756E]">
        <Info size={14} className="mt-0.5 shrink-0 text-[#173F35]" aria-hidden="true" />
        <span>
          Revenue totals strictly sum payments by actual payment date, while
          pending/overdue totals reflect each student’s individual 30-day rolling
          billing schedule.
        </span>
      </div>
    </div>
  );
}
