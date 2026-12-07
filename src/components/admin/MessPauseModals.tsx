import {
  AlertTriangle,
  CalendarClock,
  PauseCircle,
  PlayCircle,
  ShieldCheck,
} from 'lucide-react';
import { useState } from 'react';
import {
  calculatePausedBillingExtension,
  formatBillingPeriodRange,
  getRemainingBillingDays,
  isValidIsoDate,
  type ResolvedStudentBilling,
} from '../../lib/billingUtils';
import { formatShortDate, getActualTodayIso } from '../../lib/dateUtils';
import type { ManagedStudent, MessPlan, MessServiceStatus } from '../../types';
import { Button } from '../ui/Button';
import { FieldWrapper, InputField } from '../ui/FormField';
import { Modal } from '../ui/Modal';
import { StatusBadge, type BadgeVariant } from '../ui/StatusBadge';

const SERVICE_STATUS_CONFIG: Record<
  MessServiceStatus,
  { variant: BadgeVariant; label: string }
> = {
  Active: { variant: 'success', label: 'Active' },
  Paused: { variant: 'warning', label: 'Paused' },
  'Not Started': { variant: 'neutral', label: 'Not Started' },
  Expired: { variant: 'error', label: 'Expired' },
};

export function MessServiceStatusBadge({
  status,
  dot = true,
}: {
  status: MessServiceStatus;
  dot?: boolean;
}) {
  const cfg = SERVICE_STATUS_CONFIG[status];
  return (
    <StatusBadge variant={cfg.variant} dot={dot}>
      {cfg.label}
    </StatusBadge>
  );
}

/* ============================================================
 * PAUSE MESS CONFIRMATION MODAL
 * ============================================================ */

interface PauseMessModalProps {
  open: boolean;
  onClose: () => void;
  student: ManagedStudent | null;
  plan: MessPlan | null;
  billingSnapshot: ResolvedStudentBilling | null;
  onConfirmPause: (payload: {
    studentId: string;
    pauseEffectiveDate: string;
    expectedResumeDate?: string;
    reason?: string;
    adminNotes?: string;
  }) => string | null;
}

export function PauseMessModal({
  open,
  onClose,
  student,
  plan,
  billingSnapshot,
  onConfirmPause,
}: PauseMessModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Pause Student Mess"
      subtitle={
        student
          ? `${student.name} (${student.id}) · Freeze remaining billing days`
          : undefined
      }
      maxWidthClass="sm:max-w-lg"
    >
      {student && billingSnapshot && (
        <PauseMessForm
          key={`${student.id}-${open ? 'open' : 'closed'}`}
          student={student}
          plan={plan}
          billingSnapshot={billingSnapshot}
          onClose={onClose}
          onConfirmPause={onConfirmPause}
        />
      )}
    </Modal>
  );
}

function PauseMessForm({
  student,
  plan,
  billingSnapshot,
  onClose,
  onConfirmPause,
}: {
  student: ManagedStudent;
  plan: MessPlan | null;
  billingSnapshot: ResolvedStudentBilling;
  onClose: () => void;
  onConfirmPause: PauseMessModalProps['onConfirmPause'];
}) {
  const todayIso = getActualTodayIso();
  const activePeriod = billingSnapshot.currentPeriod?.period ?? null;
  const defaultPauseDate =
    activePeriod && todayIso < activePeriod.startDate
      ? activePeriod.startDate
      : activePeriod && todayIso > activePeriod.endDate
        ? activePeriod.endDate
        : todayIso;

  const [pauseDate, setPauseDate] = useState(defaultPauseDate);
  const [expectedResumeDate, setExpectedResumeDate] = useState('');
  const [reason, setReason] = useState('');
  const [adminNotes, setAdminNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  const calculatedRemainingDays =
    activePeriod && isValidIsoDate(pauseDate)
      ? getRemainingBillingDays(activePeriod, pauseDate)
      : 0;
  const calculatedUsedDays = Math.max(0, 30 - calculatedRemainingDays);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const err = onConfirmPause({
      studentId: student.id,
      pauseEffectiveDate: pauseDate,
      expectedResumeDate: expectedResumeDate.trim() || undefined,
      reason: reason.trim() || undefined,
      adminNotes: adminNotes.trim() || undefined,
    });
    if (err) {
      setError(err);
      return;
    }
    onClose();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded-xl border border-[#DCE1D7] bg-[#F7F8F4] p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-sm font-semibold text-[#202923]">{student.name}</p>
            <p className="text-xs text-[#6B756E]">
              {student.id} · {student.hostel} · {student.roomNumber}
            </p>
          </div>
          <StatusBadge variant="success" dot>
            {plan?.name ?? student.planName}
          </StatusBadge>
        </div>

        {activePeriod ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-[#E4E7DF] text-xs">
            <div>
              <p className="text-[#777F79]">Current Cycle</p>
              <p className="font-semibold text-[#202923] mt-0.5">
                {formatBillingPeriodRange(
                  activePeriod.startDate,
                  activePeriod.endDate
                )}
              </p>
            </div>
            <div>
              <p className="text-[#777F79]">Scheduled End Date</p>
              <p className="font-semibold text-[#202923] mt-0.5">
                {formatShortDate(activePeriod.endDate)}
              </p>
            </div>
            <div>
              <p className="text-[#777F79]">Days to Freeze</p>
              <p className="font-semibold text-[#9A5B13] mt-0.5">
                {calculatedRemainingDays} days left ({calculatedUsedDays} used)
              </p>
            </div>
          </div>
        ) : (
          <p className="text-xs text-[#A63A3A]">
            No active billing period found for this student.
          </p>
        )}
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-[#F0D7A7] bg-[#FDF4E3] p-3.5 text-xs text-[#7D490D]">
        <AlertTriangle size={16} className="shrink-0 mt-0.5 text-[#9A5B13]" />
        <p className="leading-relaxed">
          Pausing this student&apos;s mess will temporarily disable meal access
          and freeze the remaining billing days. The billing period will
          continue only after the admin resumes the mess.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <InputField
          id="pause-effective-date"
          type="date"
          label="Pause Effective Date"
          required
          value={pauseDate}
          min={activePeriod?.startDate}
          max={activePeriod?.endDate}
          onChange={(e) => {
            setPauseDate(e.target.value);
            setError(null);
          }}
          hint="Meals pause from this date onward."
        />
        <InputField
          id="pause-expected-resume"
          type="date"
          label="Expected Return Date (Optional)"
          value={expectedResumeDate}
          min={pauseDate || activePeriod?.startDate}
          onChange={(e) => {
            setExpectedResumeDate(e.target.value);
            setError(null);
          }}
          hint="Helps surface upcoming resumptions on dashboard."
        />
      </div>

      <div className="space-y-1.5">
        <InputField
          id="pause-reason"
          type="text"
          label="Pause Reason (Optional)"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="e.g., Going home, internship travel, medical break"
        />
        <div className="flex flex-wrap gap-1.5">
          {['Going home', 'Semester break', 'Medical travel', 'Family event'].map(
            (chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => setReason(chip)}
                className="rounded-full border border-[#DCE1D7] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#555E58] hover:border-[#173F35] hover:text-[#173F35] cursor-pointer"
              >
                + {chip}
              </button>
            )
          )}
        </div>
      </div>

      <FieldWrapper id="pause-admin-notes" label="Admin Notes (Optional)">
        <textarea
          id="pause-admin-notes"
          rows={2}
          value={adminNotes}
          onChange={(e) => setAdminNotes(e.target.value)}
          placeholder="Record phone call or desk request details..."
          className="w-full rounded-xl border border-[#DCE1D7] bg-white px-3.5 py-2.5 text-sm text-[#202923] placeholder:text-[#8E9690] focus:border-[#173F35] focus:outline-none focus:ring-2 focus:ring-[#173F35]/15"
        />
      </FieldWrapper>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[#EFC8C8] bg-[#FCEEEE] px-3.5 py-2.5 text-xs font-medium text-[#A63A3A]"
        >
          {error}
        </div>
      )}

      <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button
          type="submit"
          variant="primary"
          disabled={!activePeriod || calculatedRemainingDays <= 0}
          leftIcon={<PauseCircle size={15} />}
          className="bg-[#9A5B13] hover:bg-[#824B0E]"
        >
          Confirm Pause ({calculatedRemainingDays} Days Frozen)
        </Button>
      </div>
    </form>
  );
}

/* ============================================================
 * RESUME MESS CONFIRMATION MODAL
 * ============================================================ */

interface ResumeMessModalProps {
  open: boolean;
  onClose: () => void;
  student: ManagedStudent | null;
  plan: MessPlan | null;
  billingSnapshot: ResolvedStudentBilling | null;
  onConfirmResume: (payload: {
    studentId: string;
    resumeEffectiveDate: string;
    adminNotes?: string;
  }) => string | null;
}

export function ResumeMessModal({
  open,
  onClose,
  student,
  plan,
  billingSnapshot,
  onConfirmResume,
}: ResumeMessModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Resume Student Mess"
      subtitle={
        student
          ? `${student.name} (${student.id}) · Continue frozen billing days`
          : undefined
      }
      maxWidthClass="sm:max-w-lg"
    >
      {student && billingSnapshot && (
        <ResumeMessForm
          key={`${student.id}-${open ? 'open' : 'closed'}`}
          student={student}
          plan={plan}
          billingSnapshot={billingSnapshot}
          onClose={onClose}
          onConfirmResume={onConfirmResume}
        />
      )}
    </Modal>
  );
}

function ResumeMessForm({
  student,
  plan,
  billingSnapshot,
  onClose,
  onConfirmResume,
}: {
  student: ManagedStudent;
  plan: MessPlan | null;
  billingSnapshot: ResolvedStudentBilling;
  onClose: () => void;
  onConfirmResume: ResumeMessModalProps['onConfirmResume'];
}) {
  const pauseDate = student.pauseEffectiveDate ?? getActualTodayIso();
  const frozenDays =
    billingSnapshot.pauseInfo?.frozenRemainingDays ??
    student.frozenRemainingDays ??
    0;
  const previousEndDate =
    billingSnapshot.pauseInfo?.previousCycleEndDate ??
    student.pausePreviousCycleEndDate;

  const todayIso = getActualTodayIso();
  const defaultResumeDate = todayIso < pauseDate ? pauseDate : todayIso;

  const [resumeDate, setResumeDate] = useState(defaultResumeDate);
  const [adminNotes, setAdminNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  const preview =
    isValidIsoDate(resumeDate) && frozenDays > 0 && resumeDate >= pauseDate
      ? calculatePausedBillingExtension({
          pauseEffectiveDate: pauseDate,
          resumeEffectiveDate: resumeDate,
          frozenRemainingDays: frozenDays,
        })
      : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const err = onConfirmResume({
      studentId: student.id,
      resumeEffectiveDate: resumeDate,
      adminNotes: adminNotes.trim() || undefined,
    });
    if (err) {
      setError(err);
      return;
    }
    onClose();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded-xl border border-[#DCE1D7] bg-[#F7F8F4] p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-sm font-semibold text-[#202923]">{student.name}</p>
            <p className="text-xs text-[#6B756E]">
              {student.id} · {student.hostel} · {plan?.name ?? student.planName}
            </p>
          </div>
          <StatusBadge variant="warning" dot>
            {frozenDays} days frozen
          </StatusBadge>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-[#E4E7DF] text-xs">
          <div>
            <p className="text-[#777F79]">Paused Since</p>
            <p className="font-semibold text-[#202923] mt-0.5">
              {formatShortDate(pauseDate)}
            </p>
          </div>
          <div>
            <p className="text-[#777F79]">Previous Cycle End</p>
            <p className="font-semibold text-[#202923] mt-0.5">
              {previousEndDate ? formatShortDate(previousEndDate) : '—'}
            </p>
          </div>
          <div>
            <p className="text-[#777F79]">Remaining Days</p>
            <p className="font-semibold text-[#173F35] mt-0.5">
              {frozenDays} days preserved
            </p>
          </div>
        </div>

        {student.pauseReason && (
          <p className="text-xs text-[#555E58] pt-1">
            Pause reason: <span className="font-medium">{student.pauseReason}</span>
          </p>
        )}
      </div>

      <InputField
        id="resume-effective-date"
        type="date"
        label="Resume Effective Date"
        required
        value={resumeDate}
        min={pauseDate}
        onChange={(e) => {
          setResumeDate(e.target.value);
          setError(null);
        }}
        hint={`Cannot be earlier than pause date (${formatShortDate(pauseDate)}).`}
      />

      {preview && (
        <div className="rounded-xl border border-[#C6E3D0] bg-[#EAF5EE] p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#1D6B44]">
            <ShieldCheck size={15} />
            Recalculated Billing Timeline Preview
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
            <div>
              <p className="text-[#4B6B58]">Remaining Service Window</p>
              <p className="font-semibold text-[#173F35] mt-0.5">
                {formatShortDate(resumeDate)} –{' '}
                {formatShortDate(preview.newEndDate)}
              </p>
            </div>
            <div>
              <p className="text-[#4B6B58]">New Billing End Date</p>
              <p className="font-semibold text-[#173F35] mt-0.5">
                {formatShortDate(preview.newEndDate)}
              </p>
            </div>
            <div>
              <p className="text-[#4B6B58]">Next Cycle Renewal</p>
              <p className="font-semibold text-[#173F35] mt-0.5">
                {formatShortDate(preview.nextRenewalDate)}
              </p>
            </div>
          </div>
          <p className="text-[11px] text-[#356349]">
            {preview.pausedDurationDays} paused calendar day
            {preview.pausedDurationDays === 1 ? '' : 's'} excluded — all{' '}
            {frozenDays} remaining paid days continue seamlessly.
          </p>
          {billingSnapshot.upcomingPeriod && (
            <p className="text-[11px] font-medium text-[#173F35] pt-0.5">
              Existing advance payment for Cycle #
              {billingSnapshot.upcomingPeriod.period.cycleNumber} will shift
              automatically to start on {formatShortDate(preview.nextRenewalDate)}.
            </p>
          )}
        </div>
      )}

      <FieldWrapper id="resume-admin-notes" label="Resume Notes (Optional)">
        <textarea
          id="resume-admin-notes"
          rows={2}
          value={adminNotes}
          onChange={(e) => setAdminNotes(e.target.value)}
          placeholder="Optional note when student returned to hostel..."
          className="w-full rounded-xl border border-[#DCE1D7] bg-white px-3.5 py-2.5 text-sm text-[#202923] placeholder:text-[#8E9690] focus:border-[#173F35] focus:outline-none focus:ring-2 focus:ring-[#173F35]/15"
        />
      </FieldWrapper>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[#EFC8C8] bg-[#FCEEEE] px-3.5 py-2.5 text-xs font-medium text-[#A63A3A]"
        >
          {error}
        </div>
      )}

      <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button
          type="submit"
          variant="primary"
          disabled={!preview}
          leftIcon={<PlayCircle size={15} />}
        >
          Confirm Resume Mess
        </Button>
      </div>
    </form>
  );
}

/* ============================================================
 * EDIT PAUSE DATE / SCHEDULE MODAL (AUDIT LOGGED)
 * ============================================================ */

interface EditPauseScheduleModalProps {
  open: boolean;
  onClose: () => void;
  student: ManagedStudent | null;
  billingSnapshot: ResolvedStudentBilling | null;
  onConfirmUpdate: (payload: {
    studentId: string;
    newPauseEffectiveDate: string;
    expectedResumeDate?: string;
    reason?: string;
    adminNotes?: string;
  }) => string | null;
}

export function EditPauseScheduleModal({
  open,
  onClose,
  student,
  billingSnapshot,
  onConfirmUpdate,
}: EditPauseScheduleModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Edit Pause Details"
      subtitle={
        student
          ? `${student.name} (${student.id}) · Recalculate frozen remaining days`
          : undefined
      }
      maxWidthClass="sm:max-w-md"
    >
      {student && billingSnapshot && student.isMessPaused && (
        <EditPauseScheduleForm
          key={`${student.id}-${student.pauseEffectiveDate}-${open ? 'open' : 'closed'}`}
          student={student}
          billingSnapshot={billingSnapshot}
          onClose={onClose}
          onConfirmUpdate={onConfirmUpdate}
        />
      )}
    </Modal>
  );
}

function EditPauseScheduleForm({
  student,
  billingSnapshot,
  onClose,
  onConfirmUpdate,
}: {
  student: ManagedStudent;
  billingSnapshot: ResolvedStudentBilling;
  onClose: () => void;
  onConfirmUpdate: EditPauseScheduleModalProps['onConfirmUpdate'];
}) {
  const activePeriod = billingSnapshot.currentPeriod?.period ?? null;
  const [newPauseDate, setNewPauseDate] = useState(
    student.pauseEffectiveDate ?? getActualTodayIso()
  );
  const [expectedResumeDate, setExpectedResumeDate] = useState(
    student.pauseExpectedResumeDate ?? ''
  );
  const [reason, setReason] = useState(student.pauseReason ?? '');
  const [adminNotes, setAdminNotes] = useState(student.pauseAdminNotes ?? '');
  const [error, setError] = useState<string | null>(null);

  const recalculatedDays =
    activePeriod && isValidIsoDate(newPauseDate)
      ? getRemainingBillingDays(activePeriod, newPauseDate)
      : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const err = onConfirmUpdate({
      studentId: student.id,
      newPauseEffectiveDate: newPauseDate,
      expectedResumeDate: expectedResumeDate.trim() || undefined,
      reason,
      adminNotes,
    });
    if (err) {
      setError(err);
      return;
    }
    onClose();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded-xl border border-[#DCE1D7] bg-[#F7F8F4] p-3.5 text-xs flex items-center justify-between gap-2">
        <div>
          <p className="text-[#777F79]">Recalculated Frozen Days</p>
          <p className="text-base font-bold text-[#9A5B13] mt-0.5">
            {recalculatedDays} days left
          </p>
        </div>
        {activePeriod && (
          <div className="text-right">
            <p className="text-[#777F79]">Cycle Range</p>
            <p className="font-semibold text-[#202923] mt-0.5">
              {formatBillingPeriodRange(
                activePeriod.startDate,
                activePeriod.endDate
              )}
            </p>
          </div>
        )}
      </div>

      <InputField
        id="edit-pause-effective-date"
        type="date"
        label="Pause Effective Date"
        required
        value={newPauseDate}
        min={activePeriod?.startDate}
        max={activePeriod?.endDate}
        onChange={(e) => {
          setNewPauseDate(e.target.value);
          setError(null);
        }}
      />

      <InputField
        id="edit-expected-resume-date"
        type="date"
        label="Expected Return Date (Optional)"
        value={expectedResumeDate}
        min={newPauseDate}
        onChange={(e) => {
          setExpectedResumeDate(e.target.value);
          setError(null);
        }}
      />

      <InputField
        id="edit-pause-reason"
        type="text"
        label="Pause Reason"
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder="Reason for pause"
      />

      <FieldWrapper id="edit-pause-notes" label="Admin Notes">
        <textarea
          id="edit-pause-notes"
          rows={2}
          value={adminNotes}
          onChange={(e) => setAdminNotes(e.target.value)}
          className="w-full rounded-xl border border-[#DCE1D7] bg-white px-3.5 py-2.5 text-sm text-[#202923] focus:border-[#173F35] focus:outline-none focus:ring-2 focus:ring-[#173F35]/15"
        />
      </FieldWrapper>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[#EFC8C8] bg-[#FCEEEE] px-3.5 py-2.5 text-xs font-medium text-[#A63A3A]"
        >
          {error}
        </div>
      )}

      <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button
          type="submit"
          variant="primary"
          disabled={recalculatedDays <= 0}
          leftIcon={<CalendarClock size={15} />}
        >
          Save Pause Update
        </Button>
      </div>
    </form>
  );
}
