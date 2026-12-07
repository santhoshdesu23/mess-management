import {
  ArrowRight,
  Check,
  Clock,
  Eye,
  History,
  KeyRound,
  Lock,
  Mail,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  Timer,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { ProfileEditRequest } from '../../types';
import {
  formatCountdownMmSs,
  formatTimestampDateTime,
  formatTimestampTimeOnly,
  isApprovedWindowActive,
} from '../../lib/profilePermissionService';
import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { TextareaField } from '../../components/ui/FormField';
import { Modal } from '../../components/ui/Modal';
import { StatusBadge } from '../../components/ui/StatusBadge';

interface AdminProfileRequestsPageProps {
  requests: ProfileEditRequest[];
  nowMs: number;
  onApproveRequest: (requestId: string) => void;
  onRejectRequest: (requestId: string, reason?: string) => void;
}

type RequestFilter =
  | 'Pending'
  | 'Approved'
  | 'Rejected'
  | 'Completed'
  | 'Expired'
  | 'All';

export function AdminProfileRequestsPage({
  requests,
  nowMs,
  onApproveRequest,
  onRejectRequest,
}: AdminProfileRequestsPageProps) {
  const [filter, setFilter] = useState<RequestFilter>('All');
  const [search, setSearch] = useState('');
  const [selectedRequest, setSelectedRequest] =
    useState<ProfileEditRequest | null>(null);
  const [confirmApproveTarget, setConfirmApproveTarget] =
    useState<ProfileEditRequest | null>(null);
  const [rejectTarget, setRejectTarget] = useState<ProfileEditRequest | null>(
    null
  );
  const [rejectionReason, setRejectionReason] = useState('');

  const sortedRequests = useMemo(
    () =>
      [...requests].sort(
        (a, b) => Date.parse(b.submittedAt) - Date.parse(a.submittedAt)
      ),
    [requests]
  );

  const counts = useMemo(() => {
    const map: Record<RequestFilter, number> = {
      Pending: 0,
      Approved: 0,
      Rejected: 0,
      Completed: 0,
      Expired: 0,
      All: sortedRequests.length,
    };
    let activeWindows = 0;

    sortedRequests.forEach((r) => {
      map[r.status] += 1;
      if (isApprovedWindowActive(r, nowMs)) {
        activeWindows += 1;
      }
    });

    return { ...map, activeWindows };
  }, [sortedRequests, nowMs]);

  const filteredRequests = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sortedRequests.filter((r) => {
      if (filter !== 'All' && r.status !== filter) return false;
      if (q) {
        const hay = [
          r.id,
          r.studentName,
          r.studentId,
          r.studentEmail,
          r.studentHostel,
          r.reason,
          r.requestedChangesDescription ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [sortedRequests, filter, search]);

  const auditHistory = useMemo(
    () => sortedRequests.filter((r) => r.status !== 'Pending'),
    [sortedRequests]
  );

  // Keep selectedRequest synchronized with live status transitions
  const liveSelected = selectedRequest
    ? requests.find((r) => r.id === selectedRequest.id) ?? selectedRequest
    : null;

  const getStatusBadge = (req: ProfileEditRequest) => {
    if (req.status === 'Pending') {
      return (
        <StatusBadge variant="warning" dot>
          Pending
        </StatusBadge>
      );
    }
    if (req.status === 'Approved') {
      const remaining = req.permissionExpiresAt
        ? Math.max(0, Date.parse(req.permissionExpiresAt) - nowMs)
        : 0;
      return (
        <StatusBadge variant="success" dot>
          Approved · {formatCountdownMmSs(remaining)}
        </StatusBadge>
      );
    }
    if (req.status === 'Completed') {
      return (
        <StatusBadge variant="forest" dot>
          Completed
        </StatusBadge>
      );
    }
    if (req.status === 'Rejected') {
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

  const openRejectDialog = (req: ProfileEditRequest) => {
    setRejectionReason('');
    setRejectTarget(req);
  };

  const handleConfirmReject = () => {
    if (!rejectTarget) return;
    onRejectRequest(rejectTarget.id, rejectionReason.trim() || undefined);
    setRejectTarget(null);
    setSelectedRequest(null);
    setRejectionReason('');
  };

  const handleConfirmApprove = () => {
    if (!confirmApproveTarget) return;
    onApproveRequest(confirmApproveTarget.id);
    setConfirmApproveTarget(null);
    setSelectedRequest(null);
  };

  const filterTabs: Array<{ key: RequestFilter; label: string }> = [
    { key: 'Pending', label: 'Pending' },
    { key: 'Approved', label: 'Approved' },
    { key: 'Rejected', label: 'Rejected' },
    { key: 'Completed', label: 'Completed' },
    { key: 'Expired', label: 'Expired' },
    { key: 'All', label: 'All' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-[#202923]">
            Profile Edit Requests
          </h2>
          <p className="mt-1 text-sm text-[#6B756E]">
            Review locked student profile correction requests, grant 5-minute edit
            windows, and audit completed changes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {counts.Pending > 0 && (
            <StatusBadge variant="warning" dot>
              {counts.Pending} Pending Approval
            </StatusBadge>
          )}
          {counts.activeWindows > 0 && (
            <StatusBadge variant="success" dot>
              {counts.activeWindows} Active 5-Min Window
              {counts.activeWindows === 1 ? '' : 's'}
            </StatusBadge>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card padding="sm">
          <p className="text-xs font-medium text-[#6B756E]">Pending Requests</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-[#9A5B13]">
            {counts.Pending}
          </p>
          <p className="mt-0.5 text-[11px] text-[#777F79]">Awaiting admin review</p>
        </Card>
        <Card padding="sm">
          <p className="text-xs font-medium text-[#6B756E]">
            Active Edit Windows
          </p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-[#1D6B44]">
            {counts.activeWindows}
          </p>
          <p className="mt-0.5 text-[11px] text-[#777F79]">
            5-minute temporary unlock
          </p>
        </Card>
        <Card padding="sm">
          <p className="text-xs font-medium text-[#6B756E]">Completed Edits</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-[#173F35]">
            {counts.Completed}
          </p>
          <p className="mt-0.5 text-[11px] text-[#777F79]">
            Updated & auto-relocked
          </p>
        </Card>
        <Card padding="sm">
          <p className="text-xs font-medium text-[#6B756E]">
            Rejected / Expired
          </p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-[#414B44]">
            {counts.Rejected + counts.Expired}
          </p>
          <p className="mt-0.5 text-[11px] text-[#777F79]">
            {counts.Rejected} rejected · {counts.Expired} expired
          </p>
        </Card>
      </div>

      {/* Filters + Search */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {filterTabs.map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'border-[#173F35] bg-[#173F35] text-white'
                    : 'border-[#E8EBE5] bg-white text-[#5E6761] hover:bg-[#EEF3EB] hover:text-[#173F35]'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                    active ? 'bg-white/20 text-white' : 'bg-[#F3F4F0] text-[#555E58]'
                  }`}
                >
                  {counts[tab.key]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72">
          <Search
            size={15}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#777F79]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student, ID, hostel, reason..."
            aria-label="Search profile edit requests"
            className="h-10 w-full rounded-xl border border-[#DCE1D7] bg-white pl-9 pr-3 text-xs sm:text-sm text-[#202923] placeholder:text-[#8E9690] focus:border-[#173F35] focus:outline-none focus:ring-2 focus:ring-[#173F35]/15"
          />
        </div>
      </div>

      {/* Request List */}
      {filteredRequests.length === 0 ? (
        <EmptyState
          icon={<KeyRound size={22} />}
          title={`No ${filter === 'All' ? '' : `${filter.toLowerCase()} `}profile edit requests`}
          description="Student requests to unlock and edit registration details will appear here for review."
        />
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="space-y-3 lg:hidden">
            {filteredRequests.map((req) => (
              <Card key={req.id} padding="md" className="space-y-3">
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar
                      name={req.studentName}
                      src={req.studentAvatarUrl}
                      size="md"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#202923]">
                        {req.studentName}
                      </p>
                      <p className="text-xs font-medium text-[#173F35] tabular-nums">
                        {req.studentId} · {req.studentHostel}
                      </p>
                      <p className="truncate text-[11px] text-[#6B756E]">
                        {req.studentEmail}
                      </p>
                    </div>
                  </div>
                  {getStatusBadge(req)}
                </div>

                <div className="rounded-xl border border-[#E8EBE5] bg-[#FAFBF8] p-3 space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#777F79]">
                    <span className="font-semibold text-[#173F35]">{req.id}</span>
                    <span>{formatTimestampDateTime(req.submittedAt)}</span>
                  </div>
                  <p className="text-xs font-semibold text-[#202923]">
                    {req.reason}
                  </p>
                  {req.requestedChangesDescription && (
                    <p className="text-xs text-[#5E6761] leading-relaxed">
                      {req.requestedChangesDescription}
                    </p>
                  )}
                </div>

                {req.rejectionReason && (
                  <p className="rounded-lg bg-[#FCEEEE] px-3 py-2 text-xs text-[#A63A3A]">
                    <span className="font-semibold">Rejection reason:</span>{' '}
                    {req.rejectionReason}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Eye size={14} />}
                    onClick={() => setSelectedRequest(req)}
                  >
                    Details
                  </Button>
                  {req.status === 'Pending' && (
                    <>
                      <Button
                        variant="primary"
                        size="sm"
                        leftIcon={<Check size={14} />}
                        onClick={() => setConfirmApproveTarget(req)}
                      >
                        Approve Request
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openRejectDialog(req)}
                        className="text-[#A63A3A] hover:bg-[#FCEEEE]"
                      >
                        Reject Request
                      </Button>
                    </>
                  )}
                </div>
              </Card>
            ))}
          </div>

          {/* Desktop Table */}
          <Card padding="none" className="hidden lg:block overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E8EBE5] bg-[#FAFBF7] text-xs font-semibold uppercase tracking-wider text-[#6B756E]">
                  <tr>
                    <th className="px-5 py-3.5">Student</th>
                    <th className="px-5 py-3.5">Email & Hostel</th>
                    <th className="px-5 py-3.5">Reason & Changes</th>
                    <th className="px-5 py-3.5">Request Date</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8EBE5]">
                  {filteredRequests.map((req) => (
                    <tr
                      key={req.id}
                      className="hover:bg-[#FAFBF8] transition-colors align-top"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <Avatar
                            name={req.studentName}
                            src={req.studentAvatarUrl}
                            size="sm"
                          />
                          <div>
                            <p className="font-semibold text-[#202923]">
                              {req.studentName}
                            </p>
                            <p className="text-xs font-medium text-[#173F35] tabular-nums">
                              {req.studentId} · {req.id}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-xs text-[#414B44]">
                        <p className="break-all font-medium">{req.studentEmail}</p>
                        <p className="mt-0.5 text-[#6B756E]">
                          {req.studentHostel} · {req.studentRoom}
                        </p>
                      </td>
                      <td className="px-5 py-4 max-w-xs">
                        <p className="text-xs font-semibold text-[#202923]">
                          {req.reason}
                        </p>
                        {req.requestedChangesDescription && (
                          <p className="mt-0.5 text-xs text-[#6B756E] line-clamp-2">
                            {req.requestedChangesDescription}
                          </p>
                        )}
                        {req.changedFields && req.changedFields.length > 0 && (
                          <p className="mt-1 text-[11px] font-medium text-[#1D6B44]">
                            Updated:{' '}
                            {req.changedFields.map((c) => c.label).join(', ')}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-4 text-xs text-[#6B756E] whitespace-nowrap">
                        {formatTimestampDateTime(req.submittedAt)}
                      </td>
                      <td className="px-5 py-4">{getStatusBadge(req)}</td>
                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            leftIcon={<Eye size={14} />}
                            onClick={() => setSelectedRequest(req)}
                          >
                            View
                          </Button>
                          {req.status === 'Pending' && (
                            <>
                              <Button
                                variant="primary"
                                size="sm"
                                leftIcon={<Check size={14} />}
                                onClick={() => setConfirmApproveTarget(req)}
                              >
                                Approve
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => openRejectDialog(req)}
                                className="text-[#A63A3A] hover:bg-[#FCEEEE]"
                              >
                                Reject
                              </Button>
                            </>
                          )}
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

      {/* Profile Edit Audit History Table/Cards */}
      <Card padding="lg">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8EBE5] pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF3EB] text-[#173F35]">
              <History size={18} aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#202923]">
                Profile Edit Audit History
              </h3>
              <p className="text-xs text-[#6B756E]">
                Chronological log of admin decisions, 5-minute permission windows,
                and fields modified by students
              </p>
            </div>
          </div>
          <StatusBadge variant="sage">{auditHistory.length} Reviewed</StatusBadge>
        </div>

        {auditHistory.length === 0 ? (
          <p className="py-6 text-center text-sm text-[#6B756E]">
            No approved, rejected, completed, or expired requests logged yet.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {auditHistory.map((item) => (
              <div
                key={`audit-${item.id}`}
                className="rounded-xl border border-[#E8EBE5] bg-[#FAFBF8] p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-[#173F35] tabular-nums">
                        {item.id}
                      </span>
                      <span className="text-sm font-semibold text-[#202923]">
                        {item.studentName} ({item.studentId})
                      </span>
                      {getStatusBadge(item)}
                    </div>
                    <p className="mt-1 text-xs text-[#414B44]">
                      Reason: <span className="font-medium">{item.reason}</span>
                    </p>
                  </div>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedRequest(item)}
                  >
                    Inspect Audit
                  </Button>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 text-[11px] text-[#5E6761]">
                  <div>
                    <span className="text-[#777F79]">Submitted:</span>{' '}
                    {formatTimestampDateTime(item.submittedAt)}
                  </div>
                  <div>
                    <span className="text-[#777F79]">Decision:</span>{' '}
                    {item.adminName ?? 'Mess Admin'} ({item.adminId ?? 'ADMIN-001'})
                    {item.decidedAt
                      ? ` · ${formatTimestampDateTime(item.decidedAt)}`
                      : ''}
                  </div>
                  <div>
                    <span className="text-[#777F79]">Permission Window:</span>{' '}
                    {item.permissionStartAt && item.permissionExpiresAt
                      ? `${formatTimestampTimeOnly(
                          item.permissionStartAt
                        )} – ${formatTimestampTimeOnly(item.permissionExpiresAt)}`
                      : 'Not granted'}
                  </div>
                </div>

                {item.rejectionReason && (
                  <p className="rounded-lg border border-[#EFC8C8] bg-white px-3 py-2 text-xs text-[#A63A3A]">
                    <span className="font-semibold">Rejection Reason:</span>{' '}
                    {item.rejectionReason}
                  </p>
                )}

                {item.changedFields && item.changedFields.length > 0 && (
                  <div className="rounded-lg border border-[#DCE5D8] bg-white px-3 py-2.5 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-[#173F35]">
                        Fields Modified ({item.changedFields.length})
                      </span>
                      {item.profileUpdatedAt && (
                        <span className="text-[#6B756E]">
                          Updated {formatTimestampDateTime(item.profileUpdatedAt)}
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      {item.changedFields.map((ch) => (
                        <div
                          key={`${item.id}-${ch.field}`}
                          className="flex flex-wrap items-center gap-1.5 text-xs text-[#202923]"
                        >
                          <span className="font-semibold text-[#5E6761]">
                            {ch.label}:
                          </span>
                          <span className="text-[#777F79] line-through">
                            {ch.previousValue}
                          </span>
                          <ArrowRight size={12} className="text-[#173F35]" />
                          <span className="font-medium text-[#1D6B44]">
                            {ch.newValue}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Request & Student Inspection Modal */}
      <Modal
        open={Boolean(liveSelected)}
        onClose={() => setSelectedRequest(null)}
        title="Profile Edit Request Details"
        subtitle={
          liveSelected
            ? `${liveSelected.id} · Submitted ${formatTimestampDateTime(
                liveSelected.submittedAt
              )}`
            : undefined
        }
        maxWidthClass="sm:max-w-xl"
      >
        {liveSelected && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E8EBE5] bg-[#FAFBF7] p-4">
              <div className="flex items-center gap-3">
                <Avatar
                  name={liveSelected.studentName}
                  src={liveSelected.studentAvatarUrl}
                  size="lg"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-base font-bold text-[#202923]">
                      {liveSelected.studentName}
                    </h4>
                    <StatusBadge variant="sage">
                      {liveSelected.studentId}
                    </StatusBadge>
                  </div>
                  <p className="mt-0.5 text-xs text-[#6B756E]">
                    {liveSelected.studentCourseYear} ·{' '}
                    {liveSelected.studentMealPreference}
                  </p>
                </div>
              </div>
              {getStatusBadge(liveSelected)}
            </div>

            {/* Student Snapshot */}
            <dl className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 text-xs">
              <div className="rounded-xl border border-[#E8EBE5] p-3">
                <dt className="flex items-center gap-1.5 text-[#6B756E]">
                  <Mail size={12} /> Email
                </dt>
                <dd className="mt-1 font-medium text-[#202923] break-all">
                  {liveSelected.studentEmail}
                </dd>
              </div>
              <div className="rounded-xl border border-[#E8EBE5] p-3">
                <dt className="flex items-center gap-1.5 text-[#6B756E]">
                  <Phone size={12} /> Phone
                </dt>
                <dd className="mt-1 font-medium text-[#202923]">
                  {liveSelected.studentPhone}
                </dd>
              </div>
              <div className="rounded-xl border border-[#E8EBE5] p-3">
                <dt className="flex items-center gap-1.5 text-[#6B756E]">
                  <MapPin size={12} /> Hostel & Room
                </dt>
                <dd className="mt-1 font-medium text-[#202923]">
                  {liveSelected.studentHostel} · {liveSelected.studentRoom}
                </dd>
              </div>
            </dl>

            {/* Request Reason & Details */}
            <div className="rounded-2xl border border-[#E8EBE5] bg-white p-4 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6B756E]">
                Student Request
              </p>
              <p className="text-sm font-semibold text-[#202923]">
                {liveSelected.reason}
              </p>
              <p className="text-xs text-[#5E6761] leading-relaxed">
                {liveSelected.requestedChangesDescription ||
                  'No additional description provided by student.'}
              </p>
            </div>

            {/* Active / Historical Audit Details */}
            {liveSelected.permissionStartAt && liveSelected.permissionExpiresAt && (
              <div className="rounded-2xl border border-[#DCE5D8] bg-[#EEF3EB]/65 p-4 space-y-1.5 text-xs text-[#414B44]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#173F35] flex items-center gap-1.5">
                    <Timer size={14} aria-hidden="true" />
                    5-Minute Permission Window
                  </span>
                  {liveSelected.status === 'Approved' && (
                    <StatusBadge variant="success" dot>
                      {formatCountdownMmSs(
                        Math.max(
                          0,
                          Date.parse(liveSelected.permissionExpiresAt) - nowMs
                        )
                      )}{' '}
                      left
                    </StatusBadge>
                  )}
                </div>
                <p>
                  Granted:{' '}
                  <span className="font-medium text-[#202923]">
                    {formatTimestampDateTime(liveSelected.permissionStartAt)}
                  </span>{' '}
                  · Expires:{' '}
                  <span className="font-medium text-[#202923]">
                    {formatTimestampDateTime(liveSelected.permissionExpiresAt)}
                  </span>
                </p>
                {liveSelected.adminId && (
                  <p>
                    Authorized by {liveSelected.adminName ?? 'Mess Admin'} (
                    {liveSelected.adminId})
                  </p>
                )}
              </div>
            )}

            {liveSelected.rejectionReason && (
              <div className="rounded-xl border border-[#EFC8C8] bg-[#FCEEEE]/60 p-3.5 text-xs text-[#A63A3A]">
                <span className="font-semibold">Rejection Reason:</span>{' '}
                {liveSelected.rejectionReason}
              </div>
            )}

            {liveSelected.updatesLog && liveSelected.updatesLog.length > 0 && (
              <div className="rounded-2xl border border-[#E8EBE5] bg-[#FAFBF8] p-4 space-y-2.5">
                <p className="text-xs font-semibold text-[#173F35] flex items-center gap-1.5">
                  <ShieldCheck size={14} aria-hidden="true" />
                  Recorded Profile Updates
                </p>
                {liveSelected.updatesLog.map((log, idx) => (
                  <div
                    key={`${liveSelected.id}-log-${idx}`}
                    className="rounded-xl border border-[#E8EBE5] bg-white p-3 space-y-1 text-xs"
                  >
                    <p className="text-[11px] font-medium text-[#6B756E]">
                      Saved at {formatTimestampDateTime(log.updatedAt)}
                    </p>
                    {log.changedFields.length === 0 ? (
                      <p className="text-[#6B756E]">
                        Submitted without field value changes.
                      </p>
                    ) : (
                      <ul className="space-y-1">
                        {log.changedFields.map((ch) => (
                          <li key={ch.field} className="flex flex-wrap gap-1.5">
                            <span className="font-semibold text-[#202923]">
                              {ch.label}:
                            </span>
                            <span className="text-[#777F79] line-through">
                              {ch.previousValue}
                            </span>
                            <ArrowRight
                              size={12}
                              className="mt-0.5 text-[#173F35]"
                            />
                            <span className="font-semibold text-[#1D6B44]">
                              {ch.newValue}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Modal Footer Actions */}
            <div className="flex flex-col-reverse gap-2.5 border-t border-[#E8EBE5] pt-4 sm:flex-row sm:justify-end">
              <Button
                variant="outline"
                onClick={() => setSelectedRequest(null)}
                className="w-full sm:w-auto"
              >
                Close
              </Button>
              {liveSelected.status === 'Pending' && (
                <>
                  <Button
                    variant="danger"
                    leftIcon={<X size={15} />}
                    onClick={() => openRejectDialog(liveSelected)}
                    className="w-full sm:w-auto"
                  >
                    Reject Request
                  </Button>
                  <Button
                    variant="primary"
                    leftIcon={<Check size={15} />}
                    onClick={() => setConfirmApproveTarget(liveSelected)}
                    className="w-full sm:w-auto"
                  >
                    Approve Request
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Approve Confirmation Dialog (Explains 5-Minute Unlock) */}
      <Modal
        open={Boolean(confirmApproveTarget)}
        onClose={() => setConfirmApproveTarget(null)}
        title="Approve Profile Edit Request?"
        subtitle={
          confirmApproveTarget
            ? `${confirmApproveTarget.studentName} (${confirmApproveTarget.studentId})`
            : undefined
        }
        maxWidthClass="sm:max-w-md"
      >
        {confirmApproveTarget && (
          <div className="space-y-4">
            <div className="rounded-xl border border-[#DCE5D8] bg-[#EEF3EB]/75 p-4 text-sm text-[#202923] space-y-2">
              <div className="flex items-center gap-2 font-semibold text-[#173F35]">
                <Clock size={16} aria-hidden="true" />
                <span>5-Minute Temporary Editing Permission</span>
              </div>
              <p className="text-xs leading-relaxed text-[#414B44]">
                Confirming approval immediately unlocks{' '}
                <span className="font-semibold text-[#202923]">
                  {confirmApproveTarget.studentName}&apos;s
                </span>{' '}
                student profile for <span className="font-semibold">exactly 5 minutes</span>.
                After 5 minutes, the profile will lock automatically again.
              </p>
            </div>

            <div className="rounded-xl border border-[#E8EBE5] bg-[#FAFBF8] p-3 text-xs text-[#5E6761]">
              <p>
                <span className="font-semibold text-[#202923]">
                  Request reason:
                </span>{' '}
                {confirmApproveTarget.reason}
              </p>
              <p className="mt-1 flex items-center gap-1 text-[11px] text-[#6B756E]">
                <Lock size={11} aria-hidden="true" /> Student ID, approval status,
                and assigned mess plan remain locked to admin only.
              </p>
            </div>

            <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <Button
                variant="outline"
                onClick={() => setConfirmApproveTarget(null)}
                className="w-full sm:w-auto"
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                leftIcon={<Check size={15} />}
                onClick={handleConfirmApprove}
                className="w-full sm:w-auto"
              >
                Confirm & Unlock for 5 Mins
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Reject Request Modal */}
      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title="Reject Profile Edit Request"
        subtitle={
          rejectTarget
            ? `${rejectTarget.studentName} (${rejectTarget.studentId})`
            : undefined
        }
        maxWidthClass="sm:max-w-md"
      >
        {rejectTarget && (
          <div className="space-y-4">
            <div className="rounded-xl border border-[#E8EBE5] bg-[#FAFBF8] p-3 text-xs text-[#5E6761]">
              <span className="font-semibold text-[#202923]">Requested reason:</span>{' '}
              {rejectTarget.reason}
            </div>

            <TextareaField
              id="admin-reject-reason"
              label="Rejection Reason (Optional)"
              rows={3}
              placeholder="Explain why this request is being rejected. This message will be visible to the student."
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
            />

            <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <Button
                variant="outline"
                onClick={() => setRejectTarget(null)}
                className="w-full sm:w-auto"
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                leftIcon={<X size={15} />}
                onClick={handleConfirmReject}
                className="w-full sm:w-auto"
              >
                Confirm Rejection
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
