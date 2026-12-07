import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { AttendanceRecord } from '../../types';
import {
  DEMO_TODAY_ISO,
  formatMonthYear,
  getMonthDaysGrid,
} from '../../lib/dateUtils';

interface AttendanceCalendarProps {
  year: number;
  monthIndex: number;
  selectedDate: string;
  attendanceMap: Record<string, AttendanceRecord>;
  onSelectDate: (isoDate: string) => void;
  onChangeMonth?: (delta: number) => void;
  compact?: boolean;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function AttendanceCalendar({
  year,
  monthIndex,
  selectedDate,
  attendanceMap,
  onSelectDate,
  onChangeMonth,
  compact = false,
}: AttendanceCalendarProps) {
  const cells = getMonthDaysGrid(year, monthIndex);

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-[#202923] sm:text-base">
          {formatMonthYear(year, monthIndex)}
        </h3>
        {onChangeMonth && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onChangeMonth(-1)}
              aria-label="Previous month"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E8EBE5] bg-white text-[#414B44] transition-colors hover:bg-[#F2F4EF] hover:text-[#173F35] cursor-pointer"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              onClick={() => onChangeMonth(1)}
              aria-label="Next month"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E8EBE5] bg-white text-[#414B44] transition-colors hover:bg-[#F2F4EF] hover:text-[#173F35] cursor-pointer"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>

      {/* Weekday Labels */}
      <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
        {WEEKDAYS.map((wd) => (
          <div
            key={wd}
            className="py-1 text-[11px] font-semibold uppercase tracking-wide text-[#777F79]"
          >
            {wd}
          </div>
        ))}
      </div>

      {/* Days Grid */}
      <div className="grid grid-cols-7 gap-1 sm:gap-1.5" role="grid" aria-label={formatMonthYear(year, monthIndex)}>
        {cells.map((iso, index) => {
          if (!iso) {
            return <div key={`empty-${index}`} className={compact ? 'h-10' : 'h-12 sm:h-14'} />;
          }

          const dayNum = Number(iso.split('-')[2]);
          const record = attendanceMap[iso];
          const status = record?.status ?? 'unrecorded';
          const isSelected = iso === selectedDate;
          const isToday = iso === DEMO_TODAY_ISO;
          const isFuture = iso > DEMO_TODAY_ISO;

          // Strictly neutral appearance for future or unrecorded days;
          // Forest/sage treatment for attended days. Never red, never absent.
          let cellStyles =
            'bg-[#FAFBF7] text-[#5E6761] border-[#E8EBE5] hover:border-[#A8B9A0] hover:bg-[#F2F4EF]';

          if (status === 'attended') {
            cellStyles =
              'bg-[#E5EFEA] text-[#173F35] border-[#C5DDD1] font-semibold hover:bg-[#D7E7DF]';
          } else if (isFuture) {
            cellStyles =
              'bg-white text-[#8E9690] border-[#EFEFE8] hover:border-[#D5DBD0] hover:bg-[#FAFBF7]';
          }

          if (isSelected) {
            cellStyles =
              'bg-[#173F35] text-white border-[#173F35] ring-2 ring-[#173F35]/25 font-bold';
          }

          const recordedMealCount =
            record?.meals?.filter((m) => m.recorded).length ?? 0;

          return (
            <button
              key={iso}
              type="button"
              onClick={() => onSelectDate(iso)}
              aria-pressed={isSelected}
              aria-label={`${iso}${
                status === 'attended' ? ', attended' : ', unrecorded'
              }${isToday ? ', today' : ''}`}
              className={`relative flex flex-col items-center justify-center rounded-xl border transition-all cursor-pointer ${
                compact ? 'h-10 sm:h-11 text-xs' : 'h-12 sm:h-14 text-xs sm:text-sm'
              } ${cellStyles}`}
            >
              <span>{dayNum}</span>

              {/* Subtle status dot/indicators */}
              {!compact && status === 'attended' && (
                <div className="mt-1 flex items-center gap-0.5" aria-hidden="true">
                  {Array.from({ length: Math.min(3, Math.max(1, recordedMealCount)) }).map(
                    (_, dotIdx) => (
                      <span
                        key={dotIdx}
                        className={`h-1 w-1 rounded-full ${
                          isSelected ? 'bg-[#A8B9A0]' : 'bg-[#173F35]'
                        }`}
                      />
                    )
                  )}
                </div>
              )}

              {compact && status === 'attended' && (
                <span
                  aria-hidden="true"
                  className={`mt-0.5 h-1 w-1 rounded-full ${
                    isSelected ? 'bg-white' : 'bg-[#173F35]'
                  }`}
                />
              )}

              {isToday && (
                <span
                  aria-hidden="true"
                  title="Today"
                  className={`absolute top-1 right-1 h-1.5 w-1.5 rounded-full ${
                    isSelected ? 'bg-[#A8B9A0]' : 'bg-[#173F35]'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Legend — Strictly Attended & Neutral/Unrecorded (never Absent) */}
      <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#E8EBE5] pt-3 text-xs text-[#5E6761]">
        <span className="inline-flex items-center gap-1.5">
          <span
            className="h-3 w-3 rounded-sm border border-[#C5DDD1] bg-[#E5EFEA]"
            aria-hidden="true"
          />
          <span>Attended</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="h-3 w-3 rounded-sm border border-[#E8EBE5] bg-white"
            aria-hidden="true"
          />
          <span>Unrecorded / Upcoming</span>
        </span>
      </div>
    </div>
  );
}
