import {
  CheckCircle2,
  Clock,
  MessageSquareWarning,
  Search,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { AdminComplaintEntry, AdminComplaintStatus } from '../../types';
import { formatShortDate } from '../../lib/dateUtils';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { TextareaField } from '../../components/ui/FormField';
import { ConfirmDialog, Modal } from '../../components/ui/Modal';
import { StatusBadge } from '../../components/ui/StatusBadge';

interface AdminComplaintsPageProps {
  complaints: AdminComplaintEntry[];
  onUpdateStatus: (
    complaintId: string,
    status: AdminComplaintStatus,
    note?: string
  ) => void;
}

const FILTER_TABS: Array<{
  key: 'All' | AdminComplaintStatus;
  label: string;
}> = [
  { key: 'All', label: 'All' },
  { key: 'Submitted', label: 'New' },
  { key: 'In Review', label: 'In Progress' },
  { key: 'Resolved', label: 'Resolved' },
  { key: 'Rejected', label: 'Rejected' },
];

export function AdminComplaintsPage({
  complaints,
  onUpdateStatus,
}: AdminComplaintsPageProps) {
  const [filter, setFilter] = useState<'All' | AdminComplaintStatus>('All');
  const [search, setSearch] = useState('');
  const [detailItem, setDetailItem] = useState<AdminComplaintEntry | null>(
    null
  );
  const [adminNote, setAdminNote] = useState('');
  const [confirmAction, setConfirmAction] = useState<{
    item: AdminComplaintEntry;
    nextStatus: AdminComplaintStatus;
  } | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return complaints.filter((c) => {
      if (filter !== 'All' && c.status !== filter) return false;
      if (q) {
        const hay =
          `${c.studentName} ${c.studentId} ${c.category} ${c.subject} ${c.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [complaints, filter, search]);

  const statusLabel = (st: AdminComplaintStatus) => {
    if (st === 'Submitted') return 'New';
    if (st === 'In Review') return 'In Progress';
    return st;
  };

  const badgeVariant = (st: AdminComplaintStatus) => {
    if (st === 'Resolved') return 'success';
    if (st === 'In Review') return 'warning';
    if (st === 'Rejected') return 'error';
    return 'sage';
  };

  const openDetail = (item: AdminComplaintEntry) => {
    setAdminNote(item.resolutionNote ?? '');
    setDetailItem(item);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-[#202923]">
            Complaints & Feedback
          </h2>
          <p className="mt-1 text-sm text-[#6B756E]">
            Review student dining feedback and keep submission statuses synchronized.
          </p>
        </div>
        <StatusBadge variant="sage">
          {
            complaints.filter(
              (c) => c.status === 'Submitted' || c.status === 'In Review'
            ).length
          }{' '}
          Open Submissions
        </StatusBadge>
      </div>

      {/* Filters */}
      <Card padding="sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Complaint status filters">
            {FILTER_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={filter === tab.key}
                onClick={() => setFilter(tab.key)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  filter === tab.key
                    ? 'border-[#173F35] bg-[#173F35] text-white'
                    : 'border-[#E8EBE5] bg-white text-[#5E6761] hover:bg-[#FAFBF7]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-64">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#777F79]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student or topic..."
              aria-label="Search complaints"
              className="h-10 w-full rounded-xl border border-[#DCE1D7] bg-white pl-9 pr-3 text-xs sm:text-sm text-[#202923] focus:border-[#173F35] focus:outline-none"
            />
          </div>
        </div>
      </Card>

      {/* Complaints List */}
      {filtered.length === 0 ? (
        <Card padding="lg">
          <EmptyState
            icon={<MessageSquareWarning size={22} />}
            title="No Complaints Found"
            description="No feedback entries match your current filter."
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filtered.map((item) => (
            <Card key={item.id} padding="md" className="flex flex-col justify-between space-y-3">
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge variant="sage">{item.category}</StatusBadge>
                      <span className="text-xs text-[#6B756E]">{item.id}</span>
                    </div>
                    <h3 className="mt-1.5 text-base font-semibold text-[#202923]">
                      {item.subject}
                    </h3>
                    <p className="text-xs text-[#6B756E]">
                      {item.studentName} ({item.studentId} · {item.studentHostel}) ·{' '}
                      {formatShortDate(item.submittedDate)}
                    </p>
                  </div>
                  <StatusBadge variant={badgeVariant(item.status)} dot>
                    {statusLabel(item.status)}
                  </StatusBadge>
                </div>

                <p className="text-sm leading-relaxed text-[#414B44] line-clamp-2">
                  {item.description}
                </p>

                {item.resolutionNote && (
                  <div className="rounded-xl border border-[#E8EBE5] bg-[#FAFBF7] px-3 py-2 text-xs text-[#5E6761]">
                    <span className="font-semibold text-[#202923]">
                      Admin Note:{' '}
                    </span>
                    {item.resolutionNote}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E8EBE5] pt-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openDetail(item)}
                >
                  Open & Respond
                </Button>
                <div className="flex gap-1.5">
                  {item.status !== 'In Review' && item.status !== 'Resolved' && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        setConfirmAction({ item, nextStatus: 'In Review' })
                      }
                    >
                      In Progress
                    </Button>
                  )}
                  {item.status !== 'Resolved' && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() =>
                        setConfirmAction({ item, nextStatus: 'Resolved' })
                      }
                    >
                      Resolve
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Complaint Details & Admin Response Modal */}
      <Modal
        open={Boolean(detailItem)}
        onClose={() => setDetailItem(null)}
        title="Complaint & Feedback Detail"
        subtitle={detailItem ? `${detailItem.id} · ${detailItem.category}` : undefined}
        maxWidthClass="sm:max-w-lg"
      >
        {detailItem && (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-2 rounded-2xl border border-[#E8EBE5] bg-[#FAFBF7] p-4">
              <div>
                <p className="text-sm font-bold text-[#202923]">
                  {detailItem.studentName}
                </p>
                <p className="text-xs text-[#6B756E]">
                  {detailItem.studentId} · {detailItem.studentHostel} · Submitted{' '}
                  {formatShortDate(detailItem.submittedDate)}
                </p>
              </div>
              <StatusBadge variant={badgeVariant(detailItem.status)} dot>
                {statusLabel(detailItem.status)}
              </StatusBadge>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-[#202923]">
                {detailItem.subject}
              </h4>
              <p className="mt-1.5 text-sm leading-relaxed text-[#414B44]">
                {detailItem.description}
              </p>
            </div>

            <TextareaField
              id="admin-complaint-note"
              label="Admin Response / Resolution Note"
              rows={3}
              placeholder="Enter action taken or explanation for the student..."
              value={adminNote}
              onChange={(e) => setAdminNote(e.target.value)}
            />

            <div className="flex flex-wrap justify-end gap-2 pt-1">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<XCircle size={14} />}
                onClick={() =>
                  setConfirmAction({ item: detailItem, nextStatus: 'Rejected' })
                }
                className="border-[#EFC8C8] text-[#A63A3A] hover:bg-[#FCEEEE]"
              >
                Reject
              </Button>
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<Clock size={14} />}
                onClick={() =>
                  setConfirmAction({ item: detailItem, nextStatus: 'In Review' })
                }
              >
                Mark In Progress
              </Button>
              <Button
                variant="primary"
                size="sm"
                leftIcon={<CheckCircle2 size={14} />}
                onClick={() =>
                  setConfirmAction({ item: detailItem, nextStatus: 'Resolved' })
                }
              >
                Resolve
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => {
          if (!confirmAction) return;
          onUpdateStatus(
            confirmAction.item.id,
            confirmAction.nextStatus,
            adminNote.trim() || undefined
          );
          if (detailItem?.id === confirmAction.item.id) {
            setDetailItem(null);
          }
        }}
        title={`Mark as ${
          confirmAction ? statusLabel(confirmAction.nextStatus) : ''
        }?`}
        description={
          confirmAction
            ? `Update "${confirmAction.item.subject}" status to ${statusLabel(
                confirmAction.nextStatus
              )}? Student Portal status will also update.`
            : ''
        }
        confirmLabel={`Confirm ${
          confirmAction ? statusLabel(confirmAction.nextStatus) : ''
        }`}
        confirmVariant={
          confirmAction?.nextStatus === 'Rejected' ? 'danger' : 'primary'
        }
      />
    </div>
  );
}
