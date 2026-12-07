import {
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  Info,
  Search,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
  AdminAttendanceEntry,
  ManagedStudent,
  MealSlotType,
} from '../../types';
import {
  addDays,
  DEMO_TODAY_ISO,
  formatFullDate,
  formatShortDate,
} from '../../lib/dateUtils';
import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Modal } from '../../components/ui/Modal';
import { StatusBadge } from '../../components/ui/StatusBadge';

interface AdminAttendancePageProps {
  students: ManagedStudent[];
  attendanceEntries: AdminAttendanceEntry[];
}

export function AdminAttendancePage({
  students,
  attendanceEntries,
}: AdminAttendancePageProps) {
  const [selectedDate, setSelectedDate] = useState(DEMO_TODAY_ISO);
  const [selectedMonth, setSelectedMonth] = useState('2026-12');
  const [mealFilter, setMealFilter] = useState<'All' | MealSlotType>('All');
  const [hostelFilter, setHostelFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [historyStudent, setHistoryStudent] = useState<ManagedStudent | null>(
    null
  );

  const hostelOptions = useMemo(() => {
    return ['All', ...Array.from(new Set(students.map((s) => s.hostel)))];
  }, [students]);

  const dateRecords = useMemo(() => {
    return attendanceEntries.filter((e) => e.date === selectedDate);
  }, [attendanceEntries, selectedDate]);

  const breakfastCount = dateRecords.filter((e) => Boolean(e.breakfastAt)).length;
  const lunchCount = dateRecords.filter((e) => Boolean(e.lunchAt)).length;
  const dinnerCount = dateRecords.filter((e) => Boolean(e.dinnerAt)).length;
  const totalScans = breakfastCount + lunchCount + dinnerCount;

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dateRecords
      .map((entry) => {
        const student = students.find((s) => s.id === entry.studentId);
        return student ? { entry, student } : null;
      })
      .filter((pair): pair is { entry: AdminAttendanceEntry; student: ManagedStudent } => {
        if (!pair) return false;
        const { entry, student } = pair;
        if (hostelFilter !== 'All' && student.hostel !== hostelFilter) return false;
        if (mealFilter === 'Breakfast' && !entry.breakfastAt) return false;
        if (mealFilter === 'Lunch' && !entry.lunchAt) return false;
        if (mealFilter === 'Dinner' && !entry.dinnerAt) return false;
        if (q) {
          const hay = `${student.name} ${student.id} ${student.hostel}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [dateRecords, students, hostelFilter, mealFilter, search]);

  const studentHistoryRows = useMemo(() => {
    if (!historyStudent) return [];
    return attendanceEntries
      .filter(
        (e) =>
          e.studentId === historyStudent.id && e.date.startsWith(selectedMonth)
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [historyStudent, attendanceEntries, selectedMonth]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-[#202923]">
            Attendance Management
          </h2>
          <p className="mt-1 text-sm text-[#6B756E]">
            Inspect date-wise QR meal attendance records and student meal logs.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedDate(addDays(selectedDate, -1))}
            aria-label="Previous date"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E8EBE5] bg-white text-[#414B44] hover:bg-[#FAFBF7] cursor-pointer"
          >
            <ChevronLeft size={17} />
          </button>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => {
              if (e.target.value) {
                setSelectedDate(e.target.value);
                setSelectedMonth(e.target.value.slice(0, 7));
              }
            }}
            aria-label="Select attendance date"
            className="h-10 rounded-xl border border-[#DCE1D7] bg-white px-3 text-xs sm:text-sm font-medium text-[#202923] focus:border-[#173F35] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setSelectedDate(addDays(selectedDate, 1))}
            aria-label="Next date"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E8EBE5] bg-white text-[#414B44] hover:bg-[#FAFBF7] cursor-pointer"
          >
            <ChevronRight size={17} />
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4 sm:gap-4">
        <Card padding="sm">
          <p className="text-xs font-medium text-[#6B756E]">Breakfast Attendance</p>
          <p className="mt-1.5 text-2xl font-bold text-[#202923] tabular-nums">
            {breakfastCount}
          </p>
          <p className="text-[11px] text-[#6B756E]">Recorded scans</p>
        </Card>
        <Card padding="sm">
          <p className="text-xs font-medium text-[#6B756E]">Lunch Attendance</p>
          <p className="mt-1.5 text-2xl font-bold text-[#202923] tabular-nums">
            {lunchCount}
          </p>
          <p className="text-[11px] text-[#6B756E]">Recorded scans</p>
        </Card>
        <Card padding="sm">
          <p className="text-xs font-medium text-[#6B756E]">Dinner Attendance</p>
          <p className="mt-1.5 text-2xl font-bold text-[#202923] tabular-nums">
            {dinnerCount}
          </p>
          <p className="text-[11px] text-[#6B756E]">Recorded scans</p>
        </Card>
        <Card padding="sm" className="bg-[#173F35] text-white border-[#173F35]">
          <p className="text-xs font-medium text-[#C9D6C3]">Total Scans</p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums">{totalScans}</p>
          <p className="text-[11px] text-[#A8B9A0] truncate">
            {formatShortDate(selectedDate)}
          </p>
        </Card>
      </section>

      {/* Filters */}
      <Card padding="sm">
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#777F79]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student name or ID..."
              aria-label="Search student attendance"
              className="h-10 w-full rounded-xl border border-[#DCE1D7] bg-white pl-9 pr-3 text-xs sm:text-sm text-[#202923] focus:border-[#173F35] focus:outline-none"
            />
          </div>

          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            aria-label="Select month"
            className="h-10 rounded-xl border border-[#DCE1D7] bg-white px-3 text-xs sm:text-sm text-[#202923] md:col-span-3 focus:border-[#173F35] focus:outline-none"
          />

          <select
            value={mealFilter}
            onChange={(e) =>
              setMealFilter(e.target.value as 'All' | MealSlotType)
            }
            aria-label="Filter by meal session"
            className="h-10 rounded-xl border border-[#DCE1D7] bg-white px-3 text-xs sm:text-sm text-[#202923] md:col-span-2 focus:border-[#173F35] focus:outline-none"
          >
            <option value="All">All Meals</option>
            <option value="Breakfast">Breakfast</option>
            <option value="Lunch">Lunch</option>
            <option value="Dinner">Dinner</option>
          </select>

          <select
            value={hostelFilter}
            onChange={(e) => setHostelFilter(e.target.value)}
            aria-label="Filter by hostel"
            className="h-10 rounded-xl border border-[#DCE1D7] bg-white px-3 text-xs sm:text-sm text-[#202923] md:col-span-3 focus:border-[#173F35] focus:outline-none"
          >
            {hostelOptions.map((h) => (
              <option key={h} value={h}>
                {h === 'All' ? 'All Hostels' : h}
              </option>
            ))}
          </select>
        </div>
      </Card>

      {/* Attendance List */}
      {rows.length === 0 ? (
        <Card padding="lg">
          <EmptyState
            icon={<CalendarCheck size={22} />}
            title="No Attendance Records for Selected Date"
            description={`No meal QR scans are recorded on ${formatFullDate(selectedDate)} matching your current filters.`}
            action={
              selectedDate !== DEMO_TODAY_ISO ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setSelectedDate(DEMO_TODAY_ISO)}
                >
                  Jump to Today (Dec 13)
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="space-y-3 lg:hidden">
            {rows.map(({ entry, student }) => (
              <Card key={entry.id} padding="md" className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name={student.name} src={student.avatarUrl} size="md" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="truncate text-sm font-semibold text-[#202923]">
                          {student.name}
                        </p>
                        {entry.auditedOverrideReason && (
                          <StatusBadge variant="warning">
                            Manual Override
                          </StatusBadge>
                        )}
                      </div>
                      <p className="text-xs text-[#6B756E]">
                        {student.id} · {student.hostel}
                      </p>
                      {entry.auditedOverrideReason && (
                        <p className="mt-0.5 text-[11px] text-[#9A5B13]">
                          Override: {entry.auditedOverrideReason}
                        </p>
                      )}
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setHistoryStudent(student)}
                  >
                    History
                  </Button>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  {(
                    [
                      ['Breakfast', entry.breakfastAt],
                      ['Lunch', entry.lunchAt],
                      ['Dinner', entry.dinnerAt],
                    ] as const
                  ).map(([slot, time]) => (
                    <div
                      key={slot}
                      className={`rounded-xl border p-2 ${
                        time
                          ? 'border-[#C6E3D0] bg-[#EAF5EE]/60 text-[#1D6B44]'
                          : 'border-[#E8EBE5] bg-[#FAFBF7] text-[#777F79]'
                      }`}
                    >
                      <p className="font-semibold">{slot}</p>
                      <p className="mt-0.5 text-[11px]">
                        {time ?? 'Not recorded'}
                      </p>
                    </div>
                  ))}
                </div>
              </Card>
            ))}
          </div>

          {/* Desktop Table */}
          <Card padding="none" className="hidden lg:block overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E8EBE5] bg-[#FAFBF7] text-[11px] font-semibold uppercase tracking-wider text-[#6B756E]">
                    <th className="px-5 py-3.5">Student</th>
                    <th className="px-5 py-3.5">Student ID</th>
                    <th className="px-5 py-3.5">Hostel</th>
                    <th className="px-5 py-3.5">Breakfast</th>
                    <th className="px-5 py-3.5">Lunch</th>
                    <th className="px-5 py-3.5">Dinner</th>
                    <th className="px-5 py-3.5 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8EBE5] text-sm">
                  {rows.map(({ entry, student }) => (
                    <tr
                      key={entry.id}
                      className="hover:bg-[#FAFBF7]/75 transition-colors"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <Avatar name={student.name} src={student.avatarUrl} size="sm" />
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-semibold text-[#202923]">
                                {student.name}
                              </span>
                              {entry.auditedOverrideReason && (
                                <StatusBadge variant="warning">
                                  Override
                                </StatusBadge>
                              )}
                            </div>
                            {entry.auditedOverrideReason && (
                              <p className="text-[11px] text-[#9A5B13] max-w-[220px] truncate">
                                {entry.auditedOverrideReason}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#173F35]">
                        {student.id}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#414B44]">
                        {student.hostel}
                      </td>
                      <td className="px-5 py-3.5">
                        {entry.breakfastAt ? (
                          <StatusBadge variant="success">
                            {entry.breakfastAt}
                          </StatusBadge>
                        ) : (
                          <StatusBadge variant="neutral">Unrecorded</StatusBadge>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        {entry.lunchAt ? (
                          <StatusBadge variant="success">
                            {entry.lunchAt}
                          </StatusBadge>
                        ) : (
                          <StatusBadge variant="neutral">Unrecorded</StatusBadge>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        {entry.dinnerAt ? (
                          <StatusBadge variant="success">
                            {entry.dinnerAt}
                          </StatusBadge>
                        ) : (
                          <StatusBadge variant="neutral">Unrecorded</StatusBadge>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setHistoryStudent(student)}
                        >
                          View History
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      <div className="flex items-start gap-2 text-xs text-[#6B756E]">
        <Info size={14} className="mt-0.5 shrink-0 text-[#173F35]" aria-hidden="true" />
        <span>
          Unrecorded entries indicate no QR scan was logged for that session; they are shown neutrally rather than treated as scanner errors or verified absences.
        </span>
      </div>

      {/* Individual Student Attendance History Modal */}
      <Modal
        open={Boolean(historyStudent)}
        onClose={() => setHistoryStudent(null)}
        title="Student Attendance History"
        subtitle={
          historyStudent
            ? `${historyStudent.name} (${historyStudent.id}) · Month ${selectedMonth}`
            : undefined
        }
        maxWidthClass="sm:max-w-lg"
      >
        {historyStudent && (
          <div className="space-y-3">
            {studentHistoryRows.length === 0 ? (
              <EmptyState
                icon={<Clock size={20} />}
                title="No Monthly Scans Found"
                description={`No recorded QR attendance entries for ${historyStudent.name} in ${selectedMonth}.`}
              />
            ) : (
              studentHistoryRows.map((rec) => (
                <div
                  key={rec.id}
                  className="rounded-xl border border-[#E8EBE5] bg-[#FAFBF7] p-3.5 space-y-2"
                >
                  <p className="text-xs font-semibold text-[#202923]">
                    {formatFullDate(rec.date)}
                  </p>
                  <div className="flex flex-wrap gap-2 text-xs">
                    <StatusBadge variant={rec.breakfastAt ? 'success' : 'neutral'}>
                      Breakfast: {rec.breakfastAt ?? 'Unrecorded'}
                    </StatusBadge>
                    <StatusBadge variant={rec.lunchAt ? 'success' : 'neutral'}>
                      Lunch: {rec.lunchAt ?? 'Unrecorded'}
                    </StatusBadge>
                    <StatusBadge variant={rec.dinnerAt ? 'success' : 'neutral'}>
                      Dinner: {rec.dinnerAt ?? 'Unrecorded'}
                    </StatusBadge>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
