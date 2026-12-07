import {
  CalendarDays,
  ChevronRight,
  IndianRupee,
  Megaphone,
  MessageSquareWarning,
  Settings,
  UserCircle2,
} from 'lucide-react';
import type { MoreSubScreen, StudentProfile } from '../../types';
import { Avatar } from '../../components/ui/Avatar';
import { Card } from '../../components/ui/Card';
import { StatusBadge } from '../../components/ui/StatusBadge';

interface MoreHubPageProps {
  student: StudentProfile;
  unreadAnnouncementsCount: number;
  openComplaintsCount: number;
  onNavigate: (sub: MoreSubScreen) => void;
}

export function MoreHubPage({
  student,
  unreadAnnouncementsCount,
  openComplaintsCount,
  onNavigate,
}: MoreHubPageProps) {
  const services: Array<{
    id: Exclude<MoreSubScreen, 'hub'>;
    title: string;
    description: string;
    icon: typeof UserCircle2;
    badge?: string;
    badgeVariant?: 'forest' | 'sage' | 'warning' | 'neutral';
  }> = [
    {
      id: 'attendance',
      title: 'Attendance',
      description: 'Check your monthly meal attendance calendar and logged dining days.',
      icon: CalendarDays,
    },
    {
      id: 'profile',
      title: 'My Profile',
      description: 'View your student profile, lock protection status, and edit requests.',
      icon: UserCircle2,
    },
    {
      id: 'fees',
      title: 'Fees and Payments',
      description: 'Monthly fixed mess fee, current billing cycle, and payment records.',
      icon: IndianRupee,
    },
    {
      id: 'complaints',
      title: 'Complaints and Feedback',
      description: 'Submit dining feedback, report issues, and view updates.',
      icon: MessageSquareWarning,
      badge: openComplaintsCount > 0 ? `${openComplaintsCount} Active` : undefined,
      badgeVariant: 'sage',
    },
    {
      id: 'announcements',
      title: 'Announcements',
      description: 'Read official mess notices, schedule changes, and menu updates.',
      icon: Megaphone,
      badge:
        unreadAnnouncementsCount > 0
          ? `${unreadAnnouncementsCount} New`
          : undefined,
      badgeVariant: 'forest',
    },
    {
      id: 'settings',
      title: 'Account Settings',
      description: 'Update your password, notification preferences, or log out.',
      icon: Settings,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-[#202923]">More & Services</h2>
        <p className="mt-1 text-sm text-[#6B756E]">
          Manage your hostel mess profile, fee ledger, feedback, and notices.
        </p>
      </div>

      {/* Student Overview Banner */}
      <Card padding="md" className="bg-white">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <Avatar name={student.name} src={student.avatarUrl} size="lg" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-bold text-[#202923] sm:text-lg">
                  {student.name}
                </h3>
                <StatusBadge variant="sage">{student.id}</StatusBadge>
              </div>
              <p className="mt-0.5 truncate text-xs sm:text-sm text-[#6B756E]">
                {student.email} · {student.hostel}, {student.roomNumber}
              </p>
              <p className="mt-1 text-xs font-medium text-[#173F35]">
                {student.planName} · {student.mealPreference}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#D4E0CD] bg-[#EEF3EB] px-4 text-xs font-semibold text-[#173F35] hover:bg-[#E1EADA] cursor-pointer shrink-0"
          >
            <span>View Profile</span>
            <ChevronRight size={15} aria-hidden="true" />
          </button>
        </div>
      </Card>

      {/* Services Navigation Grid (1-col Mobile List / 3-col Desktop Cards) */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
        {services.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className="group flex flex-col justify-between rounded-2xl border border-[#E8EBE5] bg-white p-4 sm:p-5 text-left shadow-[0_1px_2px_rgba(23,63,53,0.03)] transition-all hover:border-[#A8B9A0] hover:shadow-[0_4px_12px_rgba(23,63,53,0.06)] active:scale-[0.995] cursor-pointer"
            >
              <div className="flex w-full items-start justify-between gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEF3EB] text-[#173F35] transition-colors group-hover:bg-[#173F35] group-hover:text-white">
                  <Icon size={20} strokeWidth={2} aria-hidden="true" />
                </div>
                <div className="flex items-center gap-2">
                  {item.badge && (
                    <StatusBadge variant={item.badgeVariant ?? 'neutral'}>
                      {item.badge}
                    </StatusBadge>
                  )}
                  <ChevronRight
                    size={17}
                    className="text-[#8E9690] transition-transform group-hover:translate-x-0.5 group-hover:text-[#173F35]"
                    aria-hidden="true"
                  />
                </div>
              </div>

              <div className="mt-4">
                <h3 className="text-base font-semibold text-[#202923]">
                  {item.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#6B756E]">
                  {item.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
