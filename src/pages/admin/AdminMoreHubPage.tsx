import {
  BarChart3,
  ChevronRight,
  IndianRupee,
  KeyRound,
  Layers,
  LogOut,
  Megaphone,
  MessageSquareWarning,
  Receipt,
  Settings,
  UserCheck,
  Utensils,
} from 'lucide-react';
import type { AdminNavSection, AdminProfile } from '../../types';
import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { StatusBadge } from '../../components/ui/StatusBadge';

interface AdminMoreHubPageProps {
  admin: AdminProfile;
  pendingApplicationsCount: number;
  pendingProfileRequestsCount: number;
  openComplaintsCount: number;
  onSelectSection: (section: AdminNavSection) => void;
  onRequestLogout: () => void;
}

export function AdminMoreHubPage({
  admin,
  pendingApplicationsCount,
  pendingProfileRequestsCount,
  openComplaintsCount,
  onSelectSection,
  onRequestLogout,
}: AdminMoreHubPageProps) {
  const modules: Array<{
    id: AdminNavSection;
    title: string;
    description: string;
    icon: typeof UserCheck;
    badge?: string;
    badgeVariant?: 'warning' | 'sage' | 'forest';
  }> = [
    {
      id: 'applications',
      title: 'Student Applications',
      description: 'Review new student registrations and approve or reject accounts.',
      icon: UserCheck,
      badge:
        pendingApplicationsCount > 0
          ? `${pendingApplicationsCount} Pending`
          : undefined,
      badgeVariant: 'warning',
    },
    {
      id: 'profile-requests',
      title: 'Profile Edit Requests',
      description: 'Approve 5-minute student edit windows, reject requests, and view audit logs.',
      icon: KeyRound,
      badge:
        pendingProfileRequestsCount > 0
          ? `${pendingProfileRequestsCount} Pending`
          : undefined,
      badgeVariant: 'warning',
    },
    {
      id: 'plans',
      title: 'Plan Management',
      description: 'Create and edit monthly meal combinations and plan pricing.',
      icon: Layers,
    },
    {
      id: 'attendance',
      title: 'Attendance Records',
      description: 'View date-wise breakfast, lunch, and dinner check-ins.',
      icon: BarChart3,
    },
    {
      id: 'menu',
      title: 'Meal Menu Management',
      description: 'Create, edit, and publish daily breakfast, lunch & dinner menus.',
      icon: Utensils,
    },
    {
      id: 'fees',
      title: 'Fees & Payments',
      description: 'Track monthly mess fees and manually record Cash or UPI payments.',
      icon: IndianRupee,
    },
    {
      id: 'expenses',
      title: 'Expense Management',
      description: 'Log and monitor groceries, vegetables, dairy, gas & mess costs.',
      icon: Receipt,
    },
    {
      id: 'complaints',
      title: 'Complaints & Feedback',
      description: 'Respond to student dining feedback and resolve issues.',
      icon: MessageSquareWarning,
      badge: openComplaintsCount > 0 ? `${openComplaintsCount} Open` : undefined,
      badgeVariant: 'sage',
    },
    {
      id: 'announcements',
      title: 'Announcements',
      description: 'Draft, preview, and publish official hostel mess notices.',
      icon: Megaphone,
    },
    {
      id: 'reports',
      title: 'Reports & Analytics',
      description: 'Summaries for students, attendance, fees & expenses.',
      icon: BarChart3,
    },
    {
      id: 'settings',
      title: 'Admin Settings',
      description: 'Manage admin profile, mess fee defaults, timings & security.',
      icon: Settings,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-[#202923]">Admin Modules</h2>
        <p className="mt-1 text-sm text-[#6B756E]">
          Quick access to all Majestic Mess administrative tools.
        </p>
      </div>

      {/* Admin Card */}
      <Card padding="md">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <Avatar name={admin.name} src={admin.avatarUrl} size="lg" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="truncate text-base font-bold text-[#202923]">
                  {admin.name}
                </h3>
                <StatusBadge variant="forest">Admin</StatusBadge>
              </div>
              <p className="truncate text-xs text-[#6B756E]">{admin.email}</p>
              <p className="mt-0.5 text-xs font-medium text-[#173F35]">
                {admin.roleTitle}
              </p>
            </div>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onSelectSection('settings')}
          >
            Settings
          </Button>
        </div>
      </Card>

      {/* Modules Grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {modules.map((mod) => {
          const Icon = mod.icon;
          return (
            <button
              key={mod.id}
              type="button"
              onClick={() => onSelectSection(mod.id)}
              className="group flex items-start justify-between gap-3 rounded-2xl border border-[#E8EBE5] bg-white p-4 text-left shadow-[0_1px_2px_rgba(23,63,53,0.03)] transition-all hover:border-[#A8B9A0] cursor-pointer"
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF3EB] text-[#173F35] group-hover:bg-[#173F35] group-hover:text-white transition-colors">
                  <Icon size={19} aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-[#202923]">
                      {mod.title}
                    </h3>
                    {mod.badge && (
                      <StatusBadge variant={mod.badgeVariant ?? 'neutral'}>
                        {mod.badge}
                      </StatusBadge>
                    )}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#6B756E]">
                    {mod.description}
                  </p>
                </div>
              </div>
              <ChevronRight
                size={16}
                className="mt-1 shrink-0 text-[#8E9690] group-hover:text-[#173F35]"
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>

      {/* Mobile Log Out */}
      <Card padding="md" className="border-[#EFC8C8] bg-[#FFFDFD]">
        <Button
          variant="outline"
          size="lg"
          fullWidth
          leftIcon={<LogOut size={17} />}
          onClick={onRequestLogout}
          className="border-[#EFC8C8] bg-[#FCEEEE] text-[#A63A3A] hover:bg-[#F8DFDF]"
        >
          Log Out of Admin Portal
        </Button>
      </Card>
    </div>
  );
}
