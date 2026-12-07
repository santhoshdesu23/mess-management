import {
  BarChart3,
  Bell,
  CalendarCheck,
  ClipboardList,
  IndianRupee,
  KeyRound,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Megaphone,
  MessageSquareWarning,
  QrCode,
  Receipt,
  Settings,
  ShieldCheck,
  UserCheck,
  Users,
  Utensils,
} from 'lucide-react';
import type { ReactNode } from 'react';
import type { AdminNavSection, AdminProfile } from '../../types';
import { Avatar } from '../ui/Avatar';
import { BrandLogo } from '../ui/BrandLogo';

interface AdminShellProps {
  admin: AdminProfile;
  activeSection: AdminNavSection;
  pageTitle: string;
  pendingApplicationsCount: number;
  pendingProfileRequestsCount: number;
  openComplaintsCount: number;
  onSelectSection: (section: AdminNavSection) => void;
  onRequestLogout: () => void;
  children: ReactNode;
}

const SIDEBAR_ITEMS: Array<{
  id: AdminNavSection;
  label: string;
  icon: typeof LayoutDashboard;
  badgeKey?: 'applications' | 'profileRequests' | 'complaints';
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  {
    id: 'applications',
    label: 'Student Applications',
    icon: UserCheck,
    badgeKey: 'applications',
  },
  {
    id: 'profile-requests',
    label: 'Profile Requests',
    icon: KeyRound,
    badgeKey: 'profileRequests',
  },
  { id: 'students', label: 'Students', icon: Users },
  { id: 'plans', label: 'Plan Management', icon: Layers },
  { id: 'scanner', label: 'QR Scanner', icon: QrCode },
  { id: 'attendance', label: 'Attendance', icon: CalendarCheck },
  { id: 'menu', label: 'Meal Menu', icon: Utensils },
  { id: 'fees', label: 'Fees & Payments', icon: IndianRupee },
  { id: 'expenses', label: 'Expenses', icon: Receipt },
  {
    id: 'complaints',
    label: 'Complaints',
    icon: MessageSquareWarning,
    badgeKey: 'complaints',
  },
  { id: 'announcements', label: 'Announcements', icon: Megaphone },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const MOBILE_NAV_ITEMS: Array<{
  id: AdminNavSection;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'students', label: 'Students', icon: Users },
  { id: 'scanner', label: 'Scan', icon: QrCode },
  { id: 'plans', label: 'Plans', icon: Layers },
  { id: 'more', label: 'More', icon: LayoutGrid },
];

const SECTION_LABELS: Record<AdminNavSection, string> = {
  dashboard: 'Dashboard',
  applications: 'Student Applications',
  'profile-requests': 'Profile Edit Requests',
  students: 'Students',
  plans: 'Plan Management',
  scanner: 'QR Scanner',
  attendance: 'Attendance',
  menu: 'Meal Menu',
  fees: 'Fees & Payments',
  expenses: 'Expenses',
  complaints: 'Complaints & Feedback',
  announcements: 'Announcements',
  reports: 'Reports & Analytics',
  settings: 'Admin Settings',
  more: 'All Modules',
};

export function AdminShell({
  admin,
  activeSection,
  pageTitle,
  pendingApplicationsCount,
  pendingProfileRequestsCount,
  openComplaintsCount,
  onSelectSection,
  onRequestLogout,
  children,
}: AdminShellProps) {
  const totalAttentionCount =
    pendingApplicationsCount + pendingProfileRequestsCount;

  const getBadgeCount = (
    key?: 'applications' | 'profileRequests' | 'complaints'
  ) => {
    if (key === 'applications') return pendingApplicationsCount;
    if (key === 'profileRequests') return pendingProfileRequestsCount;
    if (key === 'complaints') return openComplaintsCount;
    return 0;
  };

  const isMobileMoreActive =
    activeSection === 'more' ||
    !['dashboard', 'students', 'scanner', 'plans'].includes(activeSection);

  return (
    <div className="min-h-screen bg-[#F7F7F2] text-[#202923] lg:flex">
      {/* Desktop Sticky Left Sidebar */}
      <aside
        aria-label="Admin portal navigation"
        className="hidden lg:flex lg:w-64 xl:w-[272px] lg:shrink-0 lg:flex-col lg:sticky lg:top-0 lg:h-screen border-r border-[#E8EBE5] bg-white"
      >
        <div className="flex h-18 items-center justify-between border-b border-[#E8EBE5] px-5">
          <BrandLogo />
          <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF3EB] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#173F35]">
            <ShieldCheck size={11} aria-hidden="true" />
            Admin
          </span>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#777F79]">
            Mess Operations
          </p>
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            const badge = getBadgeCount(item.badgeKey);

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-[13px] font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#173F35] text-white shadow-xs'
                    : 'text-[#414B44] hover:bg-[#EEF3EB] hover:text-[#173F35]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon size={17} strokeWidth={2} className="shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </span>
                {badge > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-[#FDF4E3] text-[#9A5B13]'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Admin Sidebar Footer */}
        <div className="border-t border-[#E8EBE5] p-3.5 space-y-2.5 bg-[#FAFBF8]">
          <button
            type="button"
            onClick={() => onSelectSection('settings')}
            className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-[#EEF3EB]/70 cursor-pointer"
          >
            <Avatar name={admin.name} src={admin.avatarUrl} size="md" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-[#202923]">
                {admin.name}
              </p>
              <p className="truncate text-xs text-[#6B756E]">{admin.roleTitle}</p>
            </div>
          </button>

          <button
            type="button"
            onClick={onRequestLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#E8EBE5] bg-white px-3 py-2 text-xs font-medium text-[#414B44] transition-colors hover:border-[#EFC8C8] hover:bg-[#FCEEEE] hover:text-[#A63A3A] cursor-pointer"
          >
            <LogOut size={15} aria-hidden="true" />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Desktop Top Bar */}
        <header className="hidden lg:flex h-18 items-center justify-between border-b border-[#E8EBE5] bg-white/85 backdrop-blur-sm px-8 sticky top-0 z-20">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-[#6B756E]">
              <span>Majestic Mess Admin</span>
              <span>/</span>
              <span className="font-medium text-[#173F35]">
                {SECTION_LABELS[activeSection]}
              </span>
            </div>
            <h1 className="text-lg font-semibold text-[#202923] truncate">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE5D8] bg-[#EEF3EB] px-3 py-1 text-xs font-medium text-[#173F35]">
              <ClipboardList size={13} aria-hidden="true" />
              Admin Prototype · Demo Data
            </span>
            <button
              type="button"
              onClick={() =>
                onSelectSection(
                  pendingApplicationsCount > 0
                    ? 'applications'
                    : pendingProfileRequestsCount > 0
                      ? 'profile-requests'
                      : 'complaints'
                )
              }
              aria-label={`Pending reviews (${totalAttentionCount})`}
              className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-[#E8EBE5] bg-white text-[#414B44] transition-colors hover:bg-[#F7F7F2] hover:text-[#173F35] cursor-pointer"
            >
              <Bell size={18} />
              {totalAttentionCount > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute top-2 right-2.5 h-2 w-2 rounded-full bg-[#B9721D] ring-2 ring-white"
                />
              )}
            </button>
          </div>
        </header>

        {/* Mobile Top Bar */}
        <header className="lg:hidden sticky top-0 z-20 flex items-center justify-between border-b border-[#E8EBE5] bg-white/95 backdrop-blur-sm px-4 py-3">
          <div className="flex items-center gap-2">
            <BrandLogo size="sm" />
            <span className="rounded-full border border-[#DCE5D8] bg-[#EEF3EB] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#173F35]">
              Admin
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onSelectSection(
                  pendingApplicationsCount > 0
                    ? 'applications'
                    : pendingProfileRequestsCount > 0
                      ? 'profile-requests'
                      : 'complaints'
                )
              }
              aria-label={`Pending requests (${totalAttentionCount})`}
              className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-[#E8EBE5] bg-[#FAFBF8] text-[#414B44] active:bg-[#EEF3EB] cursor-pointer"
            >
              <Bell size={18} />
              {totalAttentionCount > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute top-2 right-2.5 h-2 w-2 rounded-full bg-[#B9721D] ring-2 ring-white"
                />
              )}
            </button>
            <button
              type="button"
              onClick={() => onSelectSection('settings')}
              aria-label="Open admin settings"
              className="rounded-full cursor-pointer"
            >
              <Avatar name={admin.name} src={admin.avatarUrl} size="sm" />
            </button>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 w-full max-w-[1220px] mx-auto px-4 pt-5 pb-28 sm:px-6 lg:px-8 lg:py-7">
          {children}

          <footer className="mt-10 border-t border-[#E8EBE5] pt-4 pb-2 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between text-xs text-[#777F79]">
            <span>Majestic Mess · Hostel Management Admin Portal</span>
            <span>Frontend prototype — simulated session state only.</span>
          </footer>
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation (Dashboard, Students, Scan, Plans, More) */}
      <nav
        aria-label="Mobile admin navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-[#E8EBE5] bg-white/95 backdrop-blur-md px-1.5 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 gap-0.5">
          {MOBILE_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.id === 'more'
                ? isMobileMoreActive
                : activeSection === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center rounded-xl py-1.5 min-h-[52px] transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#173F35]'
                    : 'text-[#6B756E] hover:text-[#202923]'
                }`}
              >
                <span
                  className={`flex h-7 w-11 items-center justify-center rounded-full transition-colors ${
                    isActive ? 'bg-[#E5EFEA] text-[#173F35]' : 'bg-transparent'
                  }`}
                >
                  <Icon
                    size={19}
                    strokeWidth={isActive ? 2.3 : 1.9}
                    aria-hidden="true"
                  />
                </span>
                <span
                  className={`mt-0.5 text-[11px] leading-tight ${
                    isActive ? 'font-semibold text-[#173F35]' : 'font-medium'
                  }`}
                >
                  {item.label}
                </span>
                {item.id === 'more' && totalAttentionCount > 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute top-1.5 right-3.5 h-2 w-2 rounded-full bg-[#B9721D]"
                  />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
