import { CheckCircle2, Clock, MoonStar, Sunrise, UtensilsCrossed } from 'lucide-react';
import type { AttendanceRecord, MealSlot, MealSlotType } from '../../types';

interface MealCardsProps {
  meals: MealSlot[];
  attendanceRecord?: AttendanceRecord;
  layout?: 'stack' | 'grid';
}

const MEAL_VISUALS: Record<
  MealSlotType,
  {
    icon: typeof Sunrise;
    iconBg: string;
    iconColor: string;
    accentBorder: string;
  }
> = {
  Breakfast: {
    icon: Sunrise,
    iconBg: 'bg-[#FDF4E3]',
    iconColor: 'text-[#9A5B13]',
    accentBorder: 'border-l-[#D4A04C]',
  },
  Lunch: {
    icon: UtensilsCrossed,
    iconBg: 'bg-[#EEF3EB]',
    iconColor: 'text-[#173F35]',
    accentBorder: 'border-l-[#173F35]',
  },
  Dinner: {
    icon: MoonStar,
    iconBg: 'bg-[#EDF1EE]',
    iconColor: 'text-[#2C4B42]',
    accentBorder: 'border-l-[#6B8778]',
  },
};

export function MealCards({
  meals,
  attendanceRecord,
  layout = 'stack',
}: MealCardsProps) {
  const containerClass =
    layout === 'grid'
      ? 'grid grid-cols-1 gap-4 md:grid-cols-3'
      : 'grid grid-cols-1 gap-3';

  return (
    <div className={containerClass}>
      {meals.map((meal) => {
        const visual = MEAL_VISUALS[meal.type];
        const Icon = visual.icon;
        const recordedEntry = attendanceRecord?.meals?.find(
          (m) => m.slot === meal.type && m.recorded
        );

        return (
          <article
            key={meal.type}
            className={`rounded-2xl border border-[#E8EBE5] border-l-4 ${visual.accentBorder} bg-white p-4 sm:p-5 shadow-[0_1px_2px_rgba(23,63,53,0.03)] transition-colors`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${visual.iconBg} ${visual.iconColor}`}
                >
                  <Icon size={20} strokeWidth={2} aria-hidden="true" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-semibold text-[#202923]">
                      {meal.title}
                    </h3>
                    {meal.highlightNote && (
                      <span className="rounded-full bg-[#EEF3EB] px-2 py-0.5 text-[11px] font-medium text-[#173F35]">
                        {meal.highlightNote}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-[#6B756E]">
                    <Clock size={12} aria-hidden="true" />
                    <span>{meal.timing}</span>
                  </p>
                </div>
              </div>

              {recordedEntry && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#C6E3D0] bg-[#EAF5EE] px-2.5 py-0.5 text-[11px] font-medium text-[#1D6B44] shrink-0">
                  <CheckCircle2 size={12} aria-hidden="true" />
                  <span>{recordedEntry.scannedAt ?? 'Recorded'}</span>
                </span>
              )}
            </div>

            <div className="mt-3.5 flex flex-wrap gap-1.5">
              {meal.items.map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center rounded-lg border border-[#E8EBE5] bg-[#FAFBF7] px-2.5 py-1 text-xs font-medium text-[#202923]"
                >
                  {item}
                </span>
              ))}
            </div>
          </article>
        );
      })}
    </div>
  );
}
