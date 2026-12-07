import {
  AlertCircle,
  CalendarRange,
  CheckCircle2,
  Info,
  Layers,
  MinusCircle,
  ShieldCheck,
  UtensilsCrossed,
} from 'lucide-react';
import type { MessPlan } from '../types';
import { formatCurrencyINR } from '../lib/dateUtils';
import { formatIncludedMeals, MEAL_PLAN_SLOTS } from '../lib/planUtils';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { StatusBadge } from '../components/ui/StatusBadge';

interface PlansPageProps {
  plans: MessPlan[];
  assignedPlan: MessPlan | null;
}

export function PlansPage({ plans, assignedPlan }: PlansPageProps) {
  const activePlans = plans.filter((plan) => plan.isActive);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <section className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-[#202923]">Mess Plans</h2>
          <p className="mt-1 text-sm text-[#6B756E]">
            Explore the monthly meal plans available at Majestic Mess.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge variant="sage" dot>
            {activePlans.length} Active {activePlans.length === 1 ? 'Plan' : 'Plans'}
          </StatusBadge>
        </div>
      </section>

      {/* Section A — Your Current Plan */}
      <section aria-labelledby="current-plan-heading" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3
            id="current-plan-heading"
            className="text-base font-semibold text-[#202923]"
          >
            Your Current Plan
          </h3>
          {assignedPlan && (
            <span className="text-xs text-[#6B756E]">
              Assigned by mess administrator
            </span>
          )}
        </div>

        {assignedPlan ? (
          <Card
            padding="none"
            className={`overflow-hidden ${
              assignedPlan.isActive
                ? 'border-2 border-[#173F35] bg-white shadow-[0_4px_16px_rgba(23,63,53,0.07)]'
                : 'border-2 border-[#E3B469] bg-white shadow-[0_4px_14px_rgba(154,91,19,0.06)]'
            }`}
          >
            {/* Top Banner Strip */}
            <div
              className={`flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3 sm:px-6 ${
                assignedPlan.isActive
                  ? 'border-[#DCE5D8] bg-[#EEF3EB]/85'
                  : 'border-[#F0D7A7] bg-[#FDF4E3]/80'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#173F35]">
                <ShieldCheck size={14} aria-hidden="true" />
                YOUR SELECTED PLAN
              </span>

              <div className="flex items-center gap-2">
                {assignedPlan.isActive ? (
                  <StatusBadge variant="success" dot>
                    Active Plan
                  </StatusBadge>
                ) : (
                  <StatusBadge variant="warning" dot>
                    Plan Inactive
                  </StatusBadge>
                )}
              </div>
            </div>

            {/* Body */}
            <div className="p-5 sm:p-6">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0 flex-1 space-y-2">
                  <h4 className="text-xl font-bold text-[#202923] sm:text-2xl">
                    {assignedPlan.name}
                  </h4>

                  <p className="text-sm leading-relaxed text-[#5E6761] max-w-2xl">
                    {assignedPlan.description ||
                      'Monthly hostel meal subscription assigned to your Majestic Mess profile.'}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-[#414B44]">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#F7F7F2] border border-[#E8EBE5] px-2.5 py-1 font-medium">
                      <CalendarRange
                        size={13}
                        className="text-[#173F35]"
                        aria-hidden="true"
                      />
                      Billing: {assignedPlan.billingDuration}
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#F7F7F2] border border-[#E8EBE5] px-2.5 py-1 font-medium">
                      <UtensilsCrossed
                        size={13}
                        className="text-[#173F35]"
                        aria-hidden="true"
                      />
                      {formatIncludedMeals(assignedPlan.includedMeals) ||
                        'No daily meals configured'}
                    </span>
                  </div>
                </div>

                {/* Price Callout */}
                <div className="flex flex-col justify-center rounded-2xl border border-[#DCE5D8] bg-[#FAFBF8] px-5 py-4 lg:min-w-[220px] lg:text-right">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B756E]">
                    Monthly Fee
                  </span>
                  <div className="mt-1 flex items-baseline gap-1 lg:justify-end">
                    <span className="text-2xl font-bold tabular-nums text-[#173F35] sm:text-3xl">
                      {formatCurrencyINR(assignedPlan.monthlyPrice)}
                    </span>
                    <span className="text-xs font-medium text-[#6B756E]">
                      / month
                    </span>
                  </div>
                  <span className="mt-1 text-xs text-[#6B756E]">
                    Fixed {assignedPlan.billingDuration.toLowerCase()} rate
                  </span>
                </div>
              </div>

              {/* Included Meals Checklist */}
              <div className="mt-5 border-t border-[#E8EBE5] pt-4">
                <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#6B756E]">
                  Daily Meal Entitlements
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {MEAL_PLAN_SLOTS.map((slot) => {
                    const included = assignedPlan.includedMeals.includes(slot.key);
                    return (
                      <div
                        key={slot.key}
                        className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs ${
                          included
                            ? 'border-[#C6E3D0] bg-[#EAF5EE]/65 text-[#1D6B44]'
                            : 'border-[#E8EBE5] bg-[#FAFBF8] text-[#777F79]'
                        }`}
                      >
                        <span className="flex items-center gap-2 font-semibold">
                          {included ? (
                            <CheckCircle2
                              size={15}
                              className="shrink-0 text-[#1D6B44]"
                              aria-hidden="true"
                            />
                          ) : (
                            <MinusCircle
                              size={15}
                              className="shrink-0 text-[#9AA39C]"
                              aria-hidden="true"
                            />
                          )}
                          {slot.label}
                        </span>
                        <span className="font-medium">
                          {included ? 'Included' : 'Not included'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Warning if Assigned Plan is Inactive */}
              {!assignedPlan.isActive && (
                <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#F0D7A7] bg-[#FDF4E3] px-3.5 py-2.5 text-xs text-[#7A4A10]">
                  <AlertCircle
                    size={16}
                    className="mt-0.5 shrink-0 text-[#9A5B13]"
                    aria-hidden="true"
                  />
                  <span>
                    This plan has been deactivated by the mess administrator. Your
                    current assignment stays visible here; please contact the
                    administrator to move to an active monthly plan.
                  </span>
                </div>
              )}
            </div>
          </Card>
        ) : (
          <Card padding="md" className="border-[#E8EBE5] bg-white">
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FDF4E3] text-[#9A5B13]">
                  <Info size={20} aria-hidden="true" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-base font-bold text-[#202923]">
                      No Plan Assigned
                    </h4>
                    <StatusBadge variant="warning">Pending Assignment</StatusBadge>
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-[#6B756E] max-w-2xl">
                    Your student account does not have an active monthly meal plan
                    assigned yet. Please contact the Majestic Mess administrator
                    to assign or update your mess plan.
                  </p>
                </div>
              </div>
            </div>
          </Card>
        )}
      </section>

      {/* Section B — Available Mess Plans */}
      <section aria-labelledby="available-plans-heading" className="space-y-3.5">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h3
              id="available-plans-heading"
              className="text-base font-semibold text-[#202923]"
            >
              Available Mess Plans
            </h3>
            <p className="mt-0.5 text-xs text-[#6B756E]">
              View-only catalog of active monthly plans managed by Majestic Mess.
            </p>
          </div>
          <span className="text-xs font-medium text-[#5E6761]">
            To switch or request a plan change, contact the mess administrator
          </span>
        </div>

        {activePlans.length === 0 ? (
          <EmptyState
            icon={<Layers size={22} />}
            title="No active mess plans right now"
            description="The mess administrator has not published any active monthly meal plans yet. Check back soon or contact the mess office for details."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {activePlans.map((plan) => {
              const isSelected = assignedPlan?.id === plan.id;

              return (
                <article
                  key={plan.id}
                  aria-label={`${plan.name}${isSelected ? ' (Selected Plan)' : ''}`}
                  className={`flex flex-col justify-between rounded-2xl p-5 transition-shadow ${
                    isSelected
                      ? 'border-2 border-[#173F35] bg-[#FAFDF9] shadow-[0_6px_18px_rgba(23,63,53,0.08)]'
                      : 'border border-[#E8EBE5] bg-white shadow-[0_1px_2px_rgba(23,63,53,0.03)]'
                  }`}
                >
                  <div>
                    {/* Plan Name & Badge Row */}
                    <div className="flex items-start justify-between gap-2.5">
                      <h4 className="text-lg font-bold text-[#202923] leading-snug">
                        {plan.name}
                      </h4>
                      {isSelected ? (
                        <StatusBadge variant="success" dot>
                          Selected Plan
                        </StatusBadge>
                      ) : (
                        <StatusBadge variant="sage">Available Plan</StatusBadge>
                      )}
                    </div>

                    {/* Description */}
                    <p className="mt-2 text-xs leading-relaxed text-[#6B756E]">
                      {plan.description ||
                        'Monthly meal plan configured by the hostel mess administration.'}
                    </p>

                    {/* Pricing */}
                    <div
                      className={`mt-4 flex items-baseline justify-between rounded-xl border px-3.5 py-3 ${
                        isSelected
                          ? 'border-[#D4E0CD] bg-[#EEF3EB]/75'
                          : 'border-[#E8EBE5] bg-[#FAFBF8]'
                      }`}
                    >
                      <div className="flex items-baseline gap-1">
                        <span className="text-2xl font-bold tabular-nums text-[#173F35]">
                          {formatCurrencyINR(plan.monthlyPrice)}
                        </span>
                        <span className="text-xs font-medium text-[#6B756E]">
                          / month
                        </span>
                      </div>
                      <span className="rounded-full bg-white border border-[#E2E5DE] px-2.5 py-0.5 text-[11px] font-medium text-[#414B44]">
                        {plan.billingDuration}
                      </span>
                    </div>

                    {/* Breakfast / Lunch / Dinner Indicators */}
                    <div className="mt-4 space-y-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#777F79]">
                        Meals Included ({plan.includedMeals.length}/3)
                      </p>
                      <ul className="space-y-1.5">
                        {MEAL_PLAN_SLOTS.map((slot) => {
                          const included = plan.includedMeals.includes(slot.key);
                          return (
                            <li
                              key={slot.key}
                              className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs ${
                                included
                                  ? 'bg-[#EEF3EB]/65 text-[#202923]'
                                  : 'bg-[#F7F7F2]/70 text-[#8E9690]'
                              }`}
                            >
                              <span className="flex items-center gap-2 font-medium">
                                {included ? (
                                  <CheckCircle2
                                    size={15}
                                    className="shrink-0 text-[#1D6B44]"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <MinusCircle
                                    size={15}
                                    className="shrink-0 text-[#B4BBB6]"
                                    aria-hidden="true"
                                  />
                                )}
                                <span className={included ? '' : 'line-through'}>
                                  {slot.label}
                                </span>
                              </span>
                              <span
                                className={`text-[11px] font-semibold ${
                                  included ? 'text-[#1D6B44]' : 'text-[#8E9690]'
                                }`}
                              >
                                {included ? 'Included' : 'Not included'}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </div>

                  {/* Read-Only Footer Note */}
                  <div className="mt-5 border-t border-[#E8EBE5] pt-3 flex items-center justify-between gap-2 text-[11px]">
                    {isSelected ? (
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#173F35]">
                        <CheckCircle2 size={13} aria-hidden="true" />
                        Active on your student profile
                      </span>
                    ) : (
                      <span className="text-[#6B756E]">
                        Admin-assigned plan · View only
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
