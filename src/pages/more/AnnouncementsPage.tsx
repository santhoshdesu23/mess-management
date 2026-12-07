import { Calendar, CheckCheck, Megaphone, Pin } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { AnnouncementCategory, AnnouncementItem } from '../../types';
import { formatShortDate } from '../../lib/dateUtils';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { MoreBackBar } from './MoreBackBar';

interface AnnouncementsPageProps {
  announcements: AnnouncementItem[];
  onBack: () => void;
  onMarkAllRead: () => void;
}

const FILTERS: Array<'All' | AnnouncementCategory> = [
  'All',
  'Menu Update',
  'Schedule',
  'Billing Notice',
  'General',
];

export function AnnouncementsPage({
  announcements,
  onBack,
  onMarkAllRead,
}: AnnouncementsPageProps) {
  const [categoryFilter, setCategoryFilter] =
    useState<'All' | AnnouncementCategory>('All');

  const unreadCount = announcements.filter((a) => a.isUnread).length;

  const filtered = useMemo(() => {
    if (categoryFilter === 'All') return announcements;
    return announcements.filter((a) => a.category === categoryFilter);
  }, [announcements, categoryFilter]);

  const badgeVariant = (cat: AnnouncementCategory) => {
    if (cat === 'Menu Update') return 'forest';
    if (cat === 'Schedule') return 'warning';
    if (cat === 'Billing Notice') return 'sage';
    return 'neutral';
  };

  return (
    <div className="space-y-6">
      <MoreBackBar
        title="Announcements"
        subtitle="Official hostel mess notices, dining timings, and menu updates"
        onBack={onBack}
        action={
          unreadCount > 0 && (
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<CheckCheck size={15} />}
              onClick={onMarkAllRead}
            >
              Mark all read
            </Button>
          )
        }
      />

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter announcements">
        {FILTERS.map((cat) => (
          <button
            key={cat}
            type="button"
            role="tab"
            aria-selected={categoryFilter === cat}
            onClick={() => setCategoryFilter(cat)}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              categoryFilter === cat
                ? 'border-[#173F35] bg-[#173F35] text-white'
                : 'border-[#E8EBE5] bg-white text-[#5E6761] hover:bg-[#FAFBF7]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <Card padding="lg">
          <EmptyState
            icon={<Megaphone size={22} />}
            title="No Announcements in This Category"
            description="Check another notice category or view all announcements."
            action={
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setCategoryFilter('All')}
              >
                Show All Notices
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filtered.map((item) => (
            <Card
              key={item.id}
              padding="md"
              className={`flex flex-col justify-between space-y-3 ${
                item.isUnread ? 'border-[#A8B9A0] bg-[#FCFDFA]' : ''
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <StatusBadge variant={badgeVariant(item.category)}>
                      {item.category}
                    </StatusBadge>
                    {item.pinned && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#173F35]">
                        <Pin size={12} aria-hidden="true" /> Pinned
                      </span>
                    )}
                  </div>
                  {item.isUnread && (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#173F35]">
                      <span className="h-2 w-2 rounded-full bg-[#173F35]" />
                      New
                    </span>
                  )}
                </div>

                <h3 className="text-base font-semibold text-[#202923]">
                  {item.title}
                </h3>
                <p className="text-sm leading-relaxed text-[#414B44]">
                  {item.description}
                </p>
              </div>

              <div className="flex items-center gap-1.5 border-t border-[#E8EBE5] pt-3 text-xs text-[#6B756E]">
                <Calendar size={13} aria-hidden="true" />
                <span>Published {formatShortDate(item.publishedDate)}</span>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
