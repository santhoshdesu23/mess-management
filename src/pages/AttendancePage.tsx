import {
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Info,
  ShieldCheck,
} from 'lucide-react';
import { useMemo } from 'react';
import type { AttendanceRecord, MealSlotType } from '../types';
import {
  DEMO_TODAY_ISO,
  formatFullDate,
  formatMonthYear,
} from '../lib/dateUtils';
import { AttendanceCalendar } from '../components/attendance/AttendanceCalendar';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { StatusBadge } from '../components/ui/StatusBadge';
import { MoreBackBar } from './more/MoreBackBar';

interface AttendancePageProps {
  year: number;
  monthIndex: number;
  selectedDate: string;
  attendanceMap: Record<string, AttendanceRecord>;
  onSelectDate: (isoDate: string) => void;
  onChangeMonth: (delta: number) => void;
  onResetToCurrentMonth: () => void;
  onBack?: () => void;
}

const MEAL_ORDER: MealSlotType[] = ['Breakfast', 'Lunch', 'Dinner'];

export function AttendancePage({
  year,
  monthIndex,
  selectedDate,
  attendanceMap,
  onSelectDate,
  onChangeMonth,
  onResetToCurrentMonth,
  onBack,
}: AttendancePageProps) {
  const monthPrefix = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
  const isCurrentMonth = year === 2026 && monthIndex === 11;

  // Strictly positive/neutral recorded summaries — NEVER compute or display absent-day counts
  const summary = useMemo(() => {
    let attendedDays = 0;
    let mealsLogged = 0;

    Object.values(attendanceMap).forEach((rec) => {
      if (!rec.date.startsWith(monthPrefix)) return;
      if (rec.status === 'attended') {
        attendedDays += 1;
        mealsLogged += rec.meals?.filter((m) => m.recorded).length ?? 0;
      }
    });

    return { attendedDays, mealsLogged };
  }, [attendanceMap, monthPrefix]);

  const selectedRecord = attendanceMap[selectedDate];
  const isFutureDate = selectedDate > DEMO_TODAY_ISO;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      {onBack ? (
        <MoreBackBar
          title="Meal Attendance"
          subtitle="Review your monthly dining attendance and scanned meal check-ins."
          onBack={onBack}
          action={
            !isCurrentMonth ? (
              <Button variant="secondary" size="sm" onClick={onResetToCurrentMonth}>
                Back to December 2026
              </Button>
            ) : undefined
          }
        />
      ) : (
        <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold text-[#202923]">Meal Attendance</h2>
            <p className="mt-1 text-sm text-[#6B756E]">
              Review your monthly dining attendance and scanned meal check-ins.
            </p>
          </div>
          {!isCurrentMonth && (
            <Button variant="secondary" size="sm" onClick={onResetToCurrentMonth}>
              Back to December 2026
            </Button>
          )}
        </section>
      )}

      {/* Positive Attendance Summary Strip (Zero Absent-Days Counts) */}
      <section
        aria-label="Monthly attendance summary"
        className="grid grid-cols-2 gap-3 sm:gap-4"
      >
        <Card padding="sm" className="bg-white">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#6B756E]">
              Attended Days
            </span>
            <CalendarCheck2
              size={16}
              className="hidden sm:block text-[#173F35]"
              aria-hidden="true"
            />
          </div>
          <p className="mt-1.5 text-2xl font-bold text-[#173F35] tabular-nums">
            {summary.attendedDays}
          </p>
          <p className="mt-0.5 text-[11px] text-[#6B756E] truncate">
            {formatMonthYear(year, monthIndex)}
          </p>
        </Card>

        <Card padding="sm" className="bg-white">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#6B756E]">
              Meals Logged
            </span>
            <CheckCircle2
              size={16}
              className="hidden sm:block text-[#1D6B44]"
              aria-hidden="true"
            />
          </div>
          <p className="mt-1.5 text-2xl font-bold text-[#202923] tabular-nums">
            {summary.mealsLogged}
          </p>
          <p className="mt-0.5 text-[11px] text-[#6B756E] truncate">
            QR scans recorded
          </p>
        </Card>
      </section>

      {/* Main Split: Calendar + Selected Date Breakdown */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7" padding="md">
          <AttendanceCalendar
            year={year}
            monthIndex={monthIndex}
            selectedDate={selectedDate}
            attendanceMap={attendanceMap}
            onSelectDate={onSelectDate}
            onChangeMonth={onChangeMonth}
          />
        </Card>

        <div className="lg:col-span-5 space-y-4">
          <Card padding="md">
            <div className="flex items-start justify-between gap-3 border-b border-[#E8EBE5] pb-3.5">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-[#6B756E]">
                  Selected Date Details
                </p>
                <h3 className="mt-0.5 text-base font-semibold text-[#202923]">
                  {formatFullDate(selectedDate)}
                </h3>
              </div>

              {selectedRecord?.status === 'attended' && (
                <StatusBadge variant="success" dot>
                  Attended
                </StatusBadge>
              )}
              {!selectedRecord && (
                <StatusBadge variant="neutral">
                  {isFutureDate ? 'Upcoming' : 'No Record'}
                </StatusBadge>
              )}
            </div>

            {/* Attended Meal Breakdown */}
            {selectedRecord?.status === 'attended' && (
              <div className="mt-4 space-y-2.5">
                {MEAL_ORDER.map((slot) => {
                  const mealEntry = selectedRecord.meals?.find(
                    (m) => m.slot === slot
                  );
                  const recorded = Boolean(mealEntry?.recorded);

                  return (
                    <div
                      key={slot}
                      className={`flex items-center justify-between rounded-xl border px-3.5 py-3 ${
                        recorded
                          ? 'border-[#C6E3D0] bg-[#EAF5EE]/60'
                          : 'border-[#E8EBE5] bg-[#FAFBF7]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        {recorded ? (
                          <CheckCircle2
                            size={17}
                            className="text-[#1D6B44] shrink-0"
                            aria-hidden="true"
                          />
                        ) : (
                          <Clock
                            size={17}
                            className="text-[#777F79] shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        <span className="text-sm font-medium text-[#202923]">
                          {slot}
                        </span>
                      </div>
                      <span
                        className={`text-xs font-medium ${
                          recorded ? 'text-[#1D6B44]' : 'text-[#6B756E]'
                        }`}
                      >
                        {recorded
                          ? `Scanned · ${mealEntry?.scannedAt ?? 'Recorded'}`
                          : selectedDate === DEMO_TODAY_ISO && slot === 'Dinner'
                            ? 'Scheduled later today'
                            : 'Not recorded'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Neutral Unrecorded / Future Date Explanation */}
            {!selectedRecord && (
              <div className="mt-4 rounded-2xl border border-[#E8EBE5] bg-[#FAFBF7] p-4 flex items-start gap-3">
                <Info
                  size={18}
                  className="mt-0.5 shrink-0 text-[#5E6761]"
                  aria-hidden="true"
                />
                <div className="text-xs leading-relaxed text-[#5E6761]">
                  <p className="font-semibold text-[#202923]">
                    {isFutureDate
                      ? 'Upcoming Date'
                      : 'No Attendance Scan Recorded'}
                  </p>
                  <p className="mt-1">
                    {isFutureDate
                      ? 'Attendance details will appear once your meal QR code is scanned on this date.'
                      : 'No QR check-in was logged on this date. Unrecorded days remain neutral.'}
                  </p>
                </div>
              </div>
            )}
          </Card>

          <Card padding="sm" className="bg-[#FAFBF7]">
            <div className="flex items-start gap-2.5 text-xs text-[#5E6761]">
              <ShieldCheck
                size={16}
                className="mt-0.5 shrink-0 text-[#173F35]"
                aria-hidden="true"
              />
              <p className="leading-relaxed">
                Attendance records reflect verified meal check-ins only. Unrecorded and future dates remain neutral.
              </p>
            </div>
          </Card>
        </div>
      </section>
    </div>
  );
}
