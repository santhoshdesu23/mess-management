import {
  Calendar,
  Check,
  Eye,
  Mail,
  MapPin,
  Phone,
  Search,
  UserCheck,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
  ApplicationStatus,
  MessPlan,
  StudentApplication,
} from '../../types';
import { formatShortDate } from '../../lib/dateUtils';
import { ApproveApplicationModal } from '../../components/admin/ApproveApplicationModal';
import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Modal } from '../../components/ui/Modal';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { TextareaField } from '../../components/ui/FormField';

interface ApplicationsPageProps {
  applications: StudentApplication[];
  plans: MessPlan[];
  initialSelectedApp?: StudentApplication | null;
  onClearInitialSelected?: () => void;
  onApprove: (
    appId: string,
    assignedPlanId: string,
    messServiceStartDate: string,
    firstBillingCycleStartDate: string
  ) => void;
  onReject: (appId: string, reason?: string) => void;
}

export function ApplicationsPage({
  applications,
  plans,
  initialSelectedApp,
  onClearInitialSelected,
  onApprove,
  onReject,
}: ApplicationsPageProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | ApplicationStatus>('All');
  const [dateFilter, setDateFilter] = useState('');
  const [viewingApp, setViewingApp] = useState<StudentApplication | null>(
    initialSelectedApp ?? null
  );

  const [confirmApproveApp, setConfirmApproveApp] =
    useState<StudentApplication | null>(null);
  const [rejectModalApp, setRejectModalApp] =
    useState<StudentApplication | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return applications.filter((app) => {
      if (statusFilter !== 'All' && app.status !== statusFilter) return false;
      if (dateFilter && app.submittedDate !== dateFilter) return false;
      if (q) {
        const hay =
          `${app.name} ${app.email} ${app.hostel} ${app.id}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [applications, statusFilter, dateFilter, search]);

  const badgeVariant = (status: ApplicationStatus) => {
    if (status === 'Approved') return 'success';
    if (status === 'Rejected') return 'error';
    return 'warning';
  };

  const closeViewing = () => {
    setViewingApp(null);
    onClearInitialSelected?.();
  };

  const handleConfirmReject = () => {
    if (!rejectModalApp) return;
    onReject(rejectModalApp.id, rejectionReason.trim() || undefined);
    if (viewingApp?.id === rejectModalApp.id) {
      closeViewing();
    }
    setRejectModalApp(null);
    setRejectionReason('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-[#202923]">
            Student Applications
          </h2>
          <p className="mt-1 text-sm text-[#6B756E]">
            Review student registration submissions and make final approval decisions.
          </p>
        </div>
        <StatusBadge variant="warning" dot>
          {applications.filter((a) => a.status === 'Pending').length} Pending Review
        </StatusBadge>
      </div>

      {/* Filters & Search */}
      <Card padding="sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Application status filter">
            {(['All', 'Pending', 'Approved', 'Rejected'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={statusFilter === tab}
                onClick={() => setStatusFilter(tab)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  statusFilter === tab
                    ? 'border-[#173F35] bg-[#173F35] text-white'
                    : 'border-[#E8EBE5] bg-white text-[#5E6761] hover:bg-[#FAFBF7]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1 sm:w-64">
              <Search
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#777F79]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, email, hostel..."
                aria-label="Search applications"
                className="h-10 w-full rounded-xl border border-[#DCE1D7] bg-white pl-9 pr-3 text-xs sm:text-sm text-[#202923] placeholder:text-[#8E9690] focus:border-[#173F35] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                aria-label="Filter by submission date"
                className="h-10 rounded-xl border border-[#DCE1D7] bg-white px-3 text-xs sm:text-sm text-[#202923] focus:border-[#173F35] focus:outline-none"
              />
              {dateFilter && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setDateFilter('')}
                >
                  Clear
                </Button>
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* Applications List: Empty / Mobile Cards / Desktop Table */}
      {filtered.length === 0 ? (
        <Card padding="lg">
          <EmptyState
            icon={<UserCheck size={22} />}
            title="No Matching Applications"
            description="Adjust your search query, date filter, or status tab."
            action={
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('All');
                  setDateFilter('');
                }}
              >
                Reset Filters
              </Button>
            }
          />
        </Card>
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="space-y-3 lg:hidden">
            {filtered.map((app) => (
              <Card key={app.id} padding="md" className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name={app.name} src={app.avatarUrl} size="md" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#202923]">
                        {app.name}
                      </p>
                      <p className="truncate text-xs text-[#6B756E]">
                        {app.hostel} · {app.roomNumber}
                      </p>
                    </div>
                  </div>
                  <StatusBadge variant={badgeVariant(app.status)} dot>
                    {app.status}
                  </StatusBadge>
                </div>

                <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#E8EBE5] bg-[#FAFBF7] p-3 text-xs">
                  <div>
                    <span className="text-[#777F79]">Course</span>
                    <p className="font-medium text-[#202923] truncate">
                      {app.courseYear}
                    </p>
                  </div>
                  <div>
                    <span className="text-[#777F79]">Submitted</span>
                    <p className="font-medium text-[#202923]">
                      {formatShortDate(app.submittedDate)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Eye size={14} />}
                    onClick={() => setViewingApp(app)}
                    className="flex-1"
                  >
                    Details
                  </Button>
                  {app.status === 'Pending' && (
                    <>
                      <Button
                        variant="primary"
                        size="sm"
                        leftIcon={<Check size={14} />}
                        onClick={() => setConfirmApproveApp(app)}
                        className="flex-1"
                      >
                        Approve
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        leftIcon={<X size={14} />}
                        onClick={() => {
                          setRejectionReason('');
                          setRejectModalApp(app);
                        }}
                        className="border-[#EFC8C8] text-[#A63A3A] hover:bg-[#FCEEEE]"
                      >
                        Reject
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
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E8EBE5] bg-[#FAFBF7] text-[11px] font-semibold uppercase tracking-wider text-[#6B756E]">
                    <th className="px-5 py-3.5">Student</th>
                    <th className="px-5 py-3.5">Contact</th>
                    <th className="px-5 py-3.5">Hostel & Room</th>
                    <th className="px-5 py-3.5">Program</th>
                    <th className="px-5 py-3.5">Applied On</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8EBE5] text-sm">
                  {filtered.map((app) => (
                    <tr
                      key={app.id}
                      className="hover:bg-[#FAFBF7]/75 transition-colors"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <Avatar name={app.name} src={app.avatarUrl} size="sm" />
                          <div>
                            <p className="font-semibold text-[#202923]">
                              {app.name}
                            </p>
                            <p className="text-xs text-[#6B756E]">{app.id}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#414B44]">
                        <p>{app.email}</p>
                        <p className="text-[#6B756E]">{app.phone}</p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#202923]">
                        <p className="font-medium">{app.hostel}</p>
                        <p className="text-[#6B756E]">{app.roomNumber}</p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#414B44]">
                        <p>{app.courseYear}</p>
                        <p className="text-[#6B756E]">{app.mealPreference}</p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#5E6761]">
                        {formatShortDate(app.submittedDate)}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge variant={badgeVariant(app.status)} dot>
                          {app.status}
                        </StatusBadge>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setViewingApp(app)}
                          >
                            View
                          </Button>
                          {app.status === 'Pending' && (
                            <>
                              <Button
                                variant="secondary"
                                size="sm"
                                leftIcon={<Check size={14} />}
                                onClick={() => setConfirmApproveApp(app)}
                              >
                                Approve
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setRejectionReason('');
                                  setRejectModalApp(app);
                                }}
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

      {/* Application Details Modal */}
      <Modal
        open={Boolean(viewingApp)}
        onClose={closeViewing}
        title="Application Details"
        subtitle={viewingApp ? `Application ID: ${viewingApp.id}` : undefined}
        maxWidthClass="sm:max-w-lg"
      >
        {viewingApp && (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#E8EBE5] bg-[#FAFBF7] p-4">
              <div className="flex items-center gap-3.5">
                <Avatar
                  name={viewingApp.name}
                  src={viewingApp.avatarUrl}
                  size="lg"
                />
                <div>
                  <h4 className="text-base font-bold text-[#202923]">
                    {viewingApp.name}
                  </h4>
                  <p className="text-xs text-[#6B756E]">{viewingApp.courseYear}</p>
                </div>
              </div>
              <StatusBadge variant={badgeVariant(viewingApp.status)} dot>
                {viewingApp.status}
              </StatusBadge>
            </div>

            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
              <div className="rounded-xl border border-[#E8EBE5] p-3">
                <dt className="flex items-center gap-1.5 text-[#6B756E]">
                  <Mail size={13} aria-hidden="true" /> Email
                </dt>
                <dd className="mt-1 font-medium text-[#202923] break-all">
                  {viewingApp.email}
                </dd>
              </div>
              <div className="rounded-xl border border-[#E8EBE5] p-3">
                <dt className="flex items-center gap-1.5 text-[#6B756E]">
                  <Phone size={13} aria-hidden="true" /> Phone
                </dt>
                <dd className="mt-1 font-medium text-[#202923]">
                  {viewingApp.phone}
                </dd>
              </div>
              <div className="rounded-xl border border-[#E8EBE5] p-3">
                <dt className="flex items-center gap-1.5 text-[#6B756E]">
                  <MapPin size={13} aria-hidden="true" /> Hostel & Room
                </dt>
                <dd className="mt-1 font-medium text-[#202923]">
                  {viewingApp.hostel} · {viewingApp.roomNumber}
                </dd>
              </div>
              <div className="rounded-xl border border-[#E8EBE5] p-3">
                <dt className="flex items-center gap-1.5 text-[#6B756E]">
                  <Calendar size={13} aria-hidden="true" /> Submitted Date
                </dt>
                <dd className="mt-1 font-medium text-[#202923]">
                  {formatShortDate(viewingApp.submittedDate)}
                </dd>
              </div>
            </dl>

            <div className="flex items-center justify-between rounded-xl border border-[#E8EBE5] bg-[#FAFBF7] px-3.5 py-2.5 text-xs">
              <span className="text-[#6B756E]">Meal Preference</span>
              <span className="font-semibold text-[#173F35]">
                {viewingApp.mealPreference}
              </span>
            </div>

            {viewingApp.assignedStudentId && (
              <div className="rounded-xl border border-[#C6E3D0] bg-[#EAF5EE] px-3.5 py-2.5 text-xs text-[#1D6B44]">
                Assigned Student ID:{' '}
                <span className="font-bold">{viewingApp.assignedStudentId}</span>
              </div>
            )}

            {viewingApp.rejectionReason && (
              <div className="rounded-xl border border-[#EFC8C8] bg-[#FCEEEE] px-3.5 py-2.5 text-xs text-[#A63A3A]">
                <span className="font-semibold">Rejection Reason: </span>
                {viewingApp.rejectionReason}
              </div>
            )}

            {viewingApp.status === 'Pending' ? (
              <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
                <Button
                  variant="outline"
                  onClick={() => {
                    setRejectionReason('');
                    setRejectModalApp(viewingApp);
                  }}
                  className="border-[#EFC8C8] text-[#A63A3A] hover:bg-[#FCEEEE]"
                >
                  Reject Application
                </Button>
                <Button
                  variant="primary"
                  leftIcon={<Check size={15} />}
                  onClick={() => setConfirmApproveApp(viewingApp)}
                >
                  Approve Registration
                </Button>
              </div>
            ) : (
              <Button variant="outline" fullWidth onClick={closeViewing}>
                Close
              </Button>
            )}
          </div>
        )}
      </Modal>

      {/* Approve & Assign Mess Plan Modal */}
      <ApproveApplicationModal
        key={confirmApproveApp?.id ?? 'none'}
        application={confirmApproveApp}
        plans={plans}
        onClose={() => setConfirmApproveApp(null)}
        onConfirmApprove={(
          appId,
          assignedPlanId,
          messServiceStartDate,
          firstBillingCycleStartDate
        ) => {
          onApprove(
            appId,
            assignedPlanId,
            messServiceStartDate,
            firstBillingCycleStartDate
          );
          if (viewingApp?.id === appId) closeViewing();
          setConfirmApproveApp(null);
        }}
      />

      {/* Reject Modal with Optional Reason */}
      <Modal
        open={Boolean(rejectModalApp)}
        onClose={() => setRejectModalApp(null)}
        title="Reject Application"
        subtitle={
          rejectModalApp
            ? `Rejecting registration for ${rejectModalApp.name}`
            : undefined
        }
        maxWidthClass="sm:max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-[#414B44]">
            Confirm rejecting this registration request. You can provide an optional reason for internal records.
          </p>
          <TextareaField
            id="reject-reason"
            label="Reason for Rejection (Optional)"
            rows={3}
            placeholder="e.g., Duplicate registration or unverified hostel room..."
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
          />
          <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <Button
              variant="outline"
              onClick={() => setRejectModalApp(null)}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={handleConfirmReject}
              className="w-full sm:w-auto"
            >
              Confirm Rejection
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
