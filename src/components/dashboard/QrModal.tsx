import { QRCodeSVG } from 'qrcode.react';
import { Lock, PauseCircle, ShieldCheck } from 'lucide-react';
import type { MessPlan, StudentProfile } from '../../types';
import type { ResolvedStudentBilling } from '../../lib/billingUtils';
import { formatShortDate } from '../../lib/dateUtils';
import { formatIncludedMeals } from '../../lib/planUtils';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { StatusBadge } from '../ui/StatusBadge';

interface QrModalProps {
  open: boolean;
  onClose: () => void;
  student: StudentProfile;
  assignedPlan?: MessPlan | null;
  billing?: ResolvedStudentBilling;
}

export function QrModal({
  open,
  onClose,
  student,
  assignedPlan,
  billing,
}: QrModalProps) {
  const isNotStarted = billing?.activationState === 'not-started';
  const isPaused = Boolean(billing?.isPaused);
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Meal Attendance QR Pass"
      subtitle={
        isPaused
          ? 'QR meal access is temporarily suspended while your mess is paused'
          : 'Show this QR code to the mess admin for meal check-in'
      }
      maxWidthClass="sm:max-w-md"
    >
      <div className="flex flex-col items-center text-center">
        <div className="flex w-full items-center justify-between rounded-2xl border border-[#E8EBE5] bg-[#FAFBF7] p-3.5">
          <div className="flex items-center gap-3 text-left">
            <Avatar name={student.name} src={student.avatarUrl} size="md" />
            <div>
              <p className="text-sm font-semibold text-[#202923]">{student.name}</p>
              <p className="text-xs font-medium text-[#6B756E]">
                ID: {student.id} · {student.hostel}
              </p>
            </div>
          </div>
          <StatusBadge
            variant={
              isPaused
                ? 'warning'
                : isNotStarted
                  ? 'warning'
                  : assignedPlan?.isActive
                    ? 'success'
                    : 'warning'
            }
            dot
          >
            {isPaused
              ? 'Mess Paused'
              : isNotStarted && billing?.serviceStartDate
                ? `Starts ${formatShortDate(billing.serviceStartDate)}`
                : assignedPlan
                  ? 'Active Plan'
                  : 'No Plan'}
          </StatusBadge>
        </div>

        {isPaused && billing?.pauseInfo ? (
          <div className="my-5 w-full rounded-3xl border-2 border-[#F0D7A7] bg-[#FDF4E3]/65 p-6 text-center space-y-3">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-white border border-[#F0D7A7] text-[#9A5B13]">
              <Lock size={28} aria-hidden="true" />
            </div>
            <div>
              <p className="text-base font-bold text-[#7D490D]">
                Mess Paused — QR Pass Disabled
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#7D490D]">
                Your mess subscription is temporarily paused. Please contact the
                admin when you are ready to resume.
              </p>
            </div>
            <div className="rounded-xl bg-white/85 border border-[#F0D7A7] p-3 text-xs text-[#202923] space-y-1">
              <p>
                Paused On:{' '}
                <span className="font-semibold">
                  {formatShortDate(billing.pauseInfo.pauseEffectiveDate)}
                </span>
              </p>
              <p>
                Frozen Remaining Days:{' '}
                <span className="font-bold text-[#9A5B13]">
                  {billing.pauseInfo.frozenRemainingDays} days
                </span>
              </p>
            </div>
          </div>
        ) : (
          <div className="my-5 rounded-3xl border-2 border-[#173F35]/15 bg-white p-5 shadow-xs">
            <QRCodeSVG
              value={student.qrPayload}
              size={232}
              bgColor="#FFFFFF"
              fgColor="#12352D"
              level="M"
              marginSize={3}
              title={`Demo QR Pass for ${student.name} (${student.id})`}
            />
          </div>
        )}

        <p className="text-sm font-medium text-[#173F35]">
          {isPaused
            ? 'Scanning is blocked until admin resumes your subscription'
            : isNotStarted && billing?.serviceStartDate
              ? `QR pass activates on ${formatShortDate(billing.serviceStartDate)}`
              : 'Show this QR code for meal attendance'}
        </p>
        <p className="mt-1 text-xs text-[#6B756E]">
          {isPaused && billing?.pauseInfo
            ? `${assignedPlan?.name ?? 'Assigned Plan'} · ${
                billing.pauseInfo.frozenRemainingDays
              } remaining days safely frozen`
            : assignedPlan
              ? isNotStarted && billing?.scheduledPreviewCycle
                ? `${assignedPlan.name} (${formatIncludedMeals(
                    assignedPlan.includedMeals
                  )}) · Starts in ${billing.daysUntilServiceStart} days`
                : `${assignedPlan.name} (${formatIncludedMeals(
                    assignedPlan.includedMeals
                  )}) · ${
                    billing?.daysRemaining ?? student.daysRemaining
                  } days remaining`
              : 'Plan not assigned — contact mess administrator'}
        </p>

        <div className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#DCE5D8] bg-[#EEF3EB]/70 px-3 py-2 text-xs text-[#173F35]">
          {isPaused ? (
            <PauseCircle size={15} className="shrink-0 text-[#9A5B13]" aria-hidden="true" />
          ) : (
            <ShieldCheck size={15} className="shrink-0" aria-hidden="true" />
          )}
          <span>
            {isPaused
              ? 'Paused Subscriptions Freeze Remaining Billing Days Automatically'
              : 'Simulated Demo QR Code — For UI Prototype Demonstration'}
          </span>
        </div>

        <Button
          variant="primary"
          fullWidth
          onClick={onClose}
          className="mt-5"
        >
          Done
        </Button>
      </div>
    </Modal>
  );
}
