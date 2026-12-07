import {
  Calendar,
  Edit3,
  Eye,
  Megaphone,
  Pin,
  Plus,
  Send,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import type {
  AdminAnnouncementCategory,
  AdminAnnouncementRecord,
  AnnouncementPublishStatus,
} from '../../types';
import { DEMO_TODAY_ISO, formatShortDate } from '../../lib/dateUtils';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import {
  InputField,
  SelectField,
  TextareaField,
} from '../../components/ui/FormField';
import { ConfirmDialog, Modal } from '../../components/ui/Modal';
import { StatusBadge } from '../../components/ui/StatusBadge';

interface AdminAnnouncementsPageProps {
  announcements: AdminAnnouncementRecord[];
  onSaveAnnouncement: (
    payload: Omit<AdminAnnouncementRecord, 'id'>,
    editingId?: string
  ) => void;
  onPublishDraft: (id: string) => void;
  onDeleteAnnouncement: (id: string) => void;
}

const CATEGORIES: AdminAnnouncementCategory[] = [
  'General',
  'Menu Update',
  'Holiday',
  'Important Notice',
  'Payment Reminder',
];

export function AdminAnnouncementsPage({
  announcements,
  onSaveAnnouncement,
  onPublishDraft,
  onDeleteAnnouncement,
}: AdminAnnouncementsPageProps) {
  const [statusFilter, setStatusFilter] = useState<
    'All' | AnnouncementPublishStatus
  >('All');

  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] =
    useState<AdminAnnouncementRecord | null>(null);
  const [previewItem, setPreviewItem] =
    useState<Omit<AdminAnnouncementRecord, 'id'> | null>(null);
  const [deleteTarget, setDeleteTarget] =
    useState<AdminAnnouncementRecord | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] =
    useState<AdminAnnouncementCategory>('General');
  const [description, setDescription] = useState('');
  const [publishedDate, setPublishedDate] = useState(DEMO_TODAY_ISO);
  const [pinned, setPinned] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const filtered = announcements.filter((a) =>
    statusFilter === 'All' ? true : a.status === statusFilter
  );

  const openCreateModal = () => {
    setEditingItem(null);
    setTitle('');
    setCategory('General');
    setDescription('');
    setPublishedDate(DEMO_TODAY_ISO);
    setPinned(false);
    setErrors({});
    setFormOpen(true);
  };

  const openEditModal = (item: AdminAnnouncementRecord) => {
    setEditingItem(item);
    setTitle(item.title);
    setCategory(item.category);
    setDescription(item.description);
    setPublishedDate(item.publishedDate);
    setPinned(Boolean(item.pinned));
    setErrors({});
    setFormOpen(true);
  };

  const validateForm = () => {
    const errs: Record<string, string> = {};
    if (!title.trim() || title.trim().length < 4) {
      errs.title = 'Announcement title is required.';
    }
    if (!description.trim() || description.trim().length < 10) {
      errs.description = 'Description must be at least 10 characters.';
    }
    if (!publishedDate) errs.publishedDate = 'Publication date is required.';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = (
    status: AnnouncementPublishStatus,
    e?: FormEvent
  ) => {
    e?.preventDefault();
    if (!validateForm()) return;
    onSaveAnnouncement(
      {
        title: title.trim(),
        category,
        description: description.trim(),
        publishedDate,
        status,
        pinned,
      },
      editingItem?.id
    );
    setFormOpen(false);
    setPreviewItem(null);
  };

  const handleOpenPreview = () => {
    if (!validateForm()) return;
    setPreviewItem({
      title: title.trim(),
      category,
      description: description.trim(),
      publishedDate,
      status: 'Published',
      pinned,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-[#202923]">Announcements</h2>
          <p className="mt-1 text-sm text-[#6B756E]">
            Create, preview, and publish mess notices. Published notices sync with the Student Portal.
          </p>
        </div>

        <Button
          variant="primary"
          leftIcon={<Plus size={16} />}
          onClick={openCreateModal}
        >
          New Announcement
        </Button>
      </div>

      {/* Status Tabs */}
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Announcement status filter">
        {(['All', 'Published', 'Draft'] as const).map((tab) => (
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

      {filtered.length === 0 ? (
        <Card padding="lg">
          <EmptyState
            icon={<Megaphone size={22} />}
            title="No Announcements Yet"
            description="Create a new announcement to publish updates to hostel students."
            action={
              <Button variant="secondary" size="sm" onClick={openCreateModal}>
                Create Announcement
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filtered.map((item) => (
            <Card key={item.id} padding="md" className="flex flex-col justify-between space-y-3">
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <StatusBadge variant="sage">{item.category}</StatusBadge>
                    {item.pinned && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#173F35]">
                        <Pin size={11} /> Pinned
                      </span>
                    )}
                  </div>
                  <StatusBadge
                    variant={item.status === 'Published' ? 'success' : 'warning'}
                    dot
                  >
                    {item.status}
                  </StatusBadge>
                </div>

                <h3 className="text-base font-semibold text-[#202923]">
                  {item.title}
                </h3>
                <p className="text-sm leading-relaxed text-[#414B44]">
                  {item.description}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E8EBE5] pt-3">
                <span className="inline-flex items-center gap-1.5 text-xs text-[#6B756E]">
                  <Calendar size={13} aria-hidden="true" />
                  {formatShortDate(item.publishedDate)}
                </span>

                <div className="flex flex-wrap items-center gap-1.5">
                  {item.status === 'Draft' && (
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={<Send size={13} />}
                      onClick={() => onPublishDraft(item.id)}
                    >
                      Publish
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Edit3 size={13} />}
                    onClick={() => openEditModal(item)}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDeleteTarget(item)}
                    aria-label={`Delete ${item.title}`}
                    className="text-[#A63A3A] hover:bg-[#FCEEEE]"
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create / Edit Announcement Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingItem ? 'Edit Announcement' : 'Create Announcement'}
        subtitle="Draft or publish notices for resident students"
        maxWidthClass="sm:max-w-lg"
      >
        <form onSubmit={(e) => handleSave('Published', e)} noValidate className="space-y-4">
          <InputField
            id="ann-title"
            label="Announcement Title"
            required
            placeholder="e.g., Sunday Special Lunch Timing Update"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            error={errors.title}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <SelectField
              id="ann-cat"
              label="Category"
              required
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as AdminAnnouncementCategory)
              }
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </SelectField>

            <InputField
              id="ann-date"
              label="Publication Date"
              type="date"
              required
              value={publishedDate}
              onChange={(e) => setPublishedDate(e.target.value)}
              error={errors.publishedDate}
            />
          </div>

          <TextareaField
            id="ann-desc"
            label="Description"
            required
            rows={4}
            placeholder="Write a clear, helpful mess announcement..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            error={errors.description}
          />

          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#202923] cursor-pointer">
            <input
              type="checkbox"
              checked={pinned}
              onChange={(e) => setPinned(e.target.checked)}
              className="h-4 w-4 rounded border-[#DCE1D7] accent-[#173F35]"
            />
            <span>Pin announcement at top of Student feed</span>
          </label>

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-between">
            <Button
              variant="ghost"
              leftIcon={<Eye size={14} />}
              onClick={handleOpenPreview}
            >
              Preview Notice
            </Button>

            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button
                variant="outline"
                onClick={() => handleSave('Draft')}
              >
                Save Draft
              </Button>
              <Button
                type="submit"
                variant="primary"
                leftIcon={<Send size={14} />}
              >
                Publish Now
              </Button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Preview Before Publication Modal */}
      <Modal
        open={Boolean(previewItem)}
        onClose={() => setPreviewItem(null)}
        title="Student View Preview"
        subtitle="How this notice will appear inside the Student Portal"
        maxWidthClass="sm:max-w-md"
      >
        {previewItem && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-[#A8B9A0] bg-[#FCFDFA] p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <StatusBadge variant="forest">{previewItem.category}</StatusBadge>
                {previewItem.pinned && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#173F35]">
                    <Pin size={11} /> Pinned
                  </span>
                )}
              </div>
              <h4 className="text-base font-semibold text-[#202923]">
                {previewItem.title}
              </h4>
              <p className="text-sm leading-relaxed text-[#414B44]">
                {previewItem.description}
              </p>
              <p className="text-xs text-[#6B756E] pt-1 border-t border-[#E8EBE5]">
                Published {formatShortDate(previewItem.publishedDate)}
              </p>
            </div>

            <div className="flex gap-2 justify-end">
              <Button
                variant="outline"
                onClick={() => setPreviewItem(null)}
              >
                Back to Edit
              </Button>
              <Button
                variant="primary"
                leftIcon={<Send size={14} />}
                onClick={() => handleSave('Published')}
              >
                Confirm & Publish
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) onDeleteAnnouncement(deleteTarget.id);
        }}
        title="Delete Announcement?"
        description={
          deleteTarget
            ? `Permanently remove "${deleteTarget.title}" from the announcement list?`
            : ''
        }
        confirmLabel="Delete"
        confirmVariant="danger"
      />
    </div>
  );
}
