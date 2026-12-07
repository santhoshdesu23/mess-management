import {
  Activity,
  AlertCircle,
  ArrowRight,
  CalendarClock,
  Check,
  Edit3,
  IndianRupee,
  KeyRound,
  PauseCircle,
  PlayCircle,
  Plus,
  QrCode,
  Receipt,
  ScanLine,
  UserCheck,
  UserPlus,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
  ActivityLogItem,
  AdminAttendanceEntry,
  AdminManagedMenu,
  AdminNavSection,
  AdminPaymentEntry,
  AdminProfile,
  BillingPeriod,
  ExpenseRecord,
  ManagedStudent,
  MessPlan,
  StudentApplication,
} from '../../types';
import { resolveStudentBillingSnapshot } from '../../lib/billingUtils';
import {
  DEMO_TODAY_ISO,
  formatCurrencyINR,
  formatFullDate,
  formatShortDate,
  getActualTodayIso,
  getGreeting,
} from '../../lib/dateUtils';
import { ApproveApplicationModal } from '../../components/admin/ApproveApplicationModal';
import { ResumeMessModal } from '../../components/admin/MessPauseModals';
import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { StatusBadge } from '../../components/ui/StatusBadge';

interface AdminDashboardPageProps {
  admin: AdminProfile;
  students: ManagedStudent[];
  plans: MessPlan[];
  applications: StudentApplication[];
  pendingProfileRequestsCount?: number;
  attendanceEntries: AdminAttendanceEntry[];
  billingPeriods?: BillingPeriod[];
  payments: AdminPaymentEntry[];
  expenses: ExpenseRecord[];
  todayMenu?: AdminManagedMenu;
  activities: ActivityLogItem[];
  onNavigate: (section: AdminNavSection) => void;
  onQuickAddStudent: () => void;
  onQuickAddExpense: () => void;
  onInspectApplication: (app: StudentApplication) => void;
  onApproveApplication: (
    app: StudentApplication,
    assignedPlanId: string,
    messServiceStartDate: string,
    firstBillingCycleStartDate: string
  ) => void;
  onRejectApplication: (app: StudentApplication) => void;
  onResumeMess?: (payload: {
    studentId: string;
    resumeEffectiveDate: string;
    adminNotes?: string;
  }) => string | null;
}

export function AdminDashboardPage({
  admin,
  students,
  plans,
  applications,
  pendingProfileRequestsCount = 0,
  attendanceEntries,
  billingPeriods = [],
  payments,
  expenses,
  todayMenu,
  activities,
  onNavigate,
  onQuickAddStudent,
  onQuickAddExpense,
  onInspectApplication,
  onApproveApplication,
  onRejectApplication,
  onResumeMess,
}: AdminDashboardPageProps) {
  const todayIso = getActualTodayIso();
  const [confirmApproveApp, setConfirmApproveApp] =
    useState<StudentApplication | null>(null);
  const [resumeTargetId, setResumeTargetId] = useState<string | null>(null);
  const firstName = admin.name.split(' ')[0] || admin.name;
  const activeStudentsCount = students.filter(
    (s) => s.accountStatus === 'Active'
  ).length;
  const pendingApps = applications.filter((a) => a.status === 'Pending');

  const subscriptionRows = useMemo(() => {
    return students.map((st) => {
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
  }, [students, plans, billingPeriods, payments, todayIso]);

  const activeMessCount = subscriptionRows.filter(
    (r) => r.billing.messServiceStatus === 'Active'
  ).length;
  const pausedEntries = subscriptionRows.filter(
    (r) => r.billing.messServiceStatus === 'Paused'
  );
  const upcomingResumptions = pausedEntries
    .filter(
      (r) =>
        r.billing.pauseInfo?.expectedResumeDate &&
        r.billing.pauseInfo.expectedResumeDate >= todayIso
    )
    .sort((a, b) =>
      (a.billing.pauseInfo?.expectedResumeDate ?? '').localeCompare(
        b.billing.pauseInfo?.expectedResumeDate ?? ''
      )
    );
  const expiredMessCount = subscriptionRows.filter(
    (r) => r.billing.messServiceStatus === 'Expired'
  ).length;

  const todayAttendance = attendanceEntries.filter(
    (e) => e.date === DEMO_TODAY_ISO
  );
  const breakfastCount = todayAttendance.filter((e) => Boolean(e.breakfastAt)).length;
  const lunchCount = todayAttendance.filter((e) => Boolean(e.lunchAt)).length;
  const dinnerCount = todayAttendance.filter((e) => Boolean(e.dinnerAt)).length;
  const totalTodayScans = breakfastCount + lunchCount + dinnerCount;

  const currentMonthKey = getActualTodayIso().slice(0, 7);
  const decFeeCollection = payments
    .filter((p) => p.paymentDate.startsWith(currentMonthKey))
    .reduce((sum, p) => sum + p.amount, 0);

  const decExpensesTotal = expenses
    .filter((ex) => ex.date.startsWith('2026-12'))
    .reduce((sum, ex) => sum + ex.amount, 0);

  const summaryCards = [
    {
      label: 'Total Students',
      value: String(students.length),
      sub: `${activeStudentsCount} active accounts`,
      icon: Users,
      accent: 'bg-[#EEF3EB] text-[#173F35]',
      onClick: () => onNavigate('students'),
    },
    {
      label: 'Pending Approvals',
      value: String(pendingApps.length),
      sub: 'Registration reviews',
      icon: UserCheck,
      accent:
        pendingApps.length > 0
          ? 'bg-[#FDF4E3] text-[#9A5B13]'
          : 'bg-[#EAF5EE] text-[#1D6B44]',
      onClick: () => onNavigate('applications'),
    },
    {
      label: "Today's Meal Attendance",
      value: String(totalTodayScans),
      sub: `${todayAttendance.length} students scanned`,
      icon: ScanLine,
      accent: 'bg-[#EAF5EE] text-[#1D6B44]',
      onClick: () => onNavigate('attendance'),
    },
    {
      label: 'Monthly Fee Collection',
      value: formatCurrencyINR(decFeeCollection),
      sub: 'December 2026',
      icon: IndianRupee,
      accent: 'bg-[#EEF3EB] text-[#173F35]',
      onClick: () => onNavigate('fees'),
    },
    {
      label: 'Monthly Expenses',
      value: formatCurrencyINR(decExpensesTotal),
      sub: 'December 2026',
      icon: Receipt,
      accent: 'bg-[#F3F4F0] text-[#414B44]',
      onClick: () => onNavigate('expenses'),
    },
  ];

  const quickActions = [
    {
      label: 'Scan Student QR',
      icon: QrCode,
      primary: true,
      onClick: () => onNavigate('scanner'),
    },
    {
      label: 'Add Student',
      icon: UserPlus,
      onClick: onQuickAddStudent,
    },
    {
      label: 'Approve Applications',
      icon: UserCheck,
      onClick: () => onNavigate('applications'),
    },
    {
      label:
        pendingProfileRequestsCount > 0
          ? `Profile Requests (${pendingProfileRequestsCount})`
          : 'Profile Requests',
      icon: KeyRound,
      onClick: () => onNavigate('profile-requests'),
    },
    {
      label: 'Update Meal Menu',
      icon: Utensils,
      onClick: () => onNavigate('menu'),
    },
    {
      label: 'Record Payment',
      icon: IndianRupee,
      onClick: () => onNavigate('fees'),
    },
    {
      label: 'Add Expense',
      icon: Plus,
      onClick: onQuickAddExpense,
    },
  ];

  return (
    <div className="space-y-6">
      {/* A. Welcome Header */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[#6B756E]">
            {formatFullDate(DEMO_TODAY_ISO)}
          </p>
          <h2 className="mt-1 text-2xl font-bold text-[#202923] sm:text-[28px]">
            {getGreeting()}, {firstName}
          </h2>
          <p className="mt-0.5 text-sm text-[#5E6761]">
            Majestic Mess operations overview · Demo Capacity: 100–300 Students
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('settings')}
          className="hidden sm:flex items-center gap-3 rounded-2xl border border-[#E8EBE5] bg-white px-3.5 py-2 text-left transition-colors hover:border-[#A8B9A0] cursor-pointer"
        >
          <Avatar name={admin.name} src={admin.avatarUrl} size="md" />
          <div>
            <p className="text-sm font-semibold text-[#202923]">{admin.name}</p>
            <p className="text-xs text-[#6B756E]">{admin.roleTitle}</p>
          </div>
        </button>
      </section>

      {/* G. Quick Actions */}
      <section aria-label="Quick administrative actions">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {quickActions.map((act) => {
            const Icon = act.icon;
            return (
              <button
                key={act.label}
                type="button"
                onClick={act.onClick}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                  act.primary
                    ? 'border-[#173F35] bg-[#173F35] text-white hover:bg-[#12352D]'
                    : 'border-[#E8EBE5] bg-white text-[#202923] hover:border-[#A8B9A0] hover:bg-[#FAFBF7]'
                }`}
              >
                <Icon size={15} aria-hidden="true" />
                <span>{act.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* B. 5 Summary KPI Cards */}
      <section
        aria-label="Mess summary metrics"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5 sm:gap-4"
      >
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={card.onClick}
              className="group rounded-2xl border border-[#E8EBE5] bg-white p-4 text-left shadow-[0_1px_2px_rgba(23,63,53,0.03)] transition-all hover:border-[#A8B9A0] hover:shadow-sm cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-xl ${card.accent}`}
                >
                  <Icon size={17} aria-hidden="true" />
                </div>
                <ArrowRight
                  size={14}
                  className="text-[#8E9690] opacity-0 transition-opacity group-hover:opacity-100"
                  aria-hidden="true"
                />
              </div>
              <p className="mt-3 text-xl font-bold text-[#202923] tabular-nums sm:text-2xl">
                {card.value}
              </p>
              <p className="mt-0.5 text-xs font-semibold text-[#202923]">
                {card.label}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-[#6B756E]">
                {card.sub}
              </p>
            </button>
          );
        })}
      </section>

      {/* Subscription Status KPIs (Active / Paused / Upcoming Resumptions / Expired) */}
      <section
        aria-label="Mess subscription status summary"
        className="grid grid-cols-2 gap-3 lg:grid-cols-4 sm:gap-4"
      >
        <div className="rounded-2xl border border-[#C6E3D0] bg-[#EAF5EE]/60 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#1D6B44]">
              Active Students
            </span>
            <UserCheck size={16} className="text-[#1D6B44]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#173F35] tabular-nums">
            {activeMessCount}
          </p>
          <p className="mt-0.5 text-[11px] text-[#356349]">
            Currently consuming daily mess service
          </p>
        </div>

        <div className="rounded-2xl border border-[#F0D7A7] bg-[#FDF4E3]/70 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#9A5B13]">
              Paused Students
            </span>
            <PauseCircle size={16} className="text-[#9A5B13]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#7D490D] tabular-nums">
            {pausedEntries.length}
          </p>
          <p className="mt-0.5 text-[11px] text-[#7D490D]">
            Billing days frozen awaiting return
          </p>
        </div>

        <div className="rounded-2xl border border-[#DCE5D8] bg-[#EEF3EB]/70 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#173F35]">
              Upcoming Resumptions
            </span>
            <CalendarClock
              size={16}
              className="text-[#173F35]"
              aria-hidden="true"
            />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#173F35] tabular-nums">
            {upcomingResumptions.length}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-[#414B44]">
            {upcomingResumptions[0]?.billing.pauseInfo?.expectedResumeDate
              ? `Next: ${upcomingResumptions[0].student.name} (${formatShortDate(
                  upcomingResumptions[0].billing.pauseInfo.expectedResumeDate
                )})`
              : 'No expected return dates set'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('fees')}
          className="rounded-2xl border border-[#EFC8C8] bg-[#FCEEEE]/65 p-4 text-left transition-colors hover:border-[#D98282] cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#A63A3A]">
              Students with Expired Plans
            </span>
            <AlertCircle size={16} className="text-[#A63A3A]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#8E2F2F] tabular-nums">
            {expiredMessCount}
          </p>
          <p className="mt-0.5 text-[11px] text-[#8E2F2F]">
            Require cycle renewal or fee settlement
          </p>
        </button>
      </section>

      {/* Dedicated Paused Students Section */}
      <Card padding="md">
        <div className="flex flex-col gap-2 pb-3 border-b border-[#E8EBE5] sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <PauseCircle size={17} className="text-[#9A5B13]" aria-hidden="true" />
              <h3 className="text-base font-semibold text-[#202923]">
                Paused Students
              </h3>
              <StatusBadge
                variant={pausedEntries.length > 0 ? 'warning' : 'neutral'}
                dot
              >
                {pausedEntries.length} paused
              </StatusBadge>
            </div>
            <p className="mt-0.5 text-xs text-[#6B756E]">
              Remaining billing days remain frozen until the admin resumes each
              student&apos;s mess subscription.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onNavigate('students')}
          >
            Open Student Directory
          </Button>
        </div>

        {pausedEntries.length === 0 ? (
          <p className="py-5 text-center text-xs text-[#6B756E]">
            No students currently have a paused mess subscription.
          </p>
        ) : (
          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
            {pausedEntries.map(({ student, plan, billing }) => {
              const info = billing.pauseInfo;
              if (!info) return null;
              return (
                <div
                  key={student.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-[#F0D7A7] bg-[#FAFBF7] p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar
                        name={student.name}
                        src={student.avatarUrl}
                        size="md"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#202923]">
                          {student.name}
                        </p>
                        <p className="text-xs font-medium text-[#173F35]">
                          {student.id} · {plan?.name ?? student.planName}
                        </p>
                      </div>
                    </div>
                    <StatusBadge variant="warning" dot>
                      {info.frozenRemainingDays}d frozen
                    </StatusBadge>
                  </div>

                  <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#E8EBE5] bg-white p-2.5 text-xs sm:grid-cols-3">
                    <div>
                      <p className="text-[11px] text-[#777F79]">Pause Date</p>
                      <p className="font-semibold text-[#202923]">
                        {formatShortDate(info.pauseEffectiveDate)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#777F79]">Prev. Cycle End</p>
                      <p className="font-semibold text-[#202923]">
                        {info.previousCycleEndDate
                          ? formatShortDate(info.previousCycleEndDate)
                          : '—'}
                      </p>
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <p className="text-[11px] text-[#777F79]">Expected Return</p>
                      <p className="font-semibold text-[#173F35]">
                        {info.expectedResumeDate
                          ? formatShortDate(info.expectedResumeDate)
                          : 'Not specified'}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-[#5E6761] truncate max-w-[260px]">
                      {info.reason
                        ? `Reason: ${info.reason}`
                        : 'Reason not recorded'}
                    </p>
                    {onResumeMess && (
                      <Button
                        variant="primary"
                        size="sm"
                        leftIcon={<PlayCircle size={14} />}
                        onClick={() => setResumeTargetId(student.id)}
                      >
                        Resume
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* C & E: Today's Meal Attendance + Today's Meal Menu */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* C. Today's Meal Attendance */}
        <Card className="lg:col-span-5 flex flex-col justify-between" padding="md">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-[#202923]">
                  Today’s Meal Attendance
                </h3>
                <p className="text-xs text-[#6B756E]">
                  Session scan totals for Dec 13, 2026
                </p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<QrCode size={14} />}
                onClick={() => onNavigate('scanner')}
              >
                Open Scanner
              </Button>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-[#E8EBE5] bg-[#FAFBF7] p-3">
                <p className="text-[11px] font-medium text-[#6B756E]">Breakfast</p>
                <p className="mt-1 text-xl font-bold text-[#202923] tabular-nums">
                  {breakfastCount}
                </p>
              </div>
              <div className="rounded-xl border border-[#E8EBE5] bg-[#FAFBF7] p-3">
                <p className="text-[11px] font-medium text-[#6B756E]">Lunch</p>
                <p className="mt-1 text-xl font-bold text-[#202923] tabular-nums">
                  {lunchCount}
                </p>
              </div>
              <div className="rounded-xl border border-[#E8EBE5] bg-[#FAFBF7] p-3">
                <p className="text-[11px] font-medium text-[#6B756E]">Dinner</p>
                <p className="mt-1 text-xl font-bold text-[#202923] tabular-nums">
                  {dinnerCount}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between rounded-xl border border-[#C5DDD1] bg-[#F2F7F4] px-3.5 py-2.5 text-xs">
            <span className="font-medium text-[#173F35]">
              Total scans recorded today
            </span>
            <span className="text-sm font-bold text-[#173F35] tabular-nums">
              {totalTodayScans} scans
            </span>
          </div>
        </Card>

        {/* E. Today's Meal Menu */}
        <Card className="lg:col-span-7" padding="md">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E8EBE5]">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-semibold text-[#202923]">
                  Today’s Meal Menu
                </h3>
                <StatusBadge
                  variant={
                    todayMenu?.status === 'Published' ? 'success' : 'warning'
                  }
                >
                  {todayMenu?.status ?? 'Not Published'}
                </StatusBadge>
              </div>
              <p className="text-xs text-[#6B756E]">
                Dec 13, 2026 · Shared with Student Portal
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Edit3 size={14} />}
              onClick={() => onNavigate('menu')}
            >
              Edit Menu
            </Button>
          </div>

          {todayMenu && todayMenu.meals.length > 0 ? (
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {todayMenu.meals.map((meal) => (
                <div
                  key={meal.type}
                  className="rounded-xl border border-[#E8EBE5] bg-[#FAFBF7] p-3.5"
                >
                  <p className="text-xs font-bold uppercase tracking-wide text-[#173F35]">
                    {meal.type}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#6B756E]">{meal.timing}</p>
                  <p className="mt-2 text-xs leading-relaxed text-[#202923]">
                    {meal.items.join(', ')}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-4">
              <EmptyState
                icon={<Utensils size={20} />}
                title="No Menu Set for Today"
                description="Publish a daily menu so students can view meals on their dashboard."
                action={
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onNavigate('menu')}
                  >
                    Manage Menu
                  </Button>
                }
              />
            </div>
          )}
        </Card>
      </section>

      {/* D & F: Recent Student Applications + Recent Activities */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* D. Recent Student Applications */}
        <Card className="lg:col-span-7" padding="md">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E8EBE5]">
            <div>
              <h3 className="text-base font-semibold text-[#202923]">
                Recent Student Applications
              </h3>
              <p className="text-xs text-[#6B756E]">
                Registrations awaiting explicit administrator decision
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('applications')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#173F35] hover:underline cursor-pointer"
            >
              <span>View All</span>
              <ArrowRight size={13} aria-hidden="true" />
            </button>
          </div>

          {pendingApps.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                icon={<UserCheck size={20} />}
                title="All Applications Reviewed"
                description="There are no pending student registrations waiting for approval."
              />
            </div>
          ) : (
            <div className="mt-3 divide-y divide-[#E8EBE5]">
              {pendingApps.slice(0, 4).map((app) => (
                <div
                  key={app.id}
                  className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name={app.name} src={app.avatarUrl} size="md" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold text-[#202923]">
                          {app.name}
                        </p>
                        <StatusBadge variant="warning" dot>
                          {app.status}
                        </StatusBadge>
                      </div>
                      <p className="truncate text-xs text-[#6B756E]">
                        {app.hostel} · {app.roomNumber} · Applied{' '}
                        {formatShortDate(app.submittedDate)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onInspectApplication(app)}
                    >
                      View
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={<Check size={14} />}
                      onClick={() => setConfirmApproveApp(app)}
                    >
                      Approve
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      leftIcon={<X size={14} />}
                      onClick={() => onRejectApplication(app)}
                      className="text-[#A63A3A] hover:bg-[#FCEEEE] hover:text-[#A63A3A]"
                    >
                      Reject
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* F. Recent Activities */}
        <Card className="lg:col-span-5" padding="md">
          <div className="flex items-center justify-between pb-3 border-b border-[#E8EBE5]">
            <div className="flex items-center gap-2">
              <Activity size={17} className="text-[#173F35]" aria-hidden="true" />
              <h3 className="text-base font-semibold text-[#202923]">
                Recent Activities
              </h3>
            </div>
            <span className="text-xs text-[#6B756E]">Session log</span>
          </div>

          <ol className="mt-4 space-y-4">
            {activities.slice(0, 6).map((act) => (
              <li key={act.id} className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#173F35]"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[#202923]">{act.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#5E6761]">
                    {act.detail}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#777F79]">
                    {act.timestampLabel}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </Card>
      </section>

      <ApproveApplicationModal
        key={confirmApproveApp?.id ?? 'none'}
        application={confirmApproveApp}
        plans={plans}
        onClose={() => setConfirmApproveApp(null)}
        onConfirmApprove={(
          _appId,
          assignedPlanId,
          messServiceStartDate,
          firstBillingCycleStartDate
        ) => {
          if (confirmApproveApp) {
            onApproveApplication(
              confirmApproveApp,
              assignedPlanId,
              messServiceStartDate,
              firstBillingCycleStartDate
            );
          }
          setConfirmApproveApp(null);
        }}
      />

      {onResumeMess &&
        (() => {
          const targetRow = resumeTargetId
            ? subscriptionRows.find((r) => r.student.id === resumeTargetId)
            : null;
          return (
            <ResumeMessModal
              open={Boolean(targetRow)}
              onClose={() => setResumeTargetId(null)}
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
