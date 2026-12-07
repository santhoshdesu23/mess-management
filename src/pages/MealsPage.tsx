import {
  CalendarClock,
  CalendarOff,
  ChevronLeft,
  ChevronRight,
  Info,
  Utensils,
} from 'lucide-react';
import { getDayMenu } from '../data/mockData';
import {
  addDays,
  DEMO_TODAY_ISO,
  formatCompactDay,
  formatFullDate,
} from '../lib/dateUtils';
import type { AttendanceRecord, DayMenu, MealPreference } from '../types';
import { MealCards } from '../components/meals/MealCards';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { StatusBadge } from '../components/ui/StatusBadge';

interface MealsPageProps {
  selectedDate: string;
  mealPreference: MealPreference;
  attendanceMap: Record<string, AttendanceRecord>;
  onSelectDate: (isoDate: string) => void;
  resolveMenu?: (isoDate: string) => DayMenu;
}

// Fixed showcase strip spanning Today (Dec 13) plus published, no-menu (Dec 19), and unpublished (Dec 20) dates
const QUICK_STRIP_DATES = Array.from({ length: 10 }, (_, idx) =>
  addDays('2026-12-11', idx)
);

export function MealsPage({
  selectedDate,
  mealPreference,
  attendanceMap,
  onSelectDate,
  resolveMenu = getDayMenu,
}: MealsPageProps) {
  const dayMenu = resolveMenu(selectedDate);
  const attendanceRecord = attendanceMap[selectedDate];
  const isToday = selectedDate === DEMO_TODAY_ISO;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold text-[#202923]">Daily Mess Menu</h2>
            <StatusBadge variant="sage">{mealPreference}</StatusBadge>
          </div>
          <p className="mt-1 text-sm text-[#6B756E]">
            Browse Breakfast, Lunch, and Dinner menus across dates.
          </p>
        </div>

        {/* Date Picker & Quick Demo States */}
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="meals-date-picker" className="sr-only">
            Choose menu date
          </label>
          <input
            id="meals-date-picker"
            type="date"
            value={selectedDate}
            onChange={(e) => {
              if (e.target.value) onSelectDate(e.target.value);
            }}
            className="h-10 rounded-xl border border-[#DCE1D7] bg-white px-3 text-sm font-medium text-[#202923] focus:border-[#173F35] focus:outline-none focus:ring-2 focus:ring-[#173F35]/15"
          />
          {!isToday && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onSelectDate(DEMO_TODAY_ISO)}
            >
              Today
            </Button>
          )}
        </div>
      </section>

      {/* Date Navigation & Horizontal Week Strip */}
      <Card padding="sm" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onSelectDate(addDays(selectedDate, -1))}
            aria-label="Previous day menu"
            className="inline-flex h-10 items-center gap-1 rounded-xl border border-[#E8EBE5] bg-[#FAFBF7] px-3 text-xs font-semibold text-[#202923] hover:bg-[#EEF3EB] hover:text-[#173F35] cursor-pointer"
          >
            <ChevronLeft size={16} />
            <span className="hidden sm:inline">Previous Day</span>
          </button>

          <div className="text-center min-w-0">
            <p className="truncate text-sm font-semibold text-[#202923] sm:text-base">
              {formatFullDate(selectedDate)}
            </p>
            <div className="mt-1 flex items-center justify-center gap-2">
              {isToday && <StatusBadge variant="forest">Today</StatusBadge>}
              {dayMenu.status === 'available' && (
                <StatusBadge variant="success">Menu Published</StatusBadge>
              )}
              {dayMenu.status === 'unpublished' && (
                <StatusBadge variant="warning">Not Yet Published</StatusBadge>
              )}
              {dayMenu.status === 'no-menu' && (
                <StatusBadge variant="neutral">No Meals Listed</StatusBadge>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSelectDate(addDays(selectedDate, 1))}
            aria-label="Next day menu"
            className="inline-flex h-10 items-center gap-1 rounded-xl border border-[#E8EBE5] bg-[#FAFBF7] px-3 text-xs font-semibold text-[#202923] hover:bg-[#EEF3EB] hover:text-[#173F35] cursor-pointer"
          >
            <span className="hidden sm:inline">Next Day</span>
            <ChevronRight size={16} />
          </button>
        </div>

        {/* Scrollable Date Strip */}
        <div
          className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-1 pb-0.5"
          role="tablist"
          aria-label="Quick meal dates"
        >
          {QUICK_STRIP_DATES.map((iso) => {
            const { weekday, dayNum, monthShort } = formatCompactDay(iso);
            const active = iso === selectedDate;
            const info = getDayMenu(iso);
            const dateIsToday = iso === DEMO_TODAY_ISO;

            return (
              <button
                key={iso}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectDate(iso)}
                className={`flex min-w-[66px] shrink-0 flex-col items-center rounded-xl border px-2.5 py-2 transition-all cursor-pointer ${
                  active
                    ? 'border-[#173F35] bg-[#173F35] text-white shadow-xs'
                    : 'border-[#E8EBE5] bg-[#FAFBF7] text-[#202923] hover:border-[#A8B9A0] hover:bg-white'
                }`}
              >
                <span
                  className={`text-[10px] font-semibold uppercase ${
                    active ? 'text-[#C9D6C3]' : 'text-[#6B756E]'
                  }`}
                >
                  {dateIsToday ? 'Today' : weekday}
                </span>
                <span className="mt-0.5 text-base font-bold leading-tight tabular-nums">
                  {dayNum}
                </span>
                <span
                  className={`text-[10px] ${
                    active ? 'text-[#DCE5D8]' : 'text-[#777F79]'
                  }`}
                >
                  {monthShort}
                </span>
                <span
                  aria-hidden="true"
                  className={`mt-1 h-1.5 w-1.5 rounded-full ${
                    info.status === 'available'
                      ? active
                        ? 'bg-[#A8B9A0]'
                        : 'bg-[#1D6B44]'
                      : info.status === 'unpublished'
                        ? 'bg-[#D4A04C]'
                        : 'bg-[#B7BEB8]'
                  }`}
                />
              </button>
            );
          })}
        </div>

        {/* Helpful Prototype State Shortcuts */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E8EBE5] pt-2.5 text-xs text-[#6B756E]">
          <span className="flex items-center gap-1.5">
            <Info size={13} className="text-[#173F35] shrink-0" aria-hidden="true" />
            <span>Preview menu states:</span>
          </span>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => onSelectDate(DEMO_TODAY_ISO)}
              className="rounded-lg border border-[#E8EBE5] bg-white px-2.5 py-1 font-medium text-[#173F35] hover:bg-[#EEF3EB] cursor-pointer"
            >
              Available (Dec 13)
            </button>
            <button
              type="button"
              onClick={() => onSelectDate('2026-12-19')}
              className="rounded-lg border border-[#E8EBE5] bg-white px-2.5 py-1 font-medium text-[#5E6761] hover:bg-[#F2F4EF] cursor-pointer"
            >
              No Menu (Dec 19)
            </button>
            <button
              type="button"
              onClick={() => onSelectDate('2026-12-20')}
              className="rounded-lg border border-[#E8EBE5] bg-white px-2.5 py-1 font-medium text-[#9A5B13] hover:bg-[#FDF4E3] cursor-pointer"
            >
              Not Published (Dec 20)
            </button>
          </div>
        </div>
      </Card>

      {/* Meal Sections OR State Views */}
      {dayMenu.status === 'available' && (
        <section aria-label="Meals for selected date" className="space-y-4">
          <MealCards
            meals={dayMenu.meals}
            attendanceRecord={attendanceRecord}
            layout="grid"
          />

          {/* Standard Dining Timings Summary */}
          <Card padding="sm" className="bg-[#FAFBF7]">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs text-[#5E6761]">
              <div className="flex items-center gap-2 font-medium text-[#202923]">
                <Utensils size={14} className="text-[#173F35]" aria-hidden="true" />
                <span>Standard Hostel Dining Hall Hours</span>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                <span>Breakfast: 7:30 – 9:30 AM</span>
                <span>Lunch: 12:30 – 2:30 PM</span>
                <span>Dinner: 7:30 – 9:30 PM</span>
              </div>
            </div>
          </Card>
        </section>
      )}

      {dayMenu.status === 'unpublished' && (
        <Card padding="lg">
          <EmptyState
            icon={<CalendarClock size={24} />}
            title="Menu Not Yet Published"
            description={
              dayMenu.statusNote ??
              'The menu for this upcoming date has not been finalized by the mess committee yet.'
            }
            action={
              <Button
                variant="primary"
                onClick={() => onSelectDate(DEMO_TODAY_ISO)}
              >
                Return to Today’s Menu
              </Button>
            }
          />
        </Card>
      )}

      {dayMenu.status === 'no-menu' && (
        <Card padding="lg">
          <EmptyState
            icon={<CalendarOff size={24} />}
            title="No Meals Listed for Selected Date"
            description={
              dayMenu.statusNote ??
              'No mess meal service is scheduled on this date.'
            }
            action={
              <Button
                variant="secondary"
                onClick={() => onSelectDate(DEMO_TODAY_ISO)}
              >
                Check Today’s Meals
              </Button>
            }
          />
        </Card>
      )}
    </div>
  );
}
