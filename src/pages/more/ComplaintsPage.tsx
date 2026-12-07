import { CheckCircle2, MessageSquarePlus, MessageSquareWarning } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import type {
  ComplaintCategory,
  ComplaintItem,
  ComplaintStatus,
} from '../../types';
import { formatShortDate } from '../../lib/dateUtils';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import {
  InputField,
  SelectField,
  TextareaField,
} from '../../components/ui/FormField';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { MoreBackBar } from './MoreBackBar';

interface ComplaintsPageProps {
  complaints: ComplaintItem[];
  onBack: () => void;
  onSubmitComplaint: (payload: {
    category: ComplaintCategory;
    subject: string;
    description: string;
  }) => void;
}

const CATEGORIES: ComplaintCategory[] = [
  'Food Quality',
  'Hygiene & Cleanliness',
  'Menu Suggestion',
  'Mess Timing / Service',
  'QR / Attendance Issue',
  'Other',
];

export function ComplaintsPage({
  complaints,
  onBack,
  onSubmitComplaint,
}: ComplaintsPageProps) {
  const [category, setCategory] = useState<ComplaintCategory>('Food Quality');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submittedBanner, setSubmittedBanner] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'All' | ComplaintStatus>('All');

  const filtered = useMemo(() => {
    if (statusFilter === 'All') return complaints;
    return complaints.filter((c) => c.status === statusFilter);
  }, [complaints, statusFilter]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!subject.trim() || subject.trim().length < 4) {
      nextErrors.subject = 'Please enter a short summary title (at least 4 characters).';
    }
    if (!description.trim() || description.trim().length < 12) {
      nextErrors.description = 'Please describe the issue or feedback (at least 12 characters).';
    }
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length === 0) {
      onSubmitComplaint({
        category,
        subject: subject.trim(),
        description: description.trim(),
      });
      setSubject('');
      setDescription('');
      setSubmittedBanner(true);
      setStatusFilter('All');
    }
  };

  const badgeVariant = (status: ComplaintStatus) => {
    if (status === 'Resolved') return 'success';
    if (status === 'In Review') return 'warning';
    if (status === 'Rejected') return 'error';
    return 'sage';
  };

  return (
    <div className="space-y-6">
      <MoreBackBar
        title="Complaints & Feedback"
        subtitle="Share dining feedback or report mess concerns directly"
        onBack={onBack}
      />

      {submittedBanner && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-[#C6E3D0] bg-[#EAF5EE] p-4 text-sm text-[#1D6B44]"
        >
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          <div className="flex-1">
            <p className="font-semibold">Feedback submitted</p>
            <p className="mt-0.5 text-xs text-[#24593D]">
              Your submission has been logged for mess committee review.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSubmittedBanner(false)}
            className="text-xs font-semibold underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Submit Form */}
        <Card className="lg:col-span-5 h-fit" padding="md">
          <div className="flex items-center gap-2.5 pb-3 border-b border-[#E8EBE5]">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF3EB] text-[#173F35]">
              <MessageSquarePlus size={18} aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#202923]">
                Submit New Feedback
              </h3>
              <p className="text-xs text-[#6B756E]">
                Reviewed by hostel mess committee
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
            <SelectField
              id="complaint-category"
              label="Category"
              required
              value={category}
              onChange={(e) => setCategory(e.target.value as ComplaintCategory)}
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </SelectField>

            <InputField
              id="complaint-subject"
              label="Subject"
              required
              placeholder="e.g., Drinking water cooler pressure"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              error={errors.subject}
            />

            <TextareaField
              id="complaint-description"
              label="Description"
              required
              rows={4}
              placeholder="Share clear details such as meal slot, counter, or suggestion..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              error={errors.description}
            />

            <Button type="submit" variant="primary" size="lg" fullWidth>
              Submit Complaint / Feedback
            </Button>
          </form>
        </Card>

        {/* Previous Submissions */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="text-base font-semibold text-[#202923]">
              Previous Submissions ({filtered.length})
            </h3>

            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter complaints">
              {(['All', 'Submitted', 'In Review', 'Resolved'] as const).map(
                (tab) => (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={statusFilter === tab}
                    onClick={() => setStatusFilter(tab)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      statusFilter === tab
                        ? 'border-[#173F35] bg-[#173F35] text-white'
                        : 'border-[#E8EBE5] bg-white text-[#5E6761] hover:bg-[#FAFBF7]'
                    }`}
                  >
                    {tab}
                  </button>
                )
              )}
            </div>
          </div>

          {filtered.length === 0 ? (
            <Card padding="lg">
              <EmptyState
                icon={<MessageSquareWarning size={22} />}
                title="No Submissions Found"
                description={
                  statusFilter === 'All'
                    ? 'You have not submitted any complaints or feedback yet.'
                    : `No complaints with status "${statusFilter}".`
                }
                action={
                  statusFilter !== 'All' ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setStatusFilter('All')}
                    >
                      View All Submissions
                    </Button>
                  ) : undefined
                }
              />
            </Card>
          ) : (
            <div className="space-y-3">
              {filtered.map((item) => (
                <Card key={item.id} padding="md" className="space-y-2.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className="inline-block rounded-md bg-[#EEF3EB] px-2 py-0.5 text-[11px] font-semibold text-[#173F35]">
                        {item.category}
                      </span>
                      <h4 className="mt-1.5 text-sm font-semibold text-[#202923]">
                        {item.subject}
                      </h4>
                      <p className="text-xs text-[#6B756E]">
                        Submitted on {formatShortDate(item.submittedDate)} · {item.id}
                      </p>
                    </div>
                    <StatusBadge variant={badgeVariant(item.status)} dot>
                      {item.status}
                    </StatusBadge>
                  </div>

                  <p className="text-sm leading-relaxed text-[#414B44]">
                    {item.description}
                  </p>

                  {item.resolutionNote && (
                    <div className="rounded-xl border border-[#E8EBE5] bg-[#FAFBF7] px-3 py-2 text-xs text-[#5E6761]">
                      <span className="font-semibold text-[#202923]">Response: </span>
                      {item.resolutionNote}
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
