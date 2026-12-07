import {
  Check,
  ChevronLeft,
  ChevronRight,
  Edit2,
  Plus,
  Save,
  Send,
  Trash2,
  Utensils,
} from 'lucide-react';
import { useState } from 'react';
import type {
  AdminManagedMenu,
  AdminMenuState,
  MealSlot,
  MealSlotType,
} from '../../types';
import {
  addMonths,
  DEMO_TODAY_ISO,
  formatFullDate,
  formatMonthYear,
  getMonthDaysGrid,
} from '../../lib/dateUtils';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { StatusBadge } from '../../components/ui/StatusBadge';

interface MenuManagementPageProps {
  menusByDate: Record<string, AdminManagedMenu>;
  onSaveMenu: (date: string, meals: MealSlot[], status: 'Draft' | 'Published') => void;
}

const DEFAULT_SLOTS: MealSlot[] = [
  {
    type: 'Breakfast',
    title: 'Breakfast',
    timing: '7:30 AM – 9:30 AM',
    items: [],
  },
  {
    type: 'Lunch',
    title: 'Lunch',
    timing: '12:30 PM – 2:30 PM',
    items: [],
  },
  {
    type: 'Dinner',
    title: 'Dinner',
    timing: '7:30 PM – 9:30 PM',
    items: [],
  },
];

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function cloneDayMeals(
  menusByDate: Record<string, AdminManagedMenu>,
  iso: string
): MealSlot[] {
  const existing = menusByDate[iso];
  if (existing) {
    return existing.meals.map((m) => ({ ...m, items: [...m.items] }));
  }
  return DEFAULT_SLOTS.map((s) => ({ ...s, items: [] }));
}

export function MenuManagementPage({
  menusByDate,
  onSaveMenu,
}: MenuManagementPageProps) {
  const [calendarMonth, setCalendarMonth] = useState({
    year: 2026,
    monthIndex: 11,
  });
  const [selectedDate, setSelectedDate] = useState(DEMO_TODAY_ISO);

  // Local editor draft for selectedDate
  const [draftMeals, setDraftMeals] = useState<MealSlot[]>(() =>
    cloneDayMeals(menusByDate, DEMO_TODAY_ISO)
  );
  const [newItemText, setNewItemText] = useState<Record<MealSlotType, string>>({
    Breakfast: '',
    Lunch: '',
    Dinner: '',
  });
  const [editingItem, setEditingItem] = useState<{
    slot: MealSlotType;
    index: number;
    value: string;
  } | null>(null);

  const handleSelectDate = (iso: string) => {
    setSelectedDate(iso);
    setDraftMeals(cloneDayMeals(menusByDate, iso));
    setEditingItem(null);
    setNewItemText({ Breakfast: '', Lunch: '', Dinner: '' });
  };

  const currentMenuStatus: AdminMenuState =
    menusByDate[selectedDate]?.status ?? 'Not Published';

  const cells = getMonthDaysGrid(calendarMonth.year, calendarMonth.monthIndex);

  const handleTimingChange = (slotType: MealSlotType, value: string) => {
    setDraftMeals((prev) =>
      prev.map((m) => (m.type === slotType ? { ...m, timing: value } : m))
    );
  };

  const handleAddFoodItem = (slotType: MealSlotType) => {
    const text = newItemText[slotType].trim();
    if (!text) return;
    setDraftMeals((prev) =>
      prev.map((m) =>
        m.type === slotType ? { ...m, items: [...m.items, text] } : m
      )
    );
    setNewItemText((prev) => ({ ...prev, [slotType]: '' }));
  };

  const handleRemoveFoodItem = (slotType: MealSlotType, idx: number) => {
    setDraftMeals((prev) =>
      prev.map((m) =>
        m.type === slotType
          ? { ...m, items: m.items.filter((_, i) => i !== idx) }
          : m
      )
    );
  };

  const handleConfirmInlineEdit = () => {
    if (!editingItem) return;
    const trimmed = editingItem.value.trim();
    if (!trimmed) {
      setEditingItem(null);
      return;
    }
    setDraftMeals((prev) =>
      prev.map((m) =>
        m.type === editingItem.slot
          ? {
              ...m,
              items: m.items.map((it, idx) =>
                idx === editingItem.index ? trimmed : it
              ),
            }
          : m
      )
    );
    setEditingItem(null);
  };

  const statusBadgeVariant = (state: AdminMenuState) => {
    if (state === 'Published') return 'success';
    if (state === 'Draft') return 'warning';
    return 'neutral';
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-[#202923]">
          Meal Menu Management
        </h2>
        <p className="mt-1 text-sm text-[#6B756E]">
          Plan, edit, and publish daily hostel mess menus. Published menus sync immediately to the Student Portal.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Month Calendar & Status */}
        <Card className="lg:col-span-5 h-fit space-y-4" padding="md">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-[#202923]">
              {formatMonthYear(calendarMonth.year, calendarMonth.monthIndex)}
            </h3>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setCalendarMonth((prev) =>
                    addMonths(prev.year, prev.monthIndex, -1)
                  )
                }
                aria-label="Previous month"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E8EBE5] bg-white text-[#414B44] hover:bg-[#FAFBF7] cursor-pointer"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                onClick={() =>
                  setCalendarMonth((prev) =>
                    addMonths(prev.year, prev.monthIndex, 1)
                  )
                }
                aria-label="Next month"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E8EBE5] bg-white text-[#414B44] hover:bg-[#FAFBF7] cursor-pointer"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS.map((wd) => (
              <div
                key={wd}
                className="py-1 text-[11px] font-semibold uppercase text-[#777F79]"
              >
                {wd}
              </div>
            ))}
            {cells.map((iso, idx) => {
              if (!iso) return <div key={`blank-${idx}`} className="h-10" />;
              const dayNum = Number(iso.split('-')[2]);
              const menuInfo = menusByDate[iso];
              const state: AdminMenuState = menuInfo?.status ?? 'Not Published';
              const isSelected = iso === selectedDate;

              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => handleSelectDate(iso)}
                  className={`relative flex h-10 flex-col items-center justify-center rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#173F35] bg-[#173F35] text-white font-bold'
                      : state === 'Published'
                        ? 'border-[#C6E3D0] bg-[#EAF5EE]/65 text-[#1D6B44] hover:bg-[#DDF0E3]'
                        : state === 'Draft'
                          ? 'border-[#F0D7A7] bg-[#FDF4E3] text-[#9A5B13] hover:bg-[#FAEBC9]'
                          : 'border-[#E8EBE5] bg-white text-[#5E6761] hover:bg-[#FAFBF7]'
                  }`}
                >
                  <span>{dayNum}</span>
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 h-1 w-1 rounded-full ${
                      isSelected
                        ? 'bg-[#A8B9A0]'
                        : state === 'Published'
                          ? 'bg-[#1D6B44]'
                          : state === 'Draft'
                            ? 'bg-[#B9721D]'
                            : 'bg-[#D5DBD0]'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-4 border-t border-[#E8EBE5] pt-3 text-xs text-[#5E6761]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#1D6B44]" />
              Published
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#B9721D]" />
              Draft
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#D5DBD0]" />
              Not Published
            </span>
          </div>
        </Card>

        {/* Right: Daily Menu Editor */}
        <Card className="lg:col-span-7 space-y-5" padding="md">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#E8EBE5] pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-bold text-[#202923] sm:text-lg">
                  {formatFullDate(selectedDate)}
                </h3>
                <StatusBadge
                  variant={statusBadgeVariant(currentMenuStatus)}
                  dot
                >
                  {currentMenuStatus}
                </StatusBadge>
              </div>
              <p className="mt-0.5 text-xs text-[#6B756E]">
                {menusByDate[selectedDate]?.updatedAt
                  ? `Last updated: ${menusByDate[selectedDate]?.updatedAt}`
                  : 'No menu saved for this date yet'}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Save size={14} />}
                onClick={() => onSaveMenu(selectedDate, draftMeals, 'Draft')}
              >
                Save Draft
              </Button>
              <Button
                variant="primary"
                size="sm"
                leftIcon={<Send size={14} />}
                onClick={() => onSaveMenu(selectedDate, draftMeals, 'Published')}
              >
                {currentMenuStatus === 'Published'
                  ? 'Update Published'
                  : 'Publish Menu'}
              </Button>
            </div>
          </div>

          <div className="space-y-4">
            {draftMeals.map((meal) => (
              <div
                key={meal.type}
                className="rounded-2xl border border-[#E8EBE5] bg-[#FAFBF7] p-4 space-y-3"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2">
                    <Utensils
                      size={16}
                      className="text-[#173F35]"
                      aria-hidden="true"
                    />
                    <h4 className="text-sm font-bold text-[#202923]">
                      {meal.type}
                    </h4>
                  </div>

                  <div className="flex items-center gap-2">
                    <label
                      htmlFor={`timing-${meal.type}`}
                      className="text-xs font-medium text-[#6B756E]"
                    >
                      Timing:
                    </label>
                    <input
                      id={`timing-${meal.type}`}
                      type="text"
                      value={meal.timing}
                      onChange={(e) =>
                        handleTimingChange(meal.type, e.target.value)
                      }
                      className="h-8 w-44 rounded-lg border border-[#DCE1D7] bg-white px-2.5 text-xs font-medium text-[#202923] focus:border-[#173F35] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Items List */}
                {meal.items.length === 0 ? (
                  <p className="text-xs italic text-[#777F79]">
                    No food items added for {meal.type.toLowerCase()} yet.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {meal.items.map((item, idx) => {
                      const isEditing =
                        editingItem?.slot === meal.type &&
                        editingItem.index === idx;

                      if (isEditing) {
                        return (
                          <div
                            key={`${meal.type}-edit-${idx}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#173F35] bg-white p-1"
                          >
                            <input
                              type="text"
                              value={editingItem.value}
                              onChange={(e) =>
                                setEditingItem({
                                  ...editingItem,
                                  value: e.target.value,
                                })
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleConfirmInlineEdit();
                                }
                              }}
                              aria-label="Edit food item"
                              className="h-6 w-32 px-1.5 text-xs text-[#202923] focus:outline-none"
                              autoFocus
                            />
                            <button
                              type="button"
                              onClick={handleConfirmInlineEdit}
                              aria-label="Save item edit"
                              className="rounded p-1 text-[#1D6B44] hover:bg-[#EAF5EE] cursor-pointer"
                            >
                              <Check size={13} />
                            </button>
                          </div>
                        );
                      }

                      return (
                        <span
                          key={`${meal.type}-${item}-${idx}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8EBE5] bg-white px-2.5 py-1 text-xs font-medium text-[#202923]"
                        >
                          <span>{item}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setEditingItem({
                                slot: meal.type,
                                index: idx,
                                value: item,
                              })
                            }
                            aria-label={`Edit ${item}`}
                            className="text-[#777F79] hover:text-[#173F35] cursor-pointer"
                          >
                            <Edit2 size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveFoodItem(meal.type, idx)}
                            aria-label={`Remove ${item}`}
                            className="text-[#777F79] hover:text-[#A63A3A] cursor-pointer"
                          >
                            <Trash2 size={12} />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                )}

                {/* Add Food Item */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newItemText[meal.type]}
                    onChange={(e) =>
                      setNewItemText((prev) => ({
                        ...prev,
                        [meal.type]: e.target.value,
                      }))
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddFoodItem(meal.type);
                      }
                    }}
                    placeholder={`Add ${meal.type.toLowerCase()} item (e.g., Paneer Bhurji)...`}
                    aria-label={`Add item to ${meal.type}`}
                    className="h-9 flex-1 rounded-xl border border-[#DCE1D7] bg-white px-3 text-xs text-[#202923] placeholder:text-[#8E9690] focus:border-[#173F35] focus:outline-none"
                  />
                  <Button
                    variant="secondary"
                    size="sm"
                    leftIcon={<Plus size={14} />}
                    onClick={() => handleAddFoodItem(meal.type)}
                  >
                    Add
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
