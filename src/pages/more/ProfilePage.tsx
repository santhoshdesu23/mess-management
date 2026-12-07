import {
  AlertCircle,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  History,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Phone,
  Send,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Timer,
  User,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import type {
  MealPreference,
  MessPlan,
  ProfileEditRequest,
  StudentProfile,
} from '../../types';
import { formatCurrencyINR } from '../../lib/dateUtils';
import { formatIncludedMeals } from '../../lib/planUtils';
import {
  formatCountdownMmSs,
  formatTimestampDateTime,
  formatTimestampTimeOnly,
  type ResolvedStudentPermission,
  type StudentEditablePayload,
} from '../../lib/profilePermissionService';
import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { InputField, SelectField, TextareaField } from '../../components/ui/FormField';
import { Modal } from '../../components/ui/Modal';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { MoreBackBar } from './MoreBackBar';

interface ProfilePageProps {
  student: StudentProfile;
  assignedPlan?: MessPlan | null;
  initialEditMode?: boolean;
  permission: ResolvedStudentPermission;
  editRequests: ProfileEditRequest[];
  onBack: () => void;
  onSubmitEditRequest: (payload: {
    reason: string;
    description?: string;
  }) => boolean;
  onUpdateProfile: (
    updated: Partial<StudentEditablePayload> & Record<string, unknown>
  ) => { ok: boolean; code?: string; message?: string };
  onRequestLogout: () => void;
}

const QUICK_REASONS = [
  'Update room number or hostel',
  'Update phone number',
  'Correct full name spelling',
  'Replace profile photo',
];

export function ProfilePage({
  student,
  assignedPlan,
  initialEditMode = false,
  permission,
  editRequests,
  onBack,
  onSubmitEditRequest,
  onUpdateProfile,
  onRequestLogout,
}: ProfilePageProps) {
  const canEdit = permission.canEdit;

  const [editing, setEditing] = useState(() => Boolean(initialEditMode && canEdit));
  const [name, setName] = useState(student.name);
  const [email, setEmail] = useState(student.email);
  const [phone, setPhone] = useState(student.phone);
  const [hostel, setHostel] = useState(student.hostel);
  const [roomNumber, setRoomNumber] = useState(student.roomNumber);
  const [courseYear, setCourseYear] = useState(student.courseYear);
  const [mealPreference, setMealPreference] = useState<MealPreference>(
    student.mealPreference
  );
  const [avatarPreview, setAvatarPreview] = useState<string | null>(
    student.avatarUrl
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saveRejectionMsg, setSaveRejectionMsg] = useState<string | null>(null);

  // Request Profile Edit Modal state
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [reqReason, setReqReason] = useState('');
  const [reqDescription, setReqDescription] = useState('');
  const [reqError, setReqError] = useState('');

  const isEditingActive = editing && canEdit;
  const expiredDuringEdit = editing && !canEdit;
  const displayedRejectionMsg =
    saveRejectionMsg ??
    (expiredDuringEdit
      ? 'Editing time expired. Your profile has been locked automatically — any unsaved edits were discarded.'
      : null);

  const startEdit = () => {
    if (!permission.canEdit) {
      setSaveRejectionMsg(
        'Profile is locked. Administrator approval is required before editing.'
      );
      return;
    }
    setSaveRejectionMsg(null);
    setName(student.name);
    setEmail(student.email);
    setPhone(student.phone);
    setHostel(student.hostel);
    setRoomNumber(student.roomNumber);
    setCourseYear(student.courseYear);
    setMealPreference(student.mealPreference);
    setAvatarPreview(student.avatarUrl);
    setErrors({});
    setEditing(true);
  };

  const handlePhotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (!permission.canEdit) {
      setErrors((prev) => ({
        ...prev,
        photo: 'Profile photo replacement is disabled while your profile is locked.',
      }));
      return;
    }
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrors((prev) => ({
        ...prev,
        photo: 'Please upload a valid image file (JPG, PNG, or WebP).',
      }));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && permission.canEdit) {
        setAvatarPreview(reader.result);
        setErrors((prev) => {
          const next = { ...prev };
          delete next.photo;
          return next;
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    if (!permission.canEdit) {
      setEditing(false);
      setSaveRejectionMsg(
        'Editing time expired. Your profile has been locked automatically and this update was rejected.'
      );
      return;
    }

    const nextErrors: Record<string, string> = {};
    if (!name.trim() || name.trim().length < 2) {
      nextErrors.name = 'Full name is required.';
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (phone.replace(/\D/g, '').length < 10) {
      nextErrors.phone = 'Enter a valid 10-digit phone number.';
    }
    if (!hostel.trim()) {
      nextErrors.hostel = 'Hostel name is required.';
    }
    if (!roomNumber.trim()) {
      nextErrors.roomNumber = 'Room number is required.';
    }
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length === 0) {
      const result = onUpdateProfile({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        hostel: hostel.trim(),
        roomNumber: roomNumber.trim(),
        courseYear: courseYear.trim(),
        mealPreference,
        avatarUrl: avatarPreview,
      });

      if (!result.ok) {
        setEditing(false);
        setSaveRejectionMsg(
          result.message ??
            'Profile update rejected because editing permission is no longer valid.'
        );
        return;
      }

      setSaveRejectionMsg(null);
      setEditing(false);
    }
  };

  const openRequestModal = () => {
    if (permission.pendingRequest || permission.canEdit) return;
    setReqReason('');
    setReqDescription('');
    setReqError('');
    setSaveRejectionMsg(null);
    setRequestModalOpen(true);
  };

  const handleRequestSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!reqReason.trim() || reqReason.trim().length < 4) {
      setReqError('Please enter the reason for requesting profile changes.');
      return;
    }
    const created = onSubmitEditRequest({
      reason: reqReason.trim(),
      description: reqDescription.trim() || undefined,
    });
    if (created) {
      setRequestModalOpen(false);
      setReqReason('');
      setReqDescription('');
    }
  };

  const renderRequestStatusBadge = (status: ProfileEditRequest['status']) => {
    if (status === 'Pending') {
      return (
        <StatusBadge variant="warning" dot>
          Pending
        </StatusBadge>
      );
    }
    if (status === 'Approved') {
      return (
        <StatusBadge variant="success" dot>
          Approved
        </StatusBadge>
      );
    }
    if (status === 'Completed') {
      return (
        <StatusBadge variant="forest" dot>
          Completed
        </StatusBadge>
      );
    }
    if (status === 'Rejected') {
      return (
        <StatusBadge variant="error" dot>
          Rejected
        </StatusBadge>
      );
    }
    return (
      <StatusBadge variant="neutral" dot>
        Expired
      </StatusBadge>
    );
  };

  const isFinalSeconds = canEdit && permission.remainingMs <= 60_000;
  const countdownText = formatCountdownMmSs(permission.remainingMs);
  const canRequestEdit = !canEdit && !permission.pendingRequest;

  const lockBadge = canEdit ? (
    <StatusBadge variant="success" dot>
      Edit Permission Active
    </StatusBadge>
  ) : permission.lockStatus === 'Permission Expired' ? (
    <StatusBadge variant="warning" dot>
      Permission Expired
    </StatusBadge>
  ) : (
    <StatusBadge variant="neutral" dot>
      Locked
    </StatusBadge>
  );

  return (
    <div className="space-y-6">
      <MoreBackBar
        title="My Profile"
        subtitle="Your registered student details, profile protection, and mess plan"
        onBack={onBack}
        action={
          canEdit ? (
            !editing && (
              <Button
                variant="primary"
                size="sm"
                leftIcon={<Edit3 size={15} />}
                onClick={startEdit}
              >
                Edit Profile ({countdownText})
              </Button>
            )
          ) : canRequestEdit ? (
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Lock size={15} />}
              onClick={openRequestModal}
            >
              Request Profile Edit
            </Button>
          ) : (
            <StatusBadge variant="warning" dot>
              Request Pending
            </StatusBadge>
          )
        }
      />

      {/* Active 5-Minute Edit Window Banner */}
      {canEdit && (
        <Card
          padding="md"
          className={`border-2 ${
            isFinalSeconds
              ? 'border-[#E3B469] bg-[#FDF4E3]/85'
              : 'border-[#173F35] bg-[#EEF3EB]/85'
          }`}
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                  isFinalSeconds
                    ? 'bg-[#FCE8C3] text-[#9A5B13]'
                    : 'bg-[#173F35] text-white'
                }`}
              >
                <Timer size={20} aria-hidden="true" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-bold text-[#202923]">
                    Profile Editing Enabled
                  </h3>
                  <StatusBadge variant="success" dot>
                    Edit Permission Active
                  </StatusBadge>
                </div>
                <p className="mt-1 text-xs sm:text-sm text-[#414B44]">
                  You have 5 minutes to update your profile. Permission expires at{' '}
                  <span className="font-semibold text-[#173F35]">
                    {formatTimestampTimeOnly(permission.expiresAt)}
                  </span>
                  .
                </p>
                {permission.activeRequest?.updatesLog &&
                  permission.activeRequest.updatesLog.length > 0 && (
                    <p className="mt-1 text-xs font-medium text-[#1D6B44]">
                      Changes saved — you can continue refining your profile during
                      the remaining window time.
                    </p>
                  )}
              </div>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-3">
              <div
                aria-live="polite"
                className={`flex items-center gap-2 rounded-xl border px-4 py-2 ${
                  isFinalSeconds
                    ? 'border-[#E3B469] bg-white text-[#9A5B13]'
                    : 'border-[#C5DDD1] bg-white text-[#173F35]'
                }`}
              >
                <Clock size={16} aria-hidden="true" />
                <span className="text-lg font-bold tabular-nums tracking-tight">
                  {countdownText}
                </span>
              </div>

              {!editing && (
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<Edit3 size={15} />}
                  onClick={startEdit}
                >
                  Edit Profile
                </Button>
              )}
            </div>
          </div>
        </Card>
      )}

      {/* Pending Request Banner */}
      {!canEdit && permission.pendingRequest && (
        <Card padding="md" className="border-[#F0D7A7] bg-[#FDF4E3]/75">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#9A5B13] border border-[#F0D7A7]">
                <Clock size={18} aria-hidden="true" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm sm:text-base font-bold text-[#202923]">
                    Profile Edit Request Pending
                  </h3>
                  <StatusBadge variant="warning" dot>
                    Pending
                  </StatusBadge>
                </div>
                <p className="mt-1 text-xs sm:text-sm text-[#5E4A24]">
                  Your request has been submitted to the administrator. You will be
                  notified when it is reviewed.
                </p>
                <div className="mt-2.5 rounded-xl border border-[#F0D7A7] bg-white/80 px-3 py-2 text-xs text-[#414B44]">
                  <span className="font-semibold text-[#202923]">Reason:</span>{' '}
                  {permission.pendingRequest.reason}
                  {permission.pendingRequest.requestedChangesDescription && (
                    <span className="block mt-0.5 text-[#6B756E]">
                      {permission.pendingRequest.requestedChangesDescription}
                    </span>
                  )}
                  <span className="block mt-1 text-[11px] text-[#777F79]">
                    Request {permission.pendingRequest.id} · Submitted{' '}
                    {formatTimestampDateTime(permission.pendingRequest.submittedAt)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Editing Time Expired Banner */}
      {!canEdit &&
        !permission.pendingRequest &&
        permission.lockStatus === 'Permission Expired' && (
          <Card padding="md" className="border-[#EFC8C8] bg-[#FCEEEE]/65">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#A63A3A] border border-[#EFC8C8]">
                  <ShieldAlert size={18} aria-hidden="true" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm sm:text-base font-bold text-[#202923]">
                      Editing Time Expired
                    </h3>
                    <StatusBadge variant="warning" dot>
                      Permission Expired
                    </StatusBadge>
                    <StatusBadge variant="neutral" dot>
                      Profile Locked
                    </StatusBadge>
                  </div>
                  <p className="mt-1 text-xs sm:text-sm text-[#6B2D2D]">
                    Your profile has been locked automatically. If you need another
                    correction, submit a new request to the administrator.
                  </p>
                  {permission.latestFinishedWindowRequest?.status === 'Completed' && (
                    <p className="mt-1 text-xs font-medium text-[#1D6B44]">
                      Changes saved during your previous window remain preserved.
                    </p>
                  )}
                </div>
              </div>

              <Button
                variant="primary"
                size="sm"
                leftIcon={<Lock size={15} />}
                onClick={openRequestModal}
                className="shrink-0"
              >
                Request Profile Edit
              </Button>
            </div>
          </Card>
        )}

      {/* Rejected Request Notice */}
      {!canEdit &&
        !permission.pendingRequest &&
        permission.latestRejectedRequest && (
          <Card padding="md" className="border-[#EFC8C8] bg-[#FCEEEE]/60">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#A63A3A] border border-[#EFC8C8]">
                  <XCircle size={18} aria-hidden="true" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm sm:text-base font-bold text-[#202923]">
                      Profile Edit Request Rejected
                    </h3>
                    <StatusBadge variant="error" dot>
                      Rejected
                    </StatusBadge>
                  </div>
                  <p className="mt-1 text-xs sm:text-sm text-[#6B2D2D]">
                    {permission.latestRejectedRequest.rejectionReason ||
                      'Your recent request to edit profile details was declined by the administrator.'}
                  </p>
                  <p className="mt-1 text-[11px] text-[#7A4444]">
                    Reviewed{' '}
                    {formatTimestampDateTime(
                      permission.latestRejectedRequest.decidedAt
                    )}{' '}
                    · Profile remains locked
                  </p>
                </div>
              </div>

              <Button
                variant="secondary"
                size="sm"
                leftIcon={<Lock size={15} />}
                onClick={openRequestModal}
                className="shrink-0"
              >
                Request Profile Edit
              </Button>
            </div>
          </Card>
        )}

      {/* Standard Profile Locked State Banner */}
      {!canEdit &&
        !permission.pendingRequest &&
        permission.lockStatus === 'Locked' &&
        !permission.latestRejectedRequest && (
          <Card padding="md" className="border-[#DCE5D8] bg-[#FAFBF8]">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF3EB] text-[#173F35] border border-[#D4E0CD]">
                  <Lock size={18} aria-hidden="true" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm sm:text-base font-bold text-[#202923]">
                      Profile Locked
                    </h3>
                    <StatusBadge variant="neutral" dot>
                      Protected
                    </StatusBadge>
                  </div>
                  <p className="mt-1 text-xs sm:text-sm text-[#414B44]">
                    Your profile information is currently protected. You cannot edit
                    your personal details directly.
                  </p>
                  <p className="mt-1 text-xs text-[#6B756E]">
                    Administrator permission is required to make updates. Approved
                    requests grant a temporary 5-minute editing window.
                  </p>
                </div>
              </div>

              <Button
                variant="primary"
                size="sm"
                leftIcon={<Lock size={15} />}
                onClick={openRequestModal}
                className="shrink-0"
              >
                Request Profile Edit
              </Button>
            </div>
          </Card>
        )}

      {/* Rejected / Expired Save Attempt Alert */}
      {displayedRejectionMsg && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-[#EFC8C8] bg-[#FCEEEE] px-4 py-3 text-xs sm:text-sm font-medium text-[#A63A3A]"
        >
          <AlertCircle size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{displayedRejectionMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Identity Summary Card */}
        <Card className="lg:col-span-4 flex flex-col items-center text-center" padding="lg">
          <Avatar
            name={isEditingActive ? name || student.name : student.name}
            src={isEditingActive ? avatarPreview : student.avatarUrl}
            size="xl"
          />

          {/* Photo upload strictly allowed ONLY during an active verified edit window */}
          {isEditingActive && (
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <label className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#D4E0CD] bg-[#EEF3EB] px-3 text-xs font-semibold text-[#173F35] hover:bg-[#E1EADA] cursor-pointer">
                <Camera size={14} aria-hidden="true" />
                <span>Change Photo</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="sr-only"
                />
              </label>
              {avatarPreview && (
                <button
                  type="button"
                  onClick={() => setAvatarPreview(null)}
                  className="inline-flex h-8 items-center rounded-lg border border-[#E8EBE5] bg-white px-2.5 text-xs font-medium text-[#5E6761] hover:text-[#A63A3A] cursor-pointer"
                >
                  Remove
                </button>
              )}
            </div>
          )}

          {!canEdit && (
            <p className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#6B756E]">
              <Lock size={11} aria-hidden="true" />
              Photo locked against edits
            </p>
          )}

          {errors.photo && (
            <p role="alert" className="mt-2 text-xs font-medium text-[#A63A3A]">
              {errors.photo}
            </p>
          )}

          <h3 className="mt-4 text-lg font-bold text-[#202923]">
            {student.name}
          </h3>
          <p className="text-xs font-semibold text-[#173F35] mt-0.5">
            Student ID: {student.id}
          </p>

          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {student.approvalState === 'Pending Approval' ? (
              <StatusBadge variant="warning" dot>
                Pending Approval
              </StatusBadge>
            ) : (
              <StatusBadge variant="success" dot>
                Verified Student
              </StatusBadge>
            )}
            <StatusBadge variant="sage">{student.mealPreference}</StatusBadge>
            {lockBadge}
          </div>

          <div className="mt-5 w-full border-t border-[#E8EBE5] pt-4 text-left space-y-2.5 text-xs text-[#5E6761]">
            <div className="flex items-center justify-between gap-2">
              <span>Current Plan</span>
              <span className="font-semibold text-[#202923] text-right">
                {assignedPlan ? assignedPlan.name : 'Plan not assigned'}
              </span>
            </div>
            {assignedPlan && (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span>Monthly Fee</span>
                  <span className="font-semibold text-[#173F35]">
                    {formatCurrencyINR(assignedPlan.monthlyPrice)} /{' '}
                    {assignedPlan.billingDuration}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span>Included Meals</span>
                  <span className="font-medium text-[#202923] text-right">
                    {formatIncludedMeals(assignedPlan.includedMeals)}
                  </span>
                </div>
              </>
            )}
            <div className="flex items-center justify-between gap-2">
              <span>Hostel</span>
              <span className="font-medium text-[#202923]">
                {student.hostel} · {student.roomNumber}
              </span>
            </div>
            {student.lastProfileUpdatedAt && (
              <div className="flex items-center justify-between gap-2 border-t border-[#E8EBE5] pt-2">
                <span>Last Profile Update</span>
                <span className="font-medium text-[#173F35] text-right">
                  {formatTimestampDateTime(student.lastProfileUpdatedAt)}
                </span>
              </div>
            )}
          </div>
        </Card>

        {/* Right Details OR Active Timed Edit Form */}
        <Card className="lg:col-span-8" padding="lg">
          {!isEditingActive ? (
            <div className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-[#202923]">
                    Student Information
                  </h3>
                  <p className="text-xs text-[#6B756E] mt-0.5">
                    Read-only view protected against unauthorized changes.
                  </p>
                </div>
                {lockBadge}
              </div>

              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-[#E8EBE5] bg-[#FAFBF7] p-3.5">
                  <dt className="flex items-center gap-1.5 text-xs font-medium text-[#6B756E]">
                    <User size={13} aria-hidden="true" /> Full Name
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-[#202923]">
                    {student.name}
                  </dd>
                </div>

                <div className="rounded-xl border border-[#E8EBE5] bg-[#FAFBF7] p-3.5">
                  <dt className="flex items-center gap-1.5 text-xs font-medium text-[#6B756E]">
                    <Shield size={13} aria-hidden="true" /> Student ID
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-[#173F35] tabular-nums">
                    {student.id}
                  </dd>
                </div>

                <div className="rounded-xl border border-[#E8EBE5] bg-[#FAFBF7] p-3.5">
                  <dt className="flex items-center gap-1.5 text-xs font-medium text-[#6B756E]">
                    <Mail size={13} aria-hidden="true" /> Email Address
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-[#202923] break-all">
                    {student.email}
                  </dd>
                </div>

                <div className="rounded-xl border border-[#E8EBE5] bg-[#FAFBF7] p-3.5">
                  <dt className="flex items-center gap-1.5 text-xs font-medium text-[#6B756E]">
                    <Phone size={13} aria-hidden="true" /> Phone Number
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-[#202923]">
                    {student.phone}
                  </dd>
                </div>

                <div className="rounded-xl border border-[#E8EBE5] bg-[#FAFBF7] p-3.5">
                  <dt className="flex items-center gap-1.5 text-xs font-medium text-[#6B756E]">
                    <MapPin size={13} aria-hidden="true" /> Hostel & Room
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-[#202923]">
                    {student.hostel} · {student.roomNumber}
                  </dd>
                </div>

                <div className="rounded-xl border border-[#E8EBE5] bg-[#FAFBF7] p-3.5">
                  <dt className="text-xs font-medium text-[#6B756E]">
                    Academic Program
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-[#202923]">
                    {student.courseYear}
                  </dd>
                </div>
              </dl>

              <div className="rounded-xl border border-[#E8EBE5] bg-[#FAFBF8] px-4 py-3 text-xs text-[#5E6761] flex items-start gap-2.5">
                <ShieldCheck
                  size={16}
                  className="mt-0.5 shrink-0 text-[#173F35]"
                  aria-hidden="true"
                />
                <span>
                  Student ID, approval status, assigned mess plan, payment ledger,
                  and attendance records are controlled solely by the Majestic Mess
                  administrator.
                </span>
              </div>

              <div className="sm:hidden">
                {canEdit ? (
                  <Button
                    variant="primary"
                    fullWidth
                    leftIcon={<Edit3 size={15} />}
                    onClick={startEdit}
                  >
                    Edit Profile ({countdownText} left)
                  </Button>
                ) : canRequestEdit ? (
                  <Button
                    variant="primary"
                    fullWidth
                    leftIcon={<Lock size={15} />}
                    onClick={openRequestModal}
                  >
                    Request Profile Edit
                  </Button>
                ) : null}
              </div>
            </div>
          ) : (
            <form onSubmit={handleSave} noValidate className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-[#202923]">
                    Edit Student Profile
                  </h3>
                  <p className="text-xs text-[#6B756E] mt-0.5">
                    Save changes before the 5-minute permission window closes. Saving
                    does not restart the timer.
                  </p>
                </div>
                <StatusBadge variant={isFinalSeconds ? 'warning' : 'success'} dot>
                  {countdownText} remaining
                </StatusBadge>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <InputField
                  id="profile-name"
                  label="Full Name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  error={errors.name}
                />
                <InputField
                  id="profile-email"
                  label="Email Address"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  error={errors.email}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <InputField
                  id="profile-phone"
                  label="Phone Number"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  error={errors.phone}
                />
                <InputField
                  id="profile-course"
                  label="Course & Year"
                  value={courseYear}
                  onChange={(e) => setCourseYear(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <InputField
                  id="profile-hostel"
                  label="Hostel"
                  type="text"
                  required
                  placeholder="Enter your hostel name"
                  value={hostel}
                  onChange={(e) => setHostel(e.target.value)}
                  error={errors.hostel}
                />
                <InputField
                  id="profile-room"
                  label="Room Number"
                  required
                  value={roomNumber}
                  onChange={(e) => setRoomNumber(e.target.value)}
                  error={errors.roomNumber}
                />
                <SelectField
                  id="profile-pref"
                  label="Meal Preference"
                  value={mealPreference}
                  onChange={(e) =>
                    setMealPreference(e.target.value as MealPreference)
                  }
                >
                  <option value="Vegetarian">Vegetarian</option>
                  <option value="Non-Vegetarian">Non-Vegetarian</option>
                  <option value="Jain">Jain</option>
                </SelectField>
              </div>

              {/* System-controlled read-only notice */}
              <div className="rounded-xl border border-[#DCE5D8] bg-[#EEF3EB]/50 p-3 text-xs text-[#414B44]">
                <span className="font-semibold text-[#173F35]">
                  Protected System Fields:
                </span>{' '}
                Student ID ({student.id}), Assigned Mess Plan (
                {assignedPlan?.name ?? 'Plan not assigned'}), Approval Status,
                Attendance, and Payment records cannot be altered here.
              </div>

              <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditing(false)}
                  className="w-full sm:w-auto"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  leftIcon={<Check size={15} />}
                  className="w-full sm:w-auto"
                >
                  Save Changes
                </Button>
              </div>
            </form>
          )}
        </Card>
      </div>

      {/* Student's Own Profile Edit Request History */}
      <Card padding="lg">
        <div className="flex items-center justify-between gap-3 border-b border-[#E8EBE5] pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF3EB] text-[#173F35]">
              <History size={18} aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#202923]">
                Your Profile Edit Request History
              </h3>
              <p className="text-xs text-[#6B756E]">
                Audit trail of your permission requests, admin reviews, and profile
                updates
              </p>
            </div>
          </div>
          <StatusBadge variant="neutral">{editRequests.length} Total</StatusBadge>
        </div>

        {editRequests.length === 0 ? (
          <div className="py-6 text-center text-xs sm:text-sm text-[#6B756E]">
            No profile edit requests submitted yet. Use{' '}
            <span className="font-semibold text-[#173F35]">
              Request Profile Edit
            </span>{' '}
            whenever registration information needs correction.
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {editRequests.map((req) => (
              <div
                key={req.id}
                className="rounded-xl border border-[#E8EBE5] bg-[#FAFBF8] p-4 space-y-2"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-[#173F35] tabular-nums">
                        {req.id}
                      </span>
                      {renderRequestStatusBadge(req.status)}
                    </div>
                    <p className="mt-1 text-sm font-semibold text-[#202923]">
                      {req.reason}
                    </p>
                    {req.requestedChangesDescription && (
                      <p className="mt-0.5 text-xs text-[#5E6761]">
                        {req.requestedChangesDescription}
                      </p>
                    )}
                  </div>
                  <span className="text-[11px] text-[#6B756E]">
                    Submitted {formatTimestampDateTime(req.submittedAt)}
                  </span>
                </div>

                {req.rejectionReason && (
                  <p className="rounded-lg border border-[#EFC8C8] bg-[#FCEEEE]/60 px-3 py-2 text-xs text-[#A63A3A]">
                    <span className="font-semibold">Admin Reason:</span>{' '}
                    {req.rejectionReason}
                  </p>
                )}

                {req.permissionStartAt && req.permissionExpiresAt && (
                  <p className="text-xs text-[#5E6761]">
                    Edit window: {formatTimestampTimeOnly(req.permissionStartAt)} –{' '}
                    {formatTimestampTimeOnly(req.permissionExpiresAt)}
                    {req.profileUpdatedAt && (
                      <span className="ml-2 font-medium text-[#1D6B44]">
                        · Saved {formatTimestampDateTime(req.profileUpdatedAt)}
                      </span>
                    )}
                  </p>
                )}

                {req.changedFields && req.changedFields.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {req.changedFields.map((ch) => (
                      <span
                        key={`${req.id}-${ch.field}`}
                        className="inline-flex items-center gap-1 rounded-full border border-[#C6E3D0] bg-[#EAF5EE] px-2.5 py-0.5 text-[11px] font-medium text-[#1D6B44]"
                      >
                        <CheckCircle2 size={11} aria-hidden="true" />
                        {ch.label}: {ch.newValue}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Mobile Log Out Action */}
      <div className="lg:hidden pt-2">
        <Card padding="md" className="border-[#EFC8C8] bg-[#FFFDFD]">
          <div className="space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-[#202923]">
                Account Session
              </h3>
              <p className="mt-0.5 text-xs text-[#6B756E]">
                Sign out of your Majestic Mess student portal on this device.
              </p>
            </div>
            <Button
              variant="danger"
              fullWidth
              leftIcon={<LogOut size={16} />}
              onClick={onRequestLogout}
            >
              Log out of Account
            </Button>
          </div>
        </Card>
      </div>

      {/* Request Profile Edit Permission Modal */}
      <Modal
        open={requestModalOpen}
        onClose={() => setRequestModalOpen(false)}
        title="Request Profile Edit Permission"
        subtitle="Admin approval unlocks profile editing for exactly 5 minutes."
      >
        <form onSubmit={handleRequestSubmit} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-[#5E6761]">Quick suggestions</p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_REASONS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setReqReason(preset);
                    setReqError('');
                  }}
                  className="rounded-full border border-[#DCE1D7] bg-[#FAFBF8] px-2.5 py-1 text-[11px] font-medium text-[#414B44] hover:border-[#173F35] hover:bg-[#EEF3EB] hover:text-[#173F35] cursor-pointer"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <InputField
            id="req-edit-reason"
            label="Reason for requesting changes"
            required
            placeholder="e.g., Hostel room changed after allotment update"
            value={reqReason}
            onChange={(e) => {
              setReqReason(e.target.value);
              if (reqError) setReqError('');
            }}
            error={reqError}
          />

          <TextareaField
            id="req-edit-desc"
            label="Description of information needing correction"
            rows={3}
            placeholder="Optional: specify the fields and corrected values for admin review..."
            value={reqDescription}
            onChange={(e) => setReqDescription(e.target.value)}
            hint="Optional details help the administrator review your request faster."
          />

          <div className="rounded-xl border border-[#DCE5D8] bg-[#EEF3EB]/60 p-3 text-xs text-[#414B44] flex items-start gap-2">
            <Lock size={14} className="mt-0.5 shrink-0 text-[#173F35]" aria-hidden="true" />
            <span>
              Your profile stays locked while this request is reviewed. Once approved,
              you will receive a 5-minute window to update your details and photo.
            </span>
          </div>

          <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setRequestModalOpen(false)}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              leftIcon={<Send size={15} />}
              className="w-full sm:w-auto"
            >
              Submit Request
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
