import { Calendar, Check, Info } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import type { MessPlan, StudentApplication } from '../../types';
import {
  calculateCycleEndDate,
  calculateNextCycleStartDate,
  formatBillingPeriodRange,
  isValidIsoDate,
} from '../../lib/billingUtils';
import {
  formatCurrencyINR,
  formatShortDate,
  getActualTodayIso,
} from '../../lib/dateUtils';
import { formatIncludedMeals } from '../../lib/planUtils';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/Button';
import { InputField, SelectField } from '../ui/FormField';
import { Modal } from '../ui/Modal';

interface ApproveApplicationModalProps {
  application: StudentApplication | null;
  plans: MessPlan[];
  onClose: () => void;
  onConfirmApprove: (
    applicationId: string,
    assignedPlanId: string,
    messServiceStartDate: string,
    firstBillingCycleStartDate: string
  ) => void;
}

export function ApproveApplicationModal({
  application,
  plans,
  onClose,
  onConfirmApprove,
}: ApproveApplicationModalProps) {
  const defaultToday = getActualTodayIso();
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [serviceStartDate, setServiceStartDate] = useState(defaultToday);
  const [billingStartDate, setBillingStartDate] = useState(defaultToday);
  const [customBillingTouched, setCustomBillingTouched] = useState(false);
  const [errors, setErrors] = useState<{
    plan?: string;
    serviceStart?: string;
    billingStart?: string;
  }>({});

  const activePlans = plans.filter((p) => p.isActive);
  const chosenPlan = activePlans.find((p) => p.id === selectedPlanId) ?? null;

  const previewCycleEnd = isValidIsoDate(billingStartDate)
    ? calculateCycleEndDate(billingStartDate)
    : null;
  const previewNextRenewal = previewCycleEnd
    ? calculateNextCycleStartDate(previewCycleEnd)
    : null;

  const resetForm = () => {
    const today = getActualTodayIso();
    setSelectedPlanId('');
    setServiceStartDate(today);
    setBillingStartDate(today);
    setCustomBillingTouched(false);
    setErrors({});
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!application) return;
    const nextErrors: typeof errors = {};
    if (!selectedPlanId) {
      nextErrors.plan =
        'Please select an active mess plan before approving this student.';
    }
    if (!isValidIsoDate(serviceStartDate)) {
      nextErrors.serviceStart =
        'Please select a valid mess service start date.';
    }
    if (!isValidIsoDate(billingStartDate)) {
      nextErrors.billingStart =
        'Please select a valid first billing cycle start date.';
    } else if (
      isValidIsoDate(serviceStartDate) &&
      billingStartDate < serviceStartDate
    ) {
      nextErrors.billingStart =
        'Billing cycle cannot begin before the actual mess service start date.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    onConfirmApprove(
      application.id,
      selectedPlanId,
      serviceStartDate,
      billingStartDate
    );
    resetForm();
  };

  return (
    <Modal
      open={Boolean(application)}
      onClose={() => {
        resetForm();
        onClose();
      }}
      title="Approve Registration & Start Billing Cycle"
      subtitle={
        application
          ? `Assign meal plan and service start date for ${application.name}`
          : undefined
      }
      maxWidthClass="sm:max-w-lg"
    >
      {application && (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="flex items-center gap-3 rounded-2xl border border-[#E8EBE5] bg-[#FAFBF7] p-3.5">
            <Avatar
              name={application.name}
              src={application.avatarUrl}
              size="md"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[#202923]">
                {application.name}
              </p>
              <p className="truncate text-xs text-[#6B756E]">
                {application.hostel} · {application.roomNumber} · Registered{' '}
                {formatShortDate(application.submittedDate)}
              </p>
            </div>
          </div>

          <SelectField
            id="approve-assign-plan"
            label="Assign Meal Plan"
            required
            value={selectedPlanId}
            onChange={(e) => {
              setSelectedPlanId(e.target.value);
              setErrors((prev) => ({ ...prev, plan: undefined }));
            }}
            error={errors.plan}
            hint="Only active monthly plans can be assigned to new students."
          >
            <option value="">-- Select an active monthly mess plan --</option>
            {activePlans.map((plan) => (
              <option key={plan.id} value={plan.id}>
                {plan.name} — {formatCurrencyINR(plan.monthlyPrice)}/30 days (
                {formatIncludedMeals(plan.includedMeals)})
              </option>
            ))}
          </SelectField>

          {activePlans.length === 0 && (
            <div className="rounded-xl border border-[#F0D7A7] bg-[#FDF4E3] p-3 text-xs text-[#9A5B13]">
              No active mess plans are currently available. Create or activate a
              plan under Plan Management before approving registrations.
            </div>
          )}

          {chosenPlan && (
            <div className="rounded-xl border border-[#C6E3D0] bg-[#EAF5EE]/65 p-3.5 text-xs space-y-1">
              <div className="flex items-center justify-between font-semibold text-[#173F35]">
                <span>{chosenPlan.name}</span>
                <span>{formatCurrencyINR(chosenPlan.monthlyPrice)} / 30 days</span>
              </div>
              <p className="text-[#24593D]">
                Included meals: {formatIncludedMeals(chosenPlan.includedMeals)}
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <InputField
              id="approve-service-start"
              label="Actual Mess Service Start Date"
              type="date"
              required
              value={serviceStartDate}
              onChange={(e) => {
                const val = e.target.value;
                setServiceStartDate(val);
                if (!customBillingTouched) {
                  setBillingStartDate(val);
                }
                setErrors((prev) => ({ ...prev, serviceStart: undefined }));
              }}
              error={errors.serviceStart}
              hint="Registration date never sets billing."
            />

            <InputField
              id="approve-billing-start"
              label="First Billing Cycle Start Date"
              type="date"
              required
              value={billingStartDate}
              onChange={(e) => {
                setCustomBillingTouched(true);
                setBillingStartDate(e.target.value);
                setErrors((prev) => ({ ...prev, billingStart: undefined }));
              }}
              error={errors.billingStart}
              hint="Defaults to service start date."
            />
          </div>

          {previewCycleEnd && previewNextRenewal && (
            <div className="rounded-xl border border-[#DCE5D8] bg-[#EEF3EB]/70 p-3.5 text-xs space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-[#173F35]">
                <Calendar size={14} aria-hidden="true" />
                <span>Rolling 30-Day Cycle Preview</span>
              </div>
              <p className="text-[#202923] font-medium">
                1st Billing Period:{' '}
                <span className="font-bold text-[#173F35]">
                  {formatBillingPeriodRange(billingStartDate, previewCycleEnd)}
                </span>{' '}
                (30 days)
              </p>
              <p className="text-[#414B44]">
                Next Renewal Date:{' '}
                <span className="font-semibold">
                  {formatShortDate(previewNextRenewal)}
                </span>
              </p>
            </div>
          )}

          <div className="flex items-start gap-2 rounded-xl border border-[#E8EBE5] bg-[#FAFBF7] p-3 text-xs text-[#5E6761]">
            <Info size={14} className="mt-0.5 shrink-0 text-[#173F35]" />
            <span>
              Student QR meal attendance becomes eligible strictly starting on
              their approved service start date.
            </span>
          </div>

          <div className="flex flex-col-reverse gap-2.5 pt-1 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                resetForm();
                onClose();
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={activePlans.length === 0}
              leftIcon={<Check size={15} />}
            >
              Approve &amp; Activate Schedule
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
