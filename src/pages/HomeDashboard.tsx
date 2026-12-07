import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  CreditCard,
  Lock,
  Maximize2,
  PauseCircle,
  QrCode,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type {
  AttendanceRecord,
  DayMenu,
  MessPlan,
  StudentProfile,
} from '../types';
import { getDayMenu } from '../data/mockData';
import {
  formatBillingPeriodRange,
  type ResolvedStudentBilling,
} from '../lib/billingUtils';
import {
  DEMO_TODAY_ISO,
  formatCurrencyINR,
  formatFullDate,
  formatShortDate,
  getActualTodayIso,
  getGreeting,
} from '../lib/dateUtils';
import { formatIncludedMeals } from '../lib/planUtils';
import { AttendanceCalendar } from '../components/attendance/AttendanceCalendar';
import { MealCards } from '../components/meals/MealCards';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { StatusBadge } from '../components/ui/StatusBadge';

interface HomeDashboardProps {
  student: StudentProfile;
  assignedPlan?: MessPlan | null;
  billing: ResolvedStudentBilling;
  attendanceMap: Record<string, AttendanceRecord>;
  selectedDate: string;
  calendarYear: number;
  calendarMonthIndex: number;
  onSelectDate: (isoDate: string) => void;
  onChangeMonth: (delta: number) => void;
  onOpenQrModal: () => void;
  onGoToMeals: (date?: string) => void;
  onGoToAttendance: () => void;
  onGoToFees?: () => void;
  onGoToProfile: () => void;
  resolveMenu?: (isoDate: string) => DayMenu;
}

export function HomeDashboard({
  student,
  assignedPlan,
  billing,
  attendanceMap,
  selectedDate,
  calendarYear,
  calendarMonthIndex,
  onSelectDate,
  onChangeMonth,
  onOpenQrModal,
  onGoToMeals,
  onGoToAttendance,
  onGoToFees,
  onGoToProfile,
  resolveMenu = getDayMenu,
}: HomeDashboardProps) {
  const firstName = student.name.split(' ')[0] || student.name;
  const greeting = getGreeting();
  const actualTodayIso = getActualTodayIso();
  const selectedDayMenu = resolveMenu(selectedDate);
  const selectedAttendance = attendanceMap[selectedDate];
  const isTodaySelected = selectedDate === DEMO_TODAY_ISO;

  // Dynamic rolling 30-day cycle visualization calculated from actual current date
  const totalCycleDays = billing.totalCycleDays;
  const daysRemaining = billing.daysRemaining;
  const elapsedDays = billing.elapsedDays;
  const progressPercent =
    billing.activationState === 'active'
      ? Math.min(
          100,
          Math.max(5, Math.round((elapsedDays / totalCycleDays) * 100))
        )
      : 0;

  const paymentBadgeVariant =
    billing.overallStatus === 'Paid'
      ? 'success'
      : billing.overallStatus === 'Overdue'
        ? 'error'
        : billing.overallStatus === 'Partial' || billing.overallStatus === 'Pending'
          ? 'warning'
          : 'sage';

  return (
    <div className="space-y-6">
      {/* Personalized Greeting Header */}
      <section className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[#6B756E]">
            {formatFullDate(actualTodayIso)}
          </p>
          <h2 className="mt-1 text-2xl font-bold text-[#202923] sm:text-[28px]">
            {greeting}, {firstName}
          </h2>
          <p className="mt-0.5 text-sm text-[#5E6761]">
            {student.hostel} · {student.roomNumber} · ID {student.id}
          </p>
        </div>

        <button
          type="button"
          onClick={onGoToProfile}
          className="hidden sm:flex items-center gap-3 rounded-2xl border border-[#E8EBE5] bg-white px-3.5 py-2 text-left transition-colors hover:border-[#C5DDD1] hover:bg-[#FAFBF7] cursor-pointer"
        >
          <Avatar name={student.name} src={student.avatarUrl} size="md" />
          <div>
            <p className="text-sm font-semibold text-[#202923]">{student.name}</p>
            <p className="text-xs text-[#6B756E]">{student.mealPreference} Plan</p>
          </div>
        </button>
      </section>

      {/* Top Hero Row: Forest-Green Mess Plan Card + Prominent QR Meal Pass */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-6">
        {/* 1. Forest-Green Mess Plan Card */}
        <div className="lg:col-span-7 rounded-2xl bg-[#173F35] p-5 sm:p-6 text-white shadow-[0_6px_20px_rgba(18,53,45,0.14)] flex flex-col justify-between relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-white/5"
          />
          {assignedPlan && billing.isPaused && billing.pauseInfo ? (
            <div className="relative z-10 flex flex-col justify-between h-full space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FDF4E3] px-3 py-1 text-xs font-semibold text-[#9A5B13]">
                      <PauseCircle size={13} aria-hidden="true" />
                      Mess Paused
                    </span>
                    <StatusBadge
                      variant={paymentBadgeVariant === 'error' ? 'warning' : paymentBadgeVariant}
                      dot
                    >
                      Payment: {billing.overallStatus}
                    </StatusBadge>
                  </div>
                  <h3 className="mt-3 text-xl font-bold text-white sm:text-2xl">
                    {assignedPlan.name}
                  </h3>
                  <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#F5E6C8]">
                    Your mess subscription is temporarily paused. Please contact
                    the admin when you are ready to resume.
                  </p>
                </div>

                <div className="rounded-2xl bg-[#12352D] px-4 py-3 text-right ring-1 ring-[#F0D7A7]/35">
                  <p className="text-2xl font-bold leading-none text-[#F7DDA8] sm:text-3xl tabular-nums">
                    {billing.pauseInfo.frozenRemainingDays}
                  </p>
                  <p className="mt-1 text-[11px] font-medium uppercase tracking-wide text-[#C9D6C3]">
                    Days Frozen
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 rounded-xl bg-[#12352D]/80 px-3.5 py-3 text-xs ring-1 ring-white/10">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-[#A8B9A0]">
                    Pause Date
                  </p>
                  <p className="mt-0.5 font-semibold text-white">
                    {formatShortDate(billing.pauseInfo.pauseEffectiveDate)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-[#A8B9A0]">
                    Previous Billing Period
                  </p>
                  <p className="mt-0.5 font-semibold text-white">
                    {billing.currentPeriod
                      ? formatBillingPeriodRange(
                          billing.currentPeriod.period.startDate,
                          billing.pauseInfo.previousCycleEndDate ??
                            billing.currentPeriod.period.endDate
                        )
                      : billing.pauseInfo.previousCycleEndDate
                        ? `Ended ${formatShortDate(
                            billing.pauseInfo.previousCycleEndDate
                          )}`
                        : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-[#A8B9A0]">
                    Subscription Status
                  </p>
                  <p className="mt-0.5 font-semibold text-[#F7DDA8]">
                    Frozen ({billing.pauseInfo.frozenRemainingDays}d preserved)
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#C9D6C3]">
                <span>
                  {formatIncludedMeals(assignedPlan.includedMeals)} ·{' '}
                  {student.mealPreference}
                </span>
                {onGoToFees && (
                  <button
                    type="button"
                    onClick={onGoToFees}
                    className="inline-flex items-center gap-1 rounded-lg bg-white/12 px-2.5 py-1 text-xs font-semibold text-white hover:bg-white/20 cursor-pointer"
                  >
                    <CreditCard size={12} aria-hidden="true" />
                    <span>View Billing Details</span>
                  </button>
                )}
              </div>
            </div>
          ) : assignedPlan && billing.activationState === 'active' && billing.currentPeriod ? (
            <>
              <div className="relative z-10 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-2.5 py-1 text-xs font-medium text-[#DCE5D8] ring-1 ring-white/15">
                      <Sparkles size={12} aria-hidden="true" />
                      {assignedPlan.isActive ? 'Active 30-Day Mess Plan' : 'Assigned Plan (Inactive)'}
                    </span>
                    <StatusBadge variant={paymentBadgeVariant} dot>
                      Payment: {billing.overallStatus}
                    </StatusBadge>
                  </div>
                  <h3 className="mt-3 text-xl font-bold text-white sm:text-2xl">
                    {assignedPlan.name}
                  </h3>
                  <p className="mt-1 text-xs sm:text-sm text-[#C9D6C3]">
                    {formatCurrencyINR(assignedPlan.monthlyPrice)} / 30 days · Cycle:{' '}
                    {formatBillingPeriodRange(
                      billing.currentPeriod.period.startDate,
                      billing.currentPeriod.period.endDate
                    )}
                  </p>
                </div>

                <div className="rounded-2xl bg-[#12352D] px-4 py-3 text-right ring-1 ring-white/12">
                  <p className="text-2xl font-bold leading-none text-white sm:text-3xl tabular-nums">
                    {daysRemaining}
                  </p>
                  <p className="mt-1 text-[11px] font-medium uppercase tracking-wide text-[#A8B9A0]">
                    Days Left
                  </p>
                </div>
              </div>

              <div className="relative z-10 mt-5 space-y-3">
                {/* Explicit Individual Billing Schedule Dates */}
                <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#12352D]/70 px-3 py-2.5 text-xs ring-1 ring-white/10">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-[#A8B9A0]">
                      Cycle Start
                    </p>
                    <p className="mt-0.5 font-semibold text-white">
                      {formatShortDate(billing.currentPeriod.period.startDate)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-[#A8B9A0]">
                      Cycle End
                    </p>
                    <p className="mt-0.5 font-semibold text-white">
                      {formatShortDate(billing.currentPeriod.period.endDate)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-[#A8B9A0]">
                      Next Renewal
                    </p>
                    <p className="mt-0.5 font-semibold text-[#D5E1CD]">
                      {billing.nextRenewalDate
                        ? formatShortDate(billing.nextRenewalDate)
                        : '—'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs text-[#C9D6C3] mr-1">Included:</span>
                  {(['breakfast', 'lunch', 'dinner'] as const).map((mealKey) => {
                    const included = assignedPlan.includedMeals.includes(mealKey);
                    const label =
                      mealKey.charAt(0).toUpperCase() + mealKey.slice(1);
                    return (
                      <span
                        key={mealKey}
                        className={`rounded-lg px-2.5 py-0.5 text-xs font-medium ${
                          included
                            ? 'bg-white/15 text-white ring-1 ring-white/20'
                            : 'bg-[#12352D]/60 text-[#8EA397] line-through'
                        }`}
                      >
                        {label}
                      </span>
                    );
                  })}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-[#DCE5D8]">
                    <span>30-day rolling cycle progress</span>
                    <span className="font-semibold text-white">
                      Day {elapsedDays} / {totalCycleDays}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#12352D]">
                    <div
                      className="h-full rounded-full bg-[#A8B9A0] transition-all duration-300"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>

                <div className="pt-0.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#C9D6C3]">
                  <span>
                    {formatIncludedMeals(assignedPlan.includedMeals)} · {student.mealPreference}
                  </span>
                  {onGoToFees && (
                    <button
                      type="button"
                      onClick={onGoToFees}
                      className="inline-flex items-center gap-1 rounded-lg bg-white/12 px-2.5 py-1 text-xs font-semibold text-white hover:bg-white/20 cursor-pointer"
                    >
                      <CreditCard size={12} aria-hidden="true" />
                      <span>View Fees &amp; Billing</span>
                    </button>
                  )}
                </div>
              </div>
            </>
          ) : assignedPlan && billing.activationState === 'not-started' ? (
            <div className="relative z-10 flex flex-col justify-between h-full space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-2.5 py-1 text-xs font-medium text-[#DCE5D8] ring-1 ring-white/15">
                    Service Scheduled · {billing.overallStatus}
                  </span>
                  <h3 className="mt-3 text-xl font-bold text-white sm:text-2xl">
                    {assignedPlan.name}
                  </h3>
                  <p className="mt-1 text-xs sm:text-sm leading-relaxed text-[#C9D6C3]">
                    Your approved mess service starts on{' '}
                    <span className="font-semibold text-white">
                      {formatShortDate(billing.serviceStartDate ?? '')}
                    </span>
                    . Your billing period will become active on that date.
                  </p>
                </div>

                <div className="rounded-2xl bg-[#12352D] px-4 py-3 text-right ring-1 ring-white/12">
                  <p className="text-2xl font-bold leading-none text-white sm:text-3xl tabular-nums">
                    {billing.daysUntilServiceStart}d
                  </p>
                  <p className="mt-1 text-[11px] font-medium uppercase tracking-wide text-[#A8B9A0]">
                    Starts In
                  </p>
                </div>
              </div>

              {billing.scheduledPreviewCycle && (
                <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#12352D]/70 px-3 py-2.5 text-xs ring-1 ring-white/10">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-[#A8B9A0]">
                      1st Cycle Start
                    </p>
                    <p className="mt-0.5 font-semibold text-white">
                      {formatShortDate(billing.scheduledPreviewCycle.startDate)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-[#A8B9A0]">
                      1st Cycle End
                    </p>
                    <p className="mt-0.5 font-semibold text-white">
                      {formatShortDate(billing.scheduledPreviewCycle.endDate)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-[#A8B9A0]">
                      Next Renewal
                    </p>
                    <p className="mt-0.5 font-semibold text-[#D5E1CD]">
                      {formatShortDate(billing.scheduledPreviewCycle.nextRenewalDate)}
                    </p>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#A8B9A0]">
                <span>{formatIncludedMeals(assignedPlan.includedMeals)}</span>
                {onGoToFees && (
                  <button
                    type="button"
                    onClick={onGoToFees}
                    className="inline-flex items-center gap-1 rounded-lg bg-white/12 px-2.5 py-1 text-xs font-semibold text-white hover:bg-white/20 cursor-pointer"
                  >
                    <CreditCard size={12} aria-hidden="true" />
                    <span>View Billing Schedule</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="relative z-10 flex flex-col justify-between h-full space-y-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-2.5 py-1 text-xs font-medium text-[#F5D6A1] ring-1 ring-white/15">
                  Plan Not Assigned
                </span>
                <h3 className="mt-3 text-xl font-bold text-white sm:text-2xl">
                  Plan not assigned
                </h3>
                <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#C9D6C3]">
                  No active 30-day mess plan is currently assigned to your student account. Contact the mess administrator to set your meal plan and service start date.
                </p>
              </div>
              <p className="text-xs text-[#A8B9A0]">
                Preference: {student.mealPreference} · ID {student.id}
              </p>
            </div>
          )}
        </div>

        {/* 2. Prominent QR Meal Pass Card */}
        <Card className="lg:col-span-5 flex flex-col justify-between" padding="md">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <QrCode size={17} className="text-[#173F35]" aria-hidden="true" />
                <h3 className="text-base font-semibold text-[#202923]">
                  Meal QR Pass
                </h3>
              </div>
              <p className="mt-0.5 text-xs text-[#6B756E]">
                Show this QR code for meal attendance
              </p>
            </div>
            <StatusBadge
              variant={
                billing.isPaused
                  ? 'warning'
                  : billing.activationState === 'active' && assignedPlan?.isActive
                    ? 'sage'
                    : billing.activationState === 'not-started'
                      ? 'warning'
                      : 'neutral'
              }
            >
              {billing.isPaused
                ? 'Mess Paused'
                : billing.activationState === 'not-started' &&
                    billing.serviceStartDate
                  ? `Starts ${formatShortDate(billing.serviceStartDate)}`
                  : billing.activationState === 'active'
                    ? 'Active QR Pass'
                    : 'Inactive Pass'}
            </StatusBadge>
          </div>

          {billing.isPaused ? (
            <div className="my-4 flex items-center gap-3.5 rounded-2xl border border-[#F0D7A7] bg-[#FDF4E3]/70 p-4">
              <div className="relative flex h-24 w-24 shrink-0 flex-col items-center justify-center rounded-xl border border-[#F0D7A7] bg-white/80 text-center">
                <Lock size={22} className="text-[#9A5B13]" aria-hidden="true" />
                <span className="mt-1 text-[10px] font-bold uppercase tracking-wider text-[#9A5B13]">
                  QR Disabled
                </span>
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-sm font-semibold text-[#7D490D]">
                  Meal Pass Temporarily Paused
                </p>
                <p className="text-xs text-[#7D490D]/90 leading-relaxed">
                  Meal attendance scanning is disabled while your subscription
                  is paused ({billing.pauseInfo?.frozenRemainingDays ?? 0} days
                  frozen). Contact the mess admin to resume.
                </p>
              </div>
            </div>
          ) : (
            <div className="my-4 flex items-center gap-4 rounded-2xl border border-[#E8EBE5] bg-[#FAFBF7] p-3.5">
              <button
                type="button"
                onClick={onOpenQrModal}
                aria-label="Enlarge student meal QR code"
                className="shrink-0 rounded-xl border border-[#E8EBE5] bg-white p-2.5 shadow-2xs transition-transform hover:scale-[1.02] cursor-pointer"
              >
                <QRCodeSVG
                  value={student.qrPayload}
                  size={96}
                  bgColor="#FFFFFF"
                  fgColor="#12352D"
                  level="M"
                  marginSize={2}
                />
              </button>

              <div className="min-w-0 flex-1 space-y-1">
                <p className="truncate text-sm font-semibold text-[#202923]">
                  {student.name}
                </p>
                <p className="text-xs font-medium text-[#173F35] tabular-nums">
                  ID: {student.id}
                </p>
                <p className="text-[11px] leading-snug text-[#6B756E]">
                  Present at breakfast, lunch, or dinner counter scan.
                </p>
              </div>
            </div>
          )}

          <Button
            variant={billing.isPaused ? 'outline' : 'secondary'}
            fullWidth
            onClick={onOpenQrModal}
            leftIcon={billing.isPaused ? <PauseCircle size={15} /> : <Maximize2 size={15} />}
          >
            {billing.isPaused ? 'View Pause Status Details' : 'Enlarge QR Code'}
          </Button>
        </Card>
      </section>

      {/* Main Content Split: Monthly Attendance Overview + Selected Day Meals */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* 3. Monthly Attendance Calendar Overview */}
        <Card className="lg:col-span-6 xl:col-span-5" padding="md">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-[#202923]">
                Monthly Attendance
              </h3>
              <p className="text-xs text-[#6B756E]">
                Select any date to inspect that day’s meals
              </p>
            </div>
            <button
              type="button"
              onClick={onGoToAttendance}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#173F35] hover:underline cursor-pointer"
            >
              <span>Full View</span>
              <ArrowRight size={13} aria-hidden="true" />
            </button>
          </div>

          <AttendanceCalendar
            year={calendarYear}
            monthIndex={calendarMonthIndex}
            selectedDate={selectedDate}
            attendanceMap={attendanceMap}
            onSelectDate={onSelectDate}
            onChangeMonth={onChangeMonth}
            compact
          />
        </Card>

        {/* 4. Selected Day Meals */}
        <div className="lg:col-span-6 xl:col-span-7 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-semibold text-[#202923] sm:text-lg">
                  {isTodaySelected ? "Today’s Meals" : 'Selected Day Meals'}
                </h3>
                {selectedAttendance?.status === 'attended' && (
                  <StatusBadge variant="success">
                    <CheckCircle2 size={12} aria-hidden="true" />
                    Attended
                  </StatusBadge>
                )}
              </div>
              <p className="text-xs sm:text-sm text-[#6B756E]">
                {formatFullDate(selectedDate)}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {!isTodaySelected && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onSelectDate(DEMO_TODAY_ISO)}
                >
                  Jump to Today
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onGoToMeals(selectedDate)}
                rightIcon={<ArrowRight size={14} />}
              >
                Meals Page
              </Button>
            </div>
          </div>

          {selectedDayMenu.status === 'available' ? (
            <MealCards
              meals={selectedDayMenu.meals}
              attendanceRecord={selectedAttendance}
              layout="stack"
            />
          ) : (
            <Card padding="lg">
              <EmptyState
                icon={<CalendarDays size={22} />}
                title={
                  selectedDayMenu.status === 'unpublished'
                    ? 'Menu Not Yet Published'
                    : 'No Meals Listed for This Date'
                }
                description={
                  selectedDayMenu.statusNote ??
                  'Check back later or select another published date.'
                }
                action={
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onSelectDate(DEMO_TODAY_ISO)}
                  >
                    View Today’s Menu
                  </Button>
                }
              />
            </Card>
          )}
        </div>
      </section>

      {/* Subtle Demo Transparency Note */}
      <div className="flex items-center gap-2 rounded-xl border border-[#E8EBE5] bg-white/70 px-3.5 py-2.5 text-xs text-[#6B756E]">
        <ShieldCheck size={15} className="shrink-0 text-[#173F35]" aria-hidden="true" />
        <span>
          Sample demonstration profile and meal records shown. Unrecorded and future dates remain neutral.
        </span>
      </div>
    </div>
  );
}
