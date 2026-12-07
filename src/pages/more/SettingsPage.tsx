import {
  Bell,
  ChevronRight,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  UserCog,
} from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import type { NotificationPrefs } from '../../types';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { InputField } from '../../components/ui/FormField';
import { ConfirmDialog } from '../../components/ui/Modal';
import { MoreBackBar } from './MoreBackBar';

interface SettingsPageProps {
  prefs: NotificationPrefs;
  canEditProfile?: boolean;
  onBack: () => void;
  onOpenEditProfile: () => void;
  onTogglePref: (key: keyof NotificationPrefs) => void;
  onChangePasswordSuccess: () => void;
  onRequestLogout: () => void;
}

export function SettingsPage({
  prefs,
  canEditProfile = false,
  onBack,
  onOpenEditProfile,
  onTogglePref,
  onChangePasswordSuccess,
  onRequestLogout,
}: SettingsPageProps) {
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [pwdErrors, setPwdErrors] = useState<Record<string, string>>({});
  const [confirmPwdDialog, setConfirmPwdDialog] = useState(false);

  const handlePasswordSubmit = (e: FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!currentPwd) {
      nextErrors.current = 'Please enter your current password.';
    }
    if (newPwd.length < 8) {
      nextErrors.newPwd = 'New password must be at least 8 characters.';
    }
    if (confirmPwd !== newPwd) {
      nextErrors.confirm = 'Passwords do not match.';
    }
    setPwdErrors(nextErrors);
    if (Object.keys(nextErrors).length === 0) {
      setConfirmPwdDialog(true);
    }
  };

  const confirmPasswordUpdate = () => {
    setCurrentPwd('');
    setNewPwd('');
    setConfirmPwd('');
    onChangePasswordSuccess();
  };

  const prefItems: Array<{
    key: keyof NotificationPrefs;
    label: string;
    description: string;
  }> = [
    {
      key: 'menuUpdates',
      label: 'Daily Menu Updates',
      description: 'Notify when weekly menus or special meals are published.',
    },
    {
      key: 'announcements',
      label: 'Mess Announcements',
      description: 'Important dining schedule changes and kitchen notices.',
    },
    {
      key: 'feeReminders',
      label: 'Monthly Fee Reminders',
      description: 'Friendly reminders for upcoming monthly billing due dates.',
    },
  ];

  return (
    <div className="space-y-6">
      <MoreBackBar
        title="Account Settings"
        subtitle="Manage your profile shortcut, password, and notification preferences"
        onBack={onBack}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Edit Profile Shortcut + Change Password */}
        <div className="lg:col-span-6 space-y-6">
          <Card padding="md">
            <button
              type="button"
              onClick={onOpenEditProfile}
              className="flex w-full items-center justify-between gap-3 text-left group cursor-pointer"
            >
              <div className="flex items-center gap-3.5">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEF3EB] text-[#173F35]">
                  <UserCog size={20} aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-[#202923]">
                    {canEditProfile
                      ? 'Edit Student Profile (Unlocked)'
                      : 'Student Profile & Lock Status'}
                  </h3>
                  <p className="text-xs text-[#6B756E]">
                    {canEditProfile
                      ? 'Active 5-minute edit window — update your photo or details'
                      : 'Profile is locked — view your info or request admin edit permission'}
                  </p>
                </div>
              </div>
              <ChevronRight
                size={18}
                className="text-[#777F79] transition-transform group-hover:translate-x-0.5 group-hover:text-[#173F35]"
                aria-hidden="true"
              />
            </button>
          </Card>

          <Card padding="md">
            <div className="flex items-center gap-2.5 border-b border-[#E8EBE5] pb-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF3EB] text-[#173F35]">
                <Lock size={17} aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-[#202923]">
                  Change Password
                </h3>
                <p className="text-xs text-[#6B756E]">
                  Prototype visual verification only
                </p>
              </div>
            </div>

            <form onSubmit={handlePasswordSubmit} noValidate className="mt-4 space-y-4">
              <InputField
                id="settings-cur-pwd"
                label="Current Password"
                type={showCurrent ? 'text' : 'password'}
                required
                placeholder="Enter current password"
                value={currentPwd}
                onChange={(e) => setCurrentPwd(e.target.value)}
                error={pwdErrors.current}
                rightAdornment={
                  <button
                    type="button"
                    onClick={() => setShowCurrent((v) => !v)}
                    aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
                    className="rounded-lg p-1.5 text-[#6B756E] hover:bg-[#F2F4EF] cursor-pointer"
                  >
                    {showCurrent ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                }
              />

              <InputField
                id="settings-new-pwd"
                label="New Password"
                type={showNew ? 'text' : 'password'}
                required
                placeholder="Minimum 8 characters"
                value={newPwd}
                onChange={(e) => setNewPwd(e.target.value)}
                error={pwdErrors.newPwd}
                rightAdornment={
                  <button
                    type="button"
                    onClick={() => setShowNew((v) => !v)}
                    aria-label={showNew ? 'Hide new password' : 'Show new password'}
                    className="rounded-lg p-1.5 text-[#6B756E] hover:bg-[#F2F4EF] cursor-pointer"
                  >
                    {showNew ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                }
              />

              <InputField
                id="settings-confirm-pwd"
                label="Confirm New Password"
                type={showNew ? 'text' : 'password'}
                required
                placeholder="Re-enter new password"
                value={confirmPwd}
                onChange={(e) => setConfirmPwd(e.target.value)}
                error={pwdErrors.confirm}
              />

              <Button type="submit" variant="primary" fullWidth>
                Update Password
              </Button>
            </form>
          </Card>
        </div>

        {/* Right: Notification Preferences + Logout */}
        <div className="lg:col-span-6 space-y-6">
          <Card padding="md">
            <div className="flex items-center gap-2.5 border-b border-[#E8EBE5] pb-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF3EB] text-[#173F35]">
                <Bell size={17} aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-[#202923]">
                  Notification Preferences
                </h3>
                <p className="text-xs text-[#6B756E]">
                  Choose which alerts you want to receive
                </p>
              </div>
            </div>

            <div className="mt-2 divide-y divide-[#E8EBE5]">
              {prefItems.map((item) => {
                const enabled = prefs[item.key];
                return (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-4 py-3.5"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#202923]">
                        {item.label}
                      </p>
                      <p className="text-xs text-[#6B756E] mt-0.5">
                        {item.description}
                      </p>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      aria-label={item.label}
                      onClick={() => onTogglePref(item.key)}
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                        enabled ? 'bg-[#173F35]' : 'bg-[#D5DBD0]'
                      }`}
                    >
                      <span
                        className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-xs transition-transform ${
                          enabled ? 'translate-x-5.5' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card padding="md" className="border-[#EFC8C8] bg-[#FFFDFD]">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-base font-semibold text-[#202923]">
                  Sign Out
                </h3>
                <p className="text-xs text-[#6B756E] mt-0.5">
                  Return to the Majestic Mess login screen.
                </p>
              </div>
              <Button
                variant="danger"
                leftIcon={<LogOut size={16} />}
                onClick={onRequestLogout}
                className="w-full sm:w-auto"
              >
                Log out
              </Button>
            </div>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={confirmPwdDialog}
        onClose={() => setConfirmPwdDialog(false)}
        onConfirm={confirmPasswordUpdate}
        title="Confirm Password Change"
        description="Update your student portal password? In this prototype, changes are simulated in session state."
        confirmLabel="Update Password"
      />
    </div>
  );
}
