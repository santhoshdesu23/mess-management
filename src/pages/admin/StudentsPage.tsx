import {
  Calendar,
  CalendarClock,
  Check,
  Edit3,
  Eye,
  History,
  Lock,
  Mail,
  MapPin,
  PauseCircle,
  Phone,
  PlayCircle,
  Power,
  Search,
  UserPlus,
  Users,
} from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import type {
  AdminAttendanceEntry,
  AdminPaymentEntry,
  BillingPeriod,
  ManagedStudent,
  MealPreference,
  MessPauseAuditEntry,
  MessPlan,
  MessServiceStatus,
  ProfileEditRequest,
  StudentAccountStatus,
} from '../../types';
import {
  calculateCycleEndDate,
  calculateNextCycleStartDate,
  DEFAULT_STUDENT_PAUSE_FIELDS,
  formatBillingPeriodRange,
  isValidIsoDate,
  resolveStudentBillingSnapshot,
  type ResolvedStudentBilling,
} from '../../lib/billingUtils';
import {
  formatCurrencyINR,
  formatShortDate,
  getActualTodayIso,
} from '../../lib/dateUtils';
import { formatIncludedMeals } from '../../lib/planUtils';
import {
  formatCountdownMmSs,
  formatTimestampDateTime,
  resolveStudentPermission,
} from '../../lib/profilePermissionService';
import {
  EditPauseScheduleModal,
  MessServiceStatusBadge,
  PauseMessModal,
  ResumeMessModal,
} from '../../components/admin/MessPauseModals';
import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { InputField, SelectField } from '../../components/ui/FormField';
import { ConfirmDialog, Modal } from '../../components/ui/Modal';
import { StatusBadge } from '../../components/ui/StatusBadge';

interface StudentsPageProps {
  students: ManagedStudent[];
  plans: MessPlan[];
  attendanceEntries: AdminAttendanceEntry[];
  billingPeriods?: BillingPeriod[];
  payments: AdminPaymentEntry[];
  profileEditRequests?: ProfileEditRequest[];
  pauseAuditLogs?: MessPauseAuditEntry[];
  nowMs?: number;
  openAddModalInitial?: boolean;
  onClearAddModalInitial?: () => void;
  onAddStudent: (
    student: Omit<
      ManagedStudent,
      | 'id'
      | 'joinedDate'
      | 'qrPayload'
      | 'profileLocked'
      | 'editPermissionGrantedAt'
      | 'editPermissionExpiresAt'
      | 'lastProfileUpdatedAt'
    >
  ) => void;
  onUpdateStudent: (studentId: string, updated: Partial<ManagedStudent>) => void;
  onToggleStatus: (studentId: string) => void;
  onPauseMess?: (payload: {
    studentId: string;
    pauseEffectiveDate: string;
    expectedResumeDate?: string;
    reason?: string;
    adminNotes?: string;
  }) => string | null;
  onResumeMess?: (payload: {
    studentId: string;
    resumeEffectiveDate: string;
    adminNotes?: string;
  }) => string | null;
  onUpdatePauseSchedule?: (payload: {
    studentId: string;
    newPauseEffectiveDate: string;
    expectedResumeDate?: string;
    reason?: string;
    adminNotes?: string;
  }) => string | null;
}

export function StudentsPage({
  students,
  plans,
  attendanceEntries,
  billingPeriods = [],
  payments,
  profileEditRequests = [],
  pauseAuditLogs = [],
  nowMs,
  openAddModalInitial = false,
  onClearAddModalInitial,
  onAddStudent,
  onUpdateStudent,
  onToggleStatus,
  onPauseMess,
  onResumeMess,
  onUpdatePauseSchedule,
}: StudentsPageProps) {
  const todayIso = getActualTodayIso();
  const [search, setSearch] = useState('');
  const [hostelFilter, setHostelFilter] = useState('All');
  const [planFilter, setPlanFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'All' | StudentAccountStatus>('All');
  const [serviceFilter, setServiceFilter] = useState<'All' | MessServiceStatus>('All');

  const [detailStudent, setDetailStudent] = useState<ManagedStudent | null>(null);
  const [editingStudent, setEditingStudent] = useState<ManagedStudent | null>(null);
  const [addingOpen, setAddingOpen] = useState(openAddModalInitial);
  const [toggleTarget, setToggleTarget] = useState<ManagedStudent | null>(null);
  const [pauseTarget, setPauseTarget] = useState<ManagedStudent | null>(null);
  const [resumeTarget, setResumeTarget] = useState<ManagedStudent | null>(null);
  const [editPauseTarget, setEditPauseTarget] = useState<ManagedStudent | null>(null);

  // Add / Edit shared form state
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formHostel, setFormHostel] = useState('');
  const [formRoom, setFormRoom] = useState('');
  const [formCourse, setFormCourse] = useState('');
  const [formPref, setFormPref] = useState<MealPreference>('Vegetarian');
  const [formPlanId, setFormPlanId] = useState<string>('');
  const [formServiceStart, setFormServiceStart] = useState<string>(todayIso);
  const [formBillingStart, setFormBillingStart] = useState<string>(todayIso);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const activePlans = useMemo(() => plans.filter((p) => p.isActive), [plans]);
  const getStudentPlan = useCallback(
    (st: ManagedStudent) =>
      st.assignedPlanId
        ? plans.find((p) => p.id === st.assignedPlanId) ?? null
        : null,
    [plans]
  );

  const hostelOptions = useMemo(() => {
    const unique = Array.from(new Set(students.map((s) => s.hostel)));
    return ['All', ...unique];
  }, [students]);

  const planOptions = useMemo(() => {
    const unique = Array.from(
      new Set(
        students.map((s) => getStudentPlan(s)?.name ?? 'Plan not assigned')
      )
    );
    return ['All', ...unique];
  }, [students, getStudentPlan]);

  const billingByStudentId = useMemo(() => {
    const map = new Map<string, ResolvedStudentBilling>();
    students.forEach((st) => {
      map.set(
        st.id,
        resolveStudentBillingSnapshot({
          student: st,
          plan: getStudentPlan(st),
          billingPeriods,
          payments,
          referenceDateIso: todayIso,
        })
      );
    });
    return map;
  }, [students, getStudentPlan, billingPeriods, payments, todayIso]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      const resolvedPlanName = getStudentPlan(s)?.name ?? 'Plan not assigned';
      const billing = billingByStudentId.get(s.id);
      if (hostelFilter !== 'All' && s.hostel !== hostelFilter) return false;
      if (planFilter !== 'All' && resolvedPlanName !== planFilter) return false;
      if (statusFilter !== 'All' && s.accountStatus !== statusFilter) return false;
      if (serviceFilter !== 'All' && billing?.messServiceStatus !== serviceFilter) {
        return false;
      }
      if (q) {
        const hay = `${s.name} ${s.id} ${s.hostel} ${s.email}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    students,
    hostelFilter,
    planFilter,
    statusFilter,
    serviceFilter,
    search,
    getStudentPlan,
    billingByStudentId,
  ]);

  const openAddModal = () => {
    setFormName('');
    setFormEmail('');
    setFormPhone('');
    setFormHostel('');
    setFormRoom('');
    setFormCourse('');
    setFormPref('Vegetarian');
    setFormPlanId('');
    setFormServiceStart(todayIso);
    setFormBillingStart(todayIso);
    setFormErrors({});
    setAddingOpen(true);
  };

  const openEditModal = (st: ManagedStudent) => {
    setFormName(st.name);
    setFormEmail(st.email);
    setFormPhone(st.phone);
    setFormHostel(st.hostel);
    setFormRoom(st.roomNumber);
    setFormCourse(st.courseYear);
    setFormPref(st.mealPreference);
    setFormPlanId(st.assignedPlanId ?? '');
    const stStart = st.messServiceStartDate ?? todayIso;
    setFormServiceStart(stStart);
    setFormBillingStart(st.firstBillingCycleStartDate ?? stStart);
    setFormErrors({});
    setEditingStudent(st);
  };

  const validateStudentForm = () => {
    const errs: Record<string, string> = {};
    if (!formName.trim() || formName.trim().length < 2) {
      errs.name = 'Full name is required.';
    }
    if (!formEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formEmail.trim())) {
      errs.email = 'Valid email is required.';
    }
    if (formPhone.replace(/\D/g, '').length < 10) {
      errs.phone = 'Valid 10-digit phone is required.';
    }
    if (!formHostel.trim()) errs.hostel = 'Hostel name is required.';
    if (!formRoom.trim()) errs.room = 'Room number is required.';
    if (formPlanId) {
      if (!isValidIsoDate(formServiceStart)) {
        errs.serviceStart = 'Valid mess service start date is required.';
      }
      if (!isValidIsoDate(formBillingStart)) {
        errs.billingStart = 'Valid billing cycle start date is required.';
      } else if (
        isValidIsoDate(formServiceStart) &&
        formBillingStart < formServiceStart
      ) {
        errs.billingStart = 'Billing cycle cannot start before service start date.';
      }
    }
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSaveNewStudent = (e: FormEvent) => {
    e.preventDefault();
    if (!validateStudentForm()) return;
    const assigned = formPlanId
      ? plans.find((p) => p.id === formPlanId) ?? null
      : null;
    onAddStudent({
      name: formName.trim(),
      email: formEmail.trim(),
      phone: formPhone.trim(),
      hostel: formHostel.trim(),
      roomNumber: formRoom.trim().startsWith('Room')
        ? formRoom.trim()
        : `Room ${formRoom.trim()}`,
      courseYear: formCourse.trim() || 'Undergraduate',
      mealPreference: formPref,
      avatarUrl: null,
      assignedPlanId: assigned?.id ?? null,
      planName: assigned?.name ?? 'Plan not assigned',
      messServiceStartDate: assigned ? formServiceStart : null,
      firstBillingCycleStartDate: assigned ? formBillingStart : null,
      accountStatus: 'Active',
      ...DEFAULT_STUDENT_PAUSE_FIELDS,
    });
    setAddingOpen(false);
    onClearAddModalInitial?.();
  };

  const handleSaveEditStudent = (e: FormEvent) => {
    e.preventDefault();
    if (!editingStudent || !validateStudentForm()) return;
    const assigned = formPlanId
      ? plans.find((p) => p.id === formPlanId) ?? null
      : null;
    const updatedPayload: Partial<ManagedStudent> = {
      name: formName.trim(),
      email: formEmail.trim(),
      phone: formPhone.trim(),
      hostel: formHostel.trim(),
      roomNumber: formRoom.trim(),
      courseYear: formCourse.trim(),
      mealPreference: formPref,
      assignedPlanId: assigned?.id ?? null,
      planName: assigned?.name ?? 'Plan not assigned',
      messServiceStartDate: assigned ? formServiceStart : null,
      firstBillingCycleStartDate: assigned ? formBillingStart : null,
    };
    onUpdateStudent(editingStudent.id, updatedPayload);
    if (detailStudent?.id === editingStudent.id) {
      setDetailStudent({ ...detailStudent, ...updatedPayload });
    }
    setEditingStudent(null);
  };

  const studentDetailStats = useMemo(() => {
    if (!detailStudent) return null;
    const stAttendance = attendanceEntries.filter(
      (a) => a.studentId === detailStudent.id
    );
    const totalMeals = stAttendance.reduce(
      (acc, a) =>
        acc +
        (a.breakfastAt ? 1 : 0) +
        (a.lunchAt ? 1 : 0) +
        (a.dinnerAt ? 1 : 0),
      0
    );
    const stPayments = payments.filter((p) => p.studentId === detailStudent.id);
    return {
      attendedDays: stAttendance.length,
      totalMeals,
      payments: stPayments,
    };
  }, [detailStudent, attendanceEntries, payments]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-[#202923]">Students</h2>
          <p className="mt-1 text-sm text-[#6B756E]">
            Manage approved resident student accounts, mess plans, and records.
          </p>
        </div>

        <Button
          variant="primary"
          leftIcon={<UserPlus size={16} />}
          onClick={openAddModal}
        >
          Add Student
        </Button>
      </div>

      {/* Search & Multi-Filters */}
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
              placeholder="Search by student name or ID (e.g., MM2026001)..."
              aria-label="Search students"
              className="h-10 w-full rounded-xl border border-[#DCE1D7] bg-white pl-9 pr-3 text-xs sm:text-sm text-[#202923] placeholder:text-[#8E9690] focus:border-[#173F35] focus:outline-none"
            />
          </div>

          <select
            value={hostelFilter}
            onChange={(e) => setHostelFilter(e.target.value)}
            aria-label="Filter by hostel"
            className="h-10 rounded-xl border border-[#DCE1D7] bg-white px-3 text-xs sm:text-sm text-[#202923] md:col-span-2 focus:border-[#173F35] focus:outline-none"
          >
            {hostelOptions.map((h) => (
              <option key={h} value={h}>
                {h === 'All' ? 'All Hostels' : h}
              </option>
            ))}
          </select>

          <select
            value={planFilter}
            onChange={(e) => setPlanFilter(e.target.value)}
            aria-label="Filter by mess plan"
            className="h-10 rounded-xl border border-[#DCE1D7] bg-white px-3 text-xs sm:text-sm text-[#202923] md:col-span-2 focus:border-[#173F35] focus:outline-none"
          >
            {planOptions.map((p) => (
              <option key={p} value={p}>
                {p === 'All' ? 'All Plans' : p}
              </option>
            ))}
          </select>

          <select
            value={serviceFilter}
            onChange={(e) =>
              setServiceFilter(e.target.value as 'All' | MessServiceStatus)
            }
            aria-label="Filter by mess service status"
            className="h-10 rounded-xl border border-[#DCE1D7] bg-white px-3 text-xs sm:text-sm text-[#202923] md:col-span-2 focus:border-[#173F35] focus:outline-none"
          >
            <option value="All">All Mess States</option>
            <option value="Active">Active Mess</option>
            <option value="Paused">Paused Mess</option>
            <option value="Not Started">Not Started</option>
            <option value="Expired">Expired Plan</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'All' | StudentAccountStatus)
            }
            aria-label="Filter by account status"
            className="h-10 rounded-xl border border-[#DCE1D7] bg-white px-3 text-xs sm:text-sm text-[#202923] md:col-span-2 focus:border-[#173F35] focus:outline-none"
          >
            <option value="All">All Accounts</option>
            <option value="Active">Active Account</option>
            <option value="Inactive">Inactive Account</option>
          </select>
        </div>
      </Card>

      {/* Directory */}
      {filtered.length === 0 ? (
        <Card padding="lg">
          <EmptyState
            icon={<Users size={22} />}
            title="No Students Match Filters"
            description="Try clearing search keywords or switching hostel/status filters."
            action={
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSearch('');
                  setHostelFilter('All');
                  setPlanFilter('All');
                  setServiceFilter('All');
                  setStatusFilter('All');
                }}
              >
                Reset Filters
              </Button>
            }
          />
        </Card>
      ) : (
        <>
          {/* Mobile Student Cards */}
          <div className="space-y-3 lg:hidden">
            {filtered.map((st) => {
              const b = billingByStudentId.get(st.id);
              return (
                <Card key={st.id} padding="md" className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar name={st.name} src={st.avatarUrl} size="md" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#202923]">
                          {st.name}
                        </p>
                        <p className="text-xs font-medium text-[#173F35] tabular-nums">
                          {st.id} · {st.hostel}
                        </p>
                      </div>
                    </div>
                    <MessServiceStatusBadge
                      status={b?.messServiceStatus ?? 'Not Started'}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#E8EBE5] bg-[#FAFBF7] p-3 text-xs">
                    <div>
                      <span className="text-[#777F79]">Assigned Plan</span>
                      <p className="font-semibold text-[#173F35] truncate">
                        {getStudentPlan(st)?.name ?? 'Plan not assigned'}
                      </p>
                    </div>
                    <div>
                      <span className="text-[#777F79]">
                        {b?.isPaused ? 'Mess Paused' : '30-Day Cycle & Renewal'}
                      </span>
                      {b?.isPaused && b.pauseInfo ? (
                        <p className="font-semibold text-[#9A5B13] truncate">
                          {b.pauseInfo.frozenRemainingDays}d frozen (
                          {formatShortDate(b.pauseInfo.pauseEffectiveDate)})
                        </p>
                      ) : (
                        <p className="font-medium text-[#202923] truncate">
                          {b?.currentPeriod
                            ? `Ends ${formatShortDate(
                                b.currentPeriod.period.endDate
                              )}`
                            : b?.serviceStartDate
                              ? `Starts ${formatShortDate(b.serviceStartDate)}`
                              : 'Not activated'}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={<Eye size={14} />}
                      onClick={() => setDetailStudent(st)}
                      className="flex-1"
                    >
                      Details
                    </Button>
                    {onResumeMess && b?.messServiceStatus === 'Paused' && (
                      <Button
                        variant="primary"
                        size="sm"
                        leftIcon={<PlayCircle size={14} />}
                        onClick={() => setResumeTarget(st)}
                      >
                        Resume Mess
                      </Button>
                    )}
                    {onPauseMess &&
                      b?.messServiceStatus === 'Active' &&
                      st.accountStatus === 'Active' && (
                        <Button
                          variant="outline"
                          size="sm"
                          leftIcon={<PauseCircle size={14} />}
                          onClick={() => setPauseTarget(st)}
                          className="border-[#F0D7A7] text-[#9A5B13] hover:bg-[#FDF4E3]"
                        >
                          Pause
                        </Button>
                      )}
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={<Edit3 size={14} />}
                      onClick={() => openEditModal(st)}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setToggleTarget(st)}
                      aria-label={
                        st.accountStatus === 'Active'
                          ? `Deactivate ${st.name}`
                          : `Activate ${st.name}`
                      }
                      className={
                        st.accountStatus === 'Active'
                          ? 'text-[#9A5B13] hover:bg-[#FDF4E3]'
                          : 'text-[#1D6B44] hover:bg-[#EAF5EE]'
                      }
                    >
                      <Power size={15} />
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>

          {/* Desktop Directory Table */}
          <Card padding="none" className="hidden lg:block overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E8EBE5] bg-[#FAFBF7] text-[11px] font-semibold uppercase tracking-wider text-[#6B756E]">
                    <th className="px-5 py-3.5">Student</th>
                    <th className="px-5 py-3.5">Student ID</th>
                    <th className="px-5 py-3.5">Contact</th>
                    <th className="px-5 py-3.5">Hostel &amp; Room</th>
                    <th className="px-5 py-3.5">Mess Plan</th>
                    <th className="px-5 py-3.5">Billing Cycle &amp; Renewal</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8EBE5] text-sm">
                  {filtered.map((st) => (
                    <tr
                      key={st.id}
                      className="hover:bg-[#FAFBF7]/75 transition-colors"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <Avatar name={st.name} src={st.avatarUrl} size="sm" />
                          <div>
                            <p className="font-semibold text-[#202923]">
                              {st.name}
                            </p>
                            <p className="text-xs text-[#6B756E]">
                              {st.mealPreference}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#173F35]">
                        {st.id}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#414B44]">
                        <p>{st.phone}</p>
                        <p className="text-[#6B756E]">{st.email}</p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#202923]">
                        <p className="font-medium">{st.hostel}</p>
                        <p className="text-[#6B756E]">{st.roomNumber}</p>
                      </td>
                      <td className="px-5 py-3.5 text-xs font-medium text-[#414B44]">
                        {(() => {
                          const p = getStudentPlan(st);
                          if (!p) {
                            return (
                              <span className="text-[#9A5B13]">
                                Plan not assigned
                              </span>
                            );
                          }
                          return (
                            <div>
                              <p className="font-semibold text-[#202923]">
                                {p.name}
                              </p>
                              <p className="text-[11px] text-[#6B756E]">
                                {formatCurrencyINR(p.monthlyPrice)}/30d ·{' '}
                                {formatIncludedMeals(p.includedMeals)}
                              </p>
                            </div>
                          );
                        })()}
                      </td>
                      <td className="px-5 py-3.5 text-xs">
                        {(() => {
                          const b = billingByStudentId.get(st.id);
                          if (!b) return '—';
                          if (b.isPaused && b.pauseInfo) {
                            return (
                              <div>
                                <p className="font-semibold text-[#9A5B13]">
                                  Paused · {b.pauseInfo.frozenRemainingDays}d frozen
                                </p>
                                <p className="text-[11px] text-[#6B756E]">
                                  Since {formatShortDate(b.pauseInfo.pauseEffectiveDate)}
                                </p>
                              </div>
                            );
                          }
                          if (b.currentPeriod) {
                            return (
                              <div>
                                <p className="font-semibold text-[#202923]">
                                  {formatBillingPeriodRange(
                                    b.currentPeriod.period.startDate,
                                    b.currentPeriod.period.endDate
                                  )}
                                </p>
                                <p className="text-[11px] text-[#6B756E]">
                                  Renews{' '}
                                  {b.nextRenewalDate
                                    ? formatShortDate(b.nextRenewalDate)
                                    : '—'}
                                </p>
                              </div>
                            );
                          }
                          if (b.scheduledPreviewCycle) {
                            return (
                              <div>
                                <p className="font-semibold text-[#173F35]">
                                  Starts{' '}
                                  {formatShortDate(
                                    b.scheduledPreviewCycle.startDate
                                  )}
                                </p>
                                <p className="text-[11px] text-[#6B756E]">
                                  1st cycle 30d
                                </p>
                              </div>
                            );
                          }
                          return (
                            <span className="text-[#777F79]">Not started</span>
                          );
                        })()}
                      </td>
                      <td className="px-5 py-3.5">
                        {(() => {
                          const b = billingByStudentId.get(st.id);
                          return (
                            <div className="flex flex-col items-start gap-1">
                              <MessServiceStatusBadge
                                status={b?.messServiceStatus ?? 'Not Started'}
                              />
                              {st.accountStatus === 'Inactive' && (
                                <span className="text-[10px] font-medium text-[#777F79]">
                                  Account Inactive
                                </span>
                              )}
                            </div>
                          );
                        })()}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setDetailStudent(st)}
                          >
                            View
                          </Button>
                          {(() => {
                            const b = billingByStudentId.get(st.id);
                            if (
                              onResumeMess &&
                              b?.messServiceStatus === 'Paused'
                            ) {
                              return (
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  leftIcon={<PlayCircle size={13} />}
                                  onClick={() => setResumeTarget(st)}
                                  className="text-[#1D6B44]"
                                >
                                  Resume
                                </Button>
                              );
                            }
                            if (
                              onPauseMess &&
                              b?.messServiceStatus === 'Active' &&
                              st.accountStatus === 'Active'
                            ) {
                              return (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  leftIcon={<PauseCircle size={13} />}
                                  onClick={() => setPauseTarget(st)}
                                  className="text-[#9A5B13] hover:bg-[#FDF4E3]"
                                >
                                  Pause
                                </Button>
                              );
                            }
                            return null;
                          })()}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEditModal(st)}
                          >
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setToggleTarget(st)}
                            className={
                              st.accountStatus === 'Active'
                                ? 'text-[#9A5B13] hover:bg-[#FDF4E3]'
                                : 'text-[#1D6B44] hover:bg-[#EAF5EE]'
                            }
                          >
                            {st.accountStatus === 'Active'
                              ? 'Deactivate'
                              : 'Activate'}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      {/* Student Details Modal */}
      <Modal
        open={Boolean(detailStudent)}
        onClose={() => setDetailStudent(null)}
        title="Student Details"
        subtitle={detailStudent ? `ID ${detailStudent.id}` : undefined}
        maxWidthClass="sm:max-w-2xl"
      >
        {detailStudent && studentDetailStats && (
          <div className="space-y-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-[#E8EBE5] bg-[#FAFBF7] p-4">
              <div className="flex items-center gap-3.5">
                <Avatar
                  name={detailStudent.name}
                  src={detailStudent.avatarUrl}
                  size="lg"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-base font-bold text-[#202923]">
                      {detailStudent.name}
                    </h4>
                    <StatusBadge
                      variant={
                        detailStudent.accountStatus === 'Active'
                          ? 'success'
                          : 'neutral'
                      }
                      dot
                    >
                      {detailStudent.accountStatus}
                    </StatusBadge>
                  </div>
                  <p className="text-xs text-[#6B756E]">
                    {detailStudent.courseYear} ·{' '}
                    {(() => {
                      const p = getStudentPlan(detailStudent);
                      return p
                        ? `${p.name} (${formatCurrencyINR(
                            p.monthlyPrice
                          )}/mo · ${formatIncludedMeals(p.includedMeals)})`
                        : 'Plan not assigned';
                    })()}
                  </p>
                </div>
              </div>

              <Button
                variant="secondary"
                size="sm"
                leftIcon={<Edit3 size={14} />}
                onClick={() => openEditModal(detailStudent)}
              >
                Edit Student
              </Button>
            </div>

            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
              <div className="rounded-xl border border-[#E8EBE5] p-3">
                <dt className="flex items-center gap-1.5 text-[#6B756E]">
                  <Mail size={12} /> Email
                </dt>
                <dd className="mt-1 font-medium text-[#202923] break-all">
                  {detailStudent.email}
                </dd>
              </div>
              <div className="rounded-xl border border-[#E8EBE5] p-3">
                <dt className="flex items-center gap-1.5 text-[#6B756E]">
                  <Phone size={12} /> Phone
                </dt>
                <dd className="mt-1 font-medium text-[#202923]">
                  {detailStudent.phone}
                </dd>
              </div>
              <div className="rounded-xl border border-[#E8EBE5] p-3">
                <dt className="flex items-center gap-1.5 text-[#6B756E]">
                  <MapPin size={12} /> Hostel & Room
                </dt>
                <dd className="mt-1 font-medium text-[#202923]">
                  {detailStudent.hostel} · {detailStudent.roomNumber}
                </dd>
              </div>
            </dl>

            {/* Profile Lock & Edit Permission Summary */}
            {(() => {
              const perm = resolveStudentPermission(
                detailStudent.id,
                profileEditRequests,
                nowMs
              );
              const studentReqCount = profileEditRequests.filter(
                (r) => r.studentId === detailStudent.id
              ).length;
              return (
                <div className="rounded-2xl border border-[#DCE5D8] bg-[#FAFBF8] p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#202923]">
                        <Lock size={13} className="text-[#173F35]" />
                        Profile Protection Status
                      </span>
                      {perm.canEdit ? (
                        <StatusBadge variant="success" dot>
                          Edit Active · {formatCountdownMmSs(perm.remainingMs)}
                        </StatusBadge>
                      ) : perm.pendingRequest ? (
                        <StatusBadge variant="warning" dot>
                          Edit Request Pending
                        </StatusBadge>
                      ) : (
                        <StatusBadge variant="neutral" dot>
                          {perm.lockStatus}
                        </StatusBadge>
                      )}
                    </div>
                    <p className="text-[#6B756E]">
                      {detailStudent.lastProfileUpdatedAt
                        ? `Last student update: ${formatTimestampDateTime(
                            detailStudent.lastProfileUpdatedAt
                          )}`
                        : 'No student-initiated profile edits recorded'}
                    </p>
                  </div>
                  <span className="font-semibold text-[#173F35]">
                    {studentReqCount} edit request{studentReqCount === 1 ? '' : 's'}
                  </span>
                </div>
              );
            })()}

            {/* Individual 30-Day Billing Schedule & Pause Controls */}
            {(() => {
              const liveStudent =
                students.find((s) => s.id === detailStudent.id) ?? detailStudent;
              const b = resolveStudentBillingSnapshot({
                student: liveStudent,
                plan: getStudentPlan(liveStudent),
                billingPeriods,
                payments,
                referenceDateIso: todayIso,
              });
              return (
                <div className="rounded-2xl border border-[#DCE5D8] bg-[#EEF3EB]/55 p-4 space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#173F35]">
                      <Calendar size={14} />
                      Individual 30-Day Billing Schedule
                    </span>
                    <div className="flex items-center gap-1.5">
                      <MessServiceStatusBadge status={b.messServiceStatus} />
                      <StatusBadge
                        variant={
                          b.overallStatus === 'Paid'
                            ? 'success'
                            : b.overallStatus === 'Overdue'
                              ? 'error'
                              : 'warning'
                        }
                        dot
                      >
                        {b.overallStatus}
                      </StatusBadge>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 pt-1">
                    <div>
                      <p className="text-[#6B756E]">Service Start</p>
                      <p className="font-semibold text-[#202923]">
                        {b.serviceStartDate
                          ? formatShortDate(b.serviceStartDate)
                          : 'Not set'}
                      </p>
                    </div>
                    <div>
                      <p className="text-[#6B756E]">
                        {b.isPaused ? 'Paused Cycle' : 'Current 30d Period'}
                      </p>
                      <p className="font-semibold text-[#202923]">
                        {b.currentPeriod
                          ? `${formatBillingPeriodRange(
                              b.currentPeriod.period.startDate,
                              b.currentPeriod.period.endDate
                            )} (${b.daysRemaining}d ${
                              b.isPaused ? 'frozen' : 'left'
                            })`
                          : b.scheduledPreviewCycle
                            ? `Starts ${formatShortDate(
                                b.scheduledPreviewCycle.startDate
                              )}`
                            : '—'}
                      </p>
                    </div>
                    <div>
                      <p className="text-[#6B756E]">Next Renewal Date</p>
                      <p className="font-semibold text-[#173F35]">
                        {b.isPaused
                          ? 'Paused until resumed'
                          : b.nextRenewalDate
                            ? formatShortDate(b.nextRenewalDate)
                            : '—'}
                      </p>
                    </div>
                  </div>

                  {b.isPaused && b.pauseInfo && (
                    <div className="rounded-xl border border-[#F0D7A7] bg-[#FDF4E3] p-3 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-semibold text-[#9A5B13]">
                          Mess Paused since{' '}
                          {formatShortDate(b.pauseInfo.pauseEffectiveDate)} ·{' '}
                          {b.pauseInfo.frozenRemainingDays} days frozen
                        </p>
                        {b.pauseInfo.expectedResumeDate && (
                          <span className="text-[11px] font-medium text-[#7D490D]">
                            Expected Return:{' '}
                            {formatShortDate(b.pauseInfo.expectedResumeDate)}
                          </span>
                        )}
                      </div>
                      {b.pauseInfo.previousCycleEndDate && (
                        <p className="text-[#7D490D]">
                          Previous Billing End Date:{' '}
                          <span className="font-semibold">
                            {formatShortDate(b.pauseInfo.previousCycleEndDate)}
                          </span>
                        </p>
                      )}
                      {b.pauseInfo.reason && (
                        <p className="text-[#7D490D]">
                          Reason:{' '}
                          <span className="font-medium">
                            {b.pauseInfo.reason}
                          </span>
                        </p>
                      )}
                      {b.pauseInfo.adminNotes && (
                        <p className="text-[#7D490D]">
                          Notes: {b.pauseInfo.adminNotes}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-2 pt-1">
                        {onResumeMess && (
                          <Button
                            variant="primary"
                            size="sm"
                            leftIcon={<PlayCircle size={13} />}
                            onClick={() => setResumeTarget(liveStudent)}
                          >
                            Resume Mess
                          </Button>
                        )}
                        {onUpdatePauseSchedule && (
                          <Button
                            variant="outline"
                            size="sm"
                            leftIcon={<CalendarClock size={13} />}
                            onClick={() => setEditPauseTarget(liveStudent)}
                          >
                            Edit Pause Date
                          </Button>
                        )}
                      </div>
                    </div>
                  )}

                  {!b.isPaused &&
                    onPauseMess &&
                    b.messServiceStatus === 'Active' &&
                    liveStudent.accountStatus === 'Active' && (
                      <div className="flex justify-end pt-1">
                        <Button
                          variant="outline"
                          size="sm"
                          leftIcon={<PauseCircle size={13} />}
                          onClick={() => setPauseTarget(liveStudent)}
                          className="border-[#F0D7A7] text-[#9A5B13] hover:bg-[#FDF4E3]"
                        >
                          Pause Mess
                        </Button>
                      </div>
                    )}
                </div>
              );
            })()}

            {/* Attendance Summary */}
            <div className="rounded-2xl border border-[#E8EBE5] bg-[#FAFBF7] p-4 flex items-center justify-between text-xs">
              <div>
                <p className="font-semibold text-[#202923]">
                  Recent Attendance Summary
                </p>
                <p className="text-[#6B756E]">
                  Recorded QR meal check-ins in demo dataset
                </p>
              </div>
              <div className="text-right">
                <p className="text-base font-bold text-[#173F35]">
                  {studentDetailStats.totalMeals} meals
                </p>
                <p className="text-[#6B756E]">
                  across {studentDetailStats.attendedDays} days
                </p>
              </div>
            </div>

            {/* Recent Payments Summary */}
            <div className="rounded-2xl border border-[#E8EBE5] p-3.5 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#6B756E]">
                Payment History ({studentDetailStats.payments.length})
              </p>
              {studentDetailStats.payments.length === 0 ? (
                <p className="text-xs text-[#777F79]">No payments recorded.</p>
              ) : (
                <ul className="space-y-2 text-xs">
                  {studentDetailStats.payments.slice(0, 3).map((pay) => (
                    <li
                      key={pay.id}
                      className="flex items-center justify-between border-b border-[#E8EBE5] pb-1.5 last:border-0 last:pb-0"
                    >
                      <div>
                        <p className="font-medium text-[#202923]">
                          {pay.billingPeriodLabel}
                        </p>
                        <p className="text-[#6B756E]">
                          {pay.method} · {formatShortDate(pay.paymentDate)}
                        </p>
                      </div>
                      <span className="font-semibold text-[#173F35]">
                        {formatCurrencyINR(pay.amount)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Mess Pause & Resume Audit History */}
            {(() => {
              const studentPauseHistory = pauseAuditLogs
                .filter((log) => log.studentId === detailStudent.id)
                .sort((a, b) =>
                  b.actionTimestamp.localeCompare(a.actionTimestamp)
                );
              return (
                <div className="rounded-2xl border border-[#E8EBE5] p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#6B756E]">
                      <History size={13} />
                      Mess Pause &amp; Resume Audit History (
                      {studentPauseHistory.length})
                    </p>
                  </div>
                  {studentPauseHistory.length === 0 ? (
                    <p className="text-xs text-[#777F79]">
                      No mess pause or resume events recorded for this student.
                    </p>
                  ) : (
                    <ul className="space-y-2.5 text-xs">
                      {studentPauseHistory.map((log) => (
                        <li
                          key={log.id}
                          className="rounded-xl border border-[#E8EBE5] bg-[#FAFBF7] p-2.5 space-y-1"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <StatusBadge
                              variant={
                                log.action === 'Resumed'
                                  ? 'success'
                                  : log.action === 'Paused'
                                    ? 'warning'
                                    : 'sage'
                              }
                              dot
                            >
                              {log.action} · Effective{' '}
                              {formatShortDate(log.effectiveDate)}
                            </StatusBadge>
                            <span className="text-[11px] text-[#6B756E]">
                              By {log.adminName} ({log.adminId}) ·{' '}
                              {formatTimestampDateTime(log.actionTimestamp)}
                            </span>
                          </div>
                          <p className="text-[#202923]">
                            Remaining days:{' '}
                            <span className="font-semibold">
                              {log.remainingBillingDaysAtAction}d
                            </span>
                            {log.previousBillingEndDate &&
                              log.updatedBillingEndDate && (
                                <>
                                  {' · '}End date extended from{' '}
                                  <span className="font-medium">
                                    {formatShortDate(log.previousBillingEndDate)}
                                  </span>{' '}
                                  to{' '}
                                  <span className="font-semibold text-[#173F35]">
                                    {formatShortDate(log.updatedBillingEndDate)}
                                  </span>
                                  {typeof log.pausedDurationDays === 'number' &&
                                    ` (${log.pausedDurationDays}d paused)`}
                                </>
                              )}
                            {log.previousBillingEndDate &&
                              !log.updatedBillingEndDate && (
                                <>
                                  {' · '}Previous cycle end:{' '}
                                  {formatShortDate(log.previousBillingEndDate)}
                                </>
                              )}
                          </p>
                          {(log.reason || log.adminNotes) && (
                            <p className="text-[11px] text-[#5E6761]">
                              {log.reason && `Reason: ${log.reason}`}
                              {log.reason && log.adminNotes ? ' · ' : ''}
                              {log.adminNotes && `Notes: ${log.adminNotes}`}
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })()}
          </div>
        )}
      </Modal>

      {/* Add OR Edit Student Modal */}
      <Modal
        open={addingOpen || Boolean(editingStudent)}
        onClose={() => {
          setAddingOpen(false);
          setEditingStudent(null);
          onClearAddModalInitial?.();
        }}
        title={editingStudent ? 'Edit Student Information' : 'Add New Student'}
        subtitle={
          editingStudent
            ? `Updating ${editingStudent.name} (${editingStudent.id})`
            : 'Create an active student mess record directly'
        }
        maxWidthClass="sm:max-w-lg"
      >
        <form
          onSubmit={editingStudent ? handleSaveEditStudent : handleSaveNewStudent}
          noValidate
          className="space-y-4"
        >
          <InputField
            id="admin-st-name"
            label="Full Name"
            required
            placeholder="e.g., Rohan Kulkarni"
            value={formName}
            onChange={(e) => setFormName(e.target.value)}
            error={formErrors.name}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <InputField
              id="admin-st-email"
              label="Email Address"
              type="email"
              required
              placeholder="student@hostel.edu"
              value={formEmail}
              onChange={(e) => setFormEmail(e.target.value)}
              error={formErrors.email}
            />
            <InputField
              id="admin-st-phone"
              label="Phone Number"
              type="tel"
              required
              placeholder="+91 98765 43210"
              value={formPhone}
              onChange={(e) => setFormPhone(e.target.value)}
              error={formErrors.phone}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <InputField
              id="admin-st-hostel"
              label="Hostel"
              required
              placeholder="Enter hostel name"
              value={formHostel}
              onChange={(e) => setFormHostel(e.target.value)}
              error={formErrors.hostel}
            />
            <InputField
              id="admin-st-room"
              label="Room Number"
              required
              placeholder="e.g., Room 214"
              value={formRoom}
              onChange={(e) => setFormRoom(e.target.value)}
              error={formErrors.room}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <InputField
              id="admin-st-course"
              label="Course & Year"
              placeholder="B.Tech · 2nd Yr"
              value={formCourse}
              onChange={(e) => setFormCourse(e.target.value)}
            />
            <SelectField
              id="admin-st-pref"
              label="Meal Preference"
              value={formPref}
              onChange={(e) => setFormPref(e.target.value as MealPreference)}
            >
              <option value="Vegetarian">Vegetarian</option>
              <option value="Non-Vegetarian">Non-Vegetarian</option>
              <option value="Jain">Jain</option>
            </SelectField>
            <SelectField
              id="admin-st-plan"
              label="Assigned Mess Plan"
              value={formPlanId}
              onChange={(e) => setFormPlanId(e.target.value)}
            >
              <option value="">No plan assigned</option>
              {activePlans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — {formatCurrencyINR(p.monthlyPrice)}/30d (
                  {formatIncludedMeals(p.includedMeals)})
                </option>
              ))}
              {editingStudent?.assignedPlanId &&
                !activePlans.some((p) => p.id === editingStudent.assignedPlanId) &&
                (() => {
                  const currentInactive = plans.find(
                    (p) => p.id === editingStudent.assignedPlanId
                  );
                  return currentInactive ? (
                    <option value={currentInactive.id}>
                      {currentInactive.name} (Inactive)
                    </option>
                  ) : null;
                })()}
            </SelectField>
          </div>
          {formPlanId && (
            <div className="space-y-3 rounded-xl border border-[#DCE5D8] bg-[#EEF3EB]/55 p-3.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <InputField
                  id="admin-st-service-start"
                  label="Mess Service Start Date"
                  type="date"
                  required
                  value={formServiceStart}
                  onChange={(e) => {
                    const v = e.target.value;
                    setFormServiceStart(v);
                    setFormBillingStart(v);
                    setFormErrors((prev) => {
                      const next = { ...prev };
                      delete next.serviceStart;
                      return next;
                    });
                  }}
                  error={formErrors.serviceStart}
                />
                <InputField
                  id="admin-st-billing-start"
                  label="First Billing Cycle Start"
                  type="date"
                  required
                  value={formBillingStart}
                  onChange={(e) => {
                    setFormBillingStart(e.target.value);
                    setFormErrors((prev) => {
                      const next = { ...prev };
                      delete next.billingStart;
                      return next;
                    });
                  }}
                  error={formErrors.billingStart}
                />
              </div>
              {isValidIsoDate(formBillingStart) && (
                <p className="text-xs text-[#173F35]">
                  30-Day Cycle:{' '}
                  <span className="font-semibold">
                    {formatBillingPeriodRange(
                      formBillingStart,
                      calculateCycleEndDate(formBillingStart)
                    )}
                  </span>{' '}
                  · Renews{' '}
                  {formatShortDate(
                    calculateNextCycleStartDate(
                      calculateCycleEndDate(formBillingStart)
                    )
                  )}
                </p>
              )}
            </div>
          )}
          <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
            <Button
              variant="outline"
              onClick={() => {
                setAddingOpen(false);
                setEditingStudent(null);
                onClearAddModalInitial?.();
              }}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" leftIcon={<Check size={15} />}>
              {editingStudent ? 'Save Changes' : 'Create Student'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Activate / Deactivate Confirmation */}
      <ConfirmDialog
        open={Boolean(toggleTarget)}
        onClose={() => setToggleTarget(null)}
        onConfirm={() => {
          if (toggleTarget) onToggleStatus(toggleTarget.id);
        }}
        title={
          toggleTarget?.accountStatus === 'Active'
            ? 'Deactivate Student Account?'
            : 'Activate Student Account?'
        }
        description={
          toggleTarget
            ? `${
                toggleTarget.accountStatus === 'Active'
                  ? 'Deactivating'
                  : 'Activating'
              } ${toggleTarget.name} (${toggleTarget.id}) updates their mess membership status in this prototype.`
            : ''
        }
        confirmLabel={
          toggleTarget?.accountStatus === 'Active' ? 'Deactivate' : 'Activate'
        }
        confirmVariant={
          toggleTarget?.accountStatus === 'Active' ? 'danger' : 'primary'
        }
      />

      {onPauseMess && (
        <PauseMessModal
          open={Boolean(pauseTarget)}
          onClose={() => setPauseTarget(null)}
          student={pauseTarget}
          plan={pauseTarget ? getStudentPlan(pauseTarget) : null}
          billingSnapshot={
            pauseTarget ? billingByStudentId.get(pauseTarget.id) ?? null : null
          }
          onConfirmPause={onPauseMess}
        />
      )}

      {onResumeMess && (
        <ResumeMessModal
          open={Boolean(resumeTarget)}
          onClose={() => setResumeTarget(null)}
          student={resumeTarget}
          plan={resumeTarget ? getStudentPlan(resumeTarget) : null}
          billingSnapshot={
            resumeTarget
              ? billingByStudentId.get(resumeTarget.id) ?? null
              : null
          }
          onConfirmResume={onResumeMess}
        />
      )}

      {onUpdatePauseSchedule && (
        <EditPauseScheduleModal
          open={Boolean(editPauseTarget)}
          onClose={() => setEditPauseTarget(null)}
          student={editPauseTarget}
          billingSnapshot={
            editPauseTarget
              ? billingByStudentId.get(editPauseTarget.id) ?? null
              : null
          }
          onConfirmUpdate={onUpdatePauseSchedule}
        />
      )}
    </div>
  );
}
