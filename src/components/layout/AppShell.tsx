import {
  Bell,
  CalendarDays,
  ChevronRight,
  Home,
  Layers,
  LayoutGrid,
  LogOut,
  Utensils,
} from 'lucide-react';
import type { ReactNode } from 'react';
import type { MoreSubScreen, PrimaryTab, StudentProfile } from '../../types';
import { Avatar } from '../ui/Avatar';
import { BrandLogo } from '../ui/BrandLogo';

interface AppShellProps {
  student: StudentProfile;
  activeTab: PrimaryTab;
  moreSubScreen: MoreSubScreen;
  unreadAnnouncementsCount: number;
  pageTitle: string;
  pageSubtitle?: string;
  onSelectTab: (tab: PrimaryTab) => void;
  onSelectMoreSubScreen: (sub: MoreSubScreen) => void;
  onOpenNotifications: () => void;
  onRequestLogout: () => void;
  children: ReactNode;
}

const DESKTOP_NAV_ITEMS: Array<{
  id: PrimaryTab;
  label: string;
  icon: typeof Home;
}> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'meals', label: 'Meals', icon: Utensils },
  { id: 'plans', label: 'Plans', icon: Layers },
  { id: 'attendance', label: 'Attendance', icon: CalendarDays },
  { id: 'more', label: 'More', icon: LayoutGrid },
];

const MOBILE_NAV_ITEMS: Array<{
  id: PrimaryTab;
  label: string;
  icon: typeof Home;
}> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'meals', label: 'Meals', icon: Utensils },
  { id: 'plans', label: 'Plans', icon: Layers },
  { id: 'more', label: 'More', icon: LayoutGrid },
];

const MORE_SUB_LABELS: Record<MoreSubScreen, string> = {
  hub: 'All Services',
  attendance: 'Meal Attendance',
  profile: 'My Profile',
  fees: 'Fees and Payments',
  complaints: 'Complaints & Feedback',
  announcements: 'Announcements',
  settings: 'Account Settings',
};

export function AppShell({
  student,
  activeTab,
  moreSubScreen,
  unreadAnnouncementsCount,
  pageTitle,
  pageSubtitle,
  onSelectTab,
  onSelectMoreSubScreen,
  onOpenNotifications,
  onRequestLogout,
  children,
}: AppShellProps) {
  return (
    <div className="min-h-screen bg-[#F7F7F2] text-[#202923] lg:flex">
      {/* Desktop Left Sidebar */}
      <aside
        aria-label="Primary student navigation"
        className="hidden lg:flex lg:w-64 xl:w-[272px] lg:shrink-0 lg:flex-col lg:sticky lg:top-0 lg:h-screen border-r border-[#E8EBE5] bg-white"
      >
        <div className="flex h-18 items-center border-b border-[#E8EBE5] px-6">
          <BrandLogo showSubtitle />
        </div>

        <nav className="flex-1 overflow-y-auto px-3.5 py-5 space-y-1.5">
          <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#777F79]">
            Student Menu
          </p>
          {DESKTOP_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#173F35] text-white shadow-xs'
                    : 'text-[#414B44] hover:bg-[#EEF3EB] hover:text-[#173F35]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon size={18} strokeWidth={2} aria-hidden="true" />
                  <span>{item.label}</span>
                </span>
                {item.id === 'more' && unreadAnnouncementsCount > 0 && !isActive && (
                  <span className="rounded-full bg-[#EEF3EB] px-2 py-0.5 text-[11px] font-semibold text-[#173F35]">
                    {unreadAnnouncementsCount}
                  </span>
                )}
              </button>
            );
          })}

          {activeTab === 'more' && (
            <div className="mt-4 pt-4 border-t border-[#E8EBE5] space-y-1">
              <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#777F79]">
                Services
              </p>
              {(Object.keys(MORE_SUB_LABELS) as MoreSubScreen[]).map((subKey) => {
                const isSubActive = moreSubScreen === subKey;
                return (
                  <button
                    key={subKey}
                    type="button"
                    onClick={() => onSelectMoreSubScreen(subKey)}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                      isSubActive
                        ? 'bg-[#EEF3EB] text-[#173F35] font-semibold'
                        : 'text-[#5E6761] hover:bg-[#F7F7F2] hover:text-[#202923]'
                    }`}
                  >
                    <span>{MORE_SUB_LABELS[subKey]}</span>
                    {isSubActive && <ChevronRight size={14} aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          )}
        </nav>

        {/* Sidebar Student Profile & Logout */}
        <div className="border-t border-[#E8EBE5] p-3.5 space-y-2.5 bg-[#FAFBF8]">
          <button
            type="button"
            onClick={() => {
              onSelectTab('more');
              onSelectMoreSubScreen('profile');
            }}
            className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-[#EEF3EB]/70 cursor-pointer"
          >
            <Avatar name={student.name} src={student.avatarUrl} size="md" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-[#202923]">
                {student.name}
              </p>
              <p className="truncate text-xs text-[#6B756E]">{student.id}</p>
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

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Desktop Top Context Bar */}
        <header className="hidden lg:flex h-18 items-center justify-between border-b border-[#E8EBE5] bg-white/85 backdrop-blur-sm px-8 sticky top-0 z-20">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-[#6B756E]">
              <span>Majestic Mess</span>
              <span>/</span>
              <span className="font-medium text-[#173F35]">
                {activeTab === 'more' && moreSubScreen !== 'hub'
                  ? `More · ${MORE_SUB_LABELS[moreSubScreen]}`
                  : DESKTOP_NAV_ITEMS.find((n) => n.id === activeTab)?.label}
              </span>
            </div>
            <h1 className="text-lg font-semibold text-[#202923] truncate">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center rounded-full border border-[#DCE5D8] bg-[#EEF3EB] px-3 py-1 text-xs font-medium text-[#173F35]">
              Prototype · Sample Demo Data
            </span>
            <button
              type="button"
              onClick={onOpenNotifications}
              aria-label={`Announcements (${unreadAnnouncementsCount} unread)`}
              className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-[#E8EBE5] bg-white text-[#414B44] transition-colors hover:bg-[#F7F7F2] hover:text-[#173F35] cursor-pointer"
            >
              <Bell size={18} />
              {unreadAnnouncementsCount > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute top-2 right-2.5 h-2 w-2 rounded-full bg-[#173F35] ring-2 ring-white"
                />
              )}
            </button>
          </div>
        </header>

        {/* Mobile Top Bar */}
        <header className="lg:hidden sticky top-0 z-20 flex items-center justify-between border-b border-[#E8EBE5] bg-white/95 backdrop-blur-sm px-4 py-3">
          <BrandLogo size="sm" />
          <div className="flex items-center gap-2">
            {pageSubtitle && (
              <span className="inline-block rounded-full border border-[#DCE5D8] bg-[#EEF3EB] px-2.5 py-0.5 text-[11px] font-medium text-[#173F35]">
                {pageSubtitle}
              </span>
            )}
            <button
              type="button"
              onClick={onOpenNotifications}
              aria-label={`Announcements (${unreadAnnouncementsCount} unread)`}
              className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-[#E8EBE5] bg-[#FAFBF8] text-[#414B44] active:bg-[#EEF3EB] cursor-pointer"
            >
              <Bell size={18} />
              {unreadAnnouncementsCount > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute top-2 right-2.5 h-2 w-2 rounded-full bg-[#173F35] ring-2 ring-white"
                />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                onSelectTab('more');
                onSelectMoreSubScreen('profile');
              }}
              aria-label="Open student profile"
              className="rounded-full cursor-pointer"
            >
              <Avatar name={student.name} src={student.avatarUrl} size="sm" />
            </button>
          </div>
        </header>

        {/* Page Main Scrollable Container */}
        <main className="flex-1 w-full max-w-[1180px] mx-auto px-4 pt-5 pb-28 sm:px-6 lg:px-8 lg:py-7">
          {children}

          <footer className="mt-10 border-t border-[#E8EBE5] pt-4 pb-2 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between text-xs text-[#777F79]">
            <span>Majestic Mess · Student Portal UI/UX Prototype</span>
            <span>Demonstration data shown for preview purposes only.</span>
          </footer>
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation */}
      <nav
        aria-label="Mobile bottom navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-[#E8EBE5] bg-white/95 backdrop-blur-md px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
      >
        <div className="mx-auto grid max-w-md grid-cols-4 gap-1">
          {MOBILE_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.id === 'more'
                ? activeTab === 'more' || activeTab === 'attendance'
                : activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center rounded-xl py-1.5 min-h-[52px] transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#173F35]'
                    : 'text-[#6B756E] hover:text-[#202923]'
                }`}
              >
                <span
                  className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                    isActive ? 'bg-[#E5EFEA] text-[#173F35]' : 'bg-transparent'
                  }`}
                >
                  <Icon size={19} strokeWidth={isActive ? 2.3 : 1.9} aria-hidden="true" />
                </span>
                <span
                  className={`mt-0.5 text-[11px] leading-tight ${
                    isActive ? 'font-semibold text-[#173F35]' : 'font-medium'
                  }`}
                >
                  {item.label}
                </span>
                {item.id === 'more' && unreadAnnouncementsCount > 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute top-1.5 right-5 h-2 w-2 rounded-full bg-[#173F35]"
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
