import {
  Bell,
  Camera,
  Check,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Settings,
} from 'lucide-react';
import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import type { AdminProfile, MessConfiguration } from '../../types';
import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { InputField } from '../../components/ui/FormField';
import { ConfirmDialog } from '../../components/ui/Modal';

interface AdminSettingsPageProps {
  admin: AdminProfile;
  messConfig: MessConfiguration;
  onUpdateAdminProfile: (updated: Partial<AdminProfile>) => void;
  onUpdateMessConfig: (updated: MessConfiguration) => void;
  onPasswordUpdated: () => void;
  onRequestLogout: () => void;
}

export function AdminSettingsPage({
  admin,
  messConfig,
  onUpdateAdminProfile,
  onUpdateMessConfig,
  onPasswordUpdated,
  onRequestLogout,
}: AdminSettingsPageProps) {
  // Admin profile state
  const [name, setName] = useState(admin.name);
  const [email, setEmail] = useState(admin.email);
  const [phone, setPhone] = useState(admin.phone);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(admin.avatarUrl);
  const [profileErrors, setProfileErrors] = useState<Record<string, string>>(
    {}
  );

  // Mess settings state
  const [monthlyFee, setMonthlyFee] = useState(String(messConfig.monthlyFee));
  const [breakfastTiming, setBreakfastTiming] = useState(
    messConfig.breakfastTiming
  );
  const [lunchTiming, setLunchTiming] = useState(messConfig.lunchTiming);
  const [dinnerTiming, setDinnerTiming] = useState(messConfig.dinnerTiming);
  const [messError, setMessError] = useState('');

  // Password state
  const [curPwd, setCurPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [pwdErrors, setPwdErrors] = useState<Record<string, string>>({});
  const [confirmPwdOpen, setConfirmPwdOpen] = useState(false);

  // Admin notification toggles
  const [adminAlerts, setAdminAlerts] = useState({
    newApplications: true,
    complaints: true,
    dailySummary: false,
  });

  const handlePhotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setAvatarUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = 'Admin name is required.';
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = 'Valid email is required.';
    }
    if (phone.replace(/\D/g, '').length < 10) {
      errs.phone = 'Valid 10-digit phone number is required.';
    }
    setProfileErrors(errs);
    if (Object.keys(errs).length === 0) {
      onUpdateAdminProfile({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        avatarUrl,
      });
    }
  };

  const handleSaveMessConfig = (e: FormEvent) => {
    e.preventDefault();
    const fee = Number(monthlyFee);
    if (!fee || fee <= 0) {
      setMessError('Fixed monthly fee must be greater than 0.');
      return;
    }
    setMessError('');
    onUpdateMessConfig({
      ...messConfig,
      monthlyFee: fee,
      breakfastTiming: breakfastTiming.trim(),
      lunchTiming: lunchTiming.trim(),
      dinnerTiming: dinnerTiming.trim(),
    });
  };

  const handlePasswordSubmit = (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!curPwd) errs.curPwd = 'Current password is required.';
    if (newPwd.length < 8) errs.newPwd = 'Minimum 8 characters required.';
    if (confirmPwd !== newPwd) errs.confirmPwd = 'Passwords do not match.';
    setPwdErrors(errs);
    if (Object.keys(errs).length === 0) setConfirmPwdOpen(true);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-[#202923]">Admin Settings</h2>
        <p className="mt-1 text-sm text-[#6B756E]">
          Manage administrator profile, Majestic Mess configuration, and security.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Admin Profile + Mess Configuration */}
        <div className="lg:col-span-6 space-y-6">
          <Card padding="md">
            <h3 className="text-base font-semibold text-[#202923] pb-3 border-b border-[#E8EBE5]">
              Admin Profile
            </h3>

            <form onSubmit={handleSaveProfile} noValidate className="mt-4 space-y-4">
              <div className="flex items-center gap-4">
                <Avatar name={name || admin.name} src={avatarUrl} size="lg" />
                <div>
                  <label className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#D4E0CD] bg-[#EEF3EB] px-3 text-xs font-semibold text-[#173F35] hover:bg-[#E1EADA] cursor-pointer">
                    <Camera size={14} aria-hidden="true" />
                    <span>Upload Photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoChange}
                      className="sr-only"
                    />
                  </label>
                  <p className="mt-1 text-xs text-[#6B756E]">{admin.roleTitle}</p>
                </div>
              </div>

              <InputField
                id="adm-name"
                label="Administrator Name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                error={profileErrors.name}
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <InputField
                  id="adm-email"
                  label="Admin Email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  error={profileErrors.email}
                />
                <InputField
                  id="adm-phone"
                  label="Contact Phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  error={profileErrors.phone}
                />
              </div>

              <Button type="submit" variant="primary" leftIcon={<Check size={15} />}>
                Save Admin Profile
              </Button>
            </form>
          </Card>

          <Card padding="md">
            <div className="flex items-center gap-2 pb-3 border-b border-[#E8EBE5]">
              <Settings size={17} className="text-[#173F35]" aria-hidden="true" />
              <h3 className="text-base font-semibold text-[#202923]">
                Mess Configuration
              </h3>
            </div>

            <form onSubmit={handleSaveMessConfig} noValidate className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <InputField
                  id="cfg-mess-name"
                  label="Mess Name"
                  value={messConfig.messName}
                  disabled
                  className="bg-[#FAFBF7] text-[#5E6761]"
                />
                <InputField
                  id="cfg-fee"
                  label="Fixed Monthly Fee (₹)"
                  type="number"
                  required
                  value={monthlyFee}
                  onChange={(e) => setMonthlyFee(e.target.value)}
                  error={messError}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <InputField
                  id="cfg-b-time"
                  label="Breakfast Timing"
                  value={breakfastTiming}
                  onChange={(e) => setBreakfastTiming(e.target.value)}
                />
                <InputField
                  id="cfg-l-time"
                  label="Lunch Timing"
                  value={lunchTiming}
                  onChange={(e) => setLunchTiming(e.target.value)}
                />
                <InputField
                  id="cfg-d-time"
                  label="Dinner Timing"
                  value={dinnerTiming}
                  onChange={(e) => setDinnerTiming(e.target.value)}
                />
              </div>

              <Button type="submit" variant="secondary">
                Save Mess Configuration
              </Button>
            </form>
          </Card>
        </div>

        {/* Right: Change Password, Notifications, Logout */}
        <div className="lg:col-span-6 space-y-6">
          <Card padding="md">
            <div className="flex items-center gap-2 pb-3 border-b border-[#E8EBE5]">
              <Lock size={17} className="text-[#173F35]" aria-hidden="true" />
              <h3 className="text-base font-semibold text-[#202923]">
                Change Password
              </h3>
            </div>

            <form onSubmit={handlePasswordSubmit} noValidate className="mt-4 space-y-4">
              <InputField
                id="adm-cur-pwd"
                label="Current Password"
                type="password"
                required
                value={curPwd}
                onChange={(e) => setCurPwd(e.target.value)}
                error={pwdErrors.curPwd}
              />
              <InputField
                id="adm-new-pwd"
                label="New Password"
                type={showNewPwd ? 'text' : 'password'}
                required
                value={newPwd}
                onChange={(e) => setNewPwd(e.target.value)}
                error={pwdErrors.newPwd}
                rightAdornment={
                  <button
                    type="button"
                    onClick={() => setShowNewPwd((v) => !v)}
                    aria-label={showNewPwd ? 'Hide password' : 'Show password'}
                    className="rounded-lg p-1.5 text-[#6B756E] hover:bg-[#F2F4EF] cursor-pointer"
                  >
                    {showNewPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                }
              />
              <InputField
                id="adm-confirm-pwd"
                label="Confirm New Password"
                type={showNewPwd ? 'text' : 'password'}
                required
                value={confirmPwd}
                onChange={(e) => setConfirmPwd(e.target.value)}
                error={pwdErrors.confirmPwd}
              />
              <Button type="submit" variant="primary" fullWidth>
                Update Admin Password
              </Button>
            </form>
          </Card>

          <Card padding="md">
            <div className="flex items-center gap-2 pb-3 border-b border-[#E8EBE5]">
              <Bell size={17} className="text-[#173F35]" aria-hidden="true" />
              <h3 className="text-base font-semibold text-[#202923]">
                Admin Notification Preferences
              </h3>
            </div>

            <div className="mt-2 divide-y divide-[#E8EBE5]">
              {(
                [
                  [
                    'newApplications',
                    'New Student Registrations',
                    'Show badge alerts for pending student applications.',
                  ],
                  [
                    'complaints',
                    'Student Complaints & Feedback',
                    'Alert when new feedback tickets arrive.',
                  ],
                  [
                    'dailySummary',
                    'End-of-Day Attendance Summary',
                    'Display evening summary digest on dashboard.',
                  ],
                ] as const
              ).map(([key, label, desc]) => {
                const enabled = adminAlerts[key];
                return (
                  <div
                    key={key}
                    className="flex items-center justify-between gap-4 py-3"
                  >
                    <div>
                      <p className="text-sm font-medium text-[#202923]">{label}</p>
                      <p className="text-xs text-[#6B756E]">{desc}</p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      aria-label={label}
                      onClick={() =>
                        setAdminAlerts((prev) => ({
                          ...prev,
                          [key]: !prev[key],
                        }))
                      }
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
                  Admin Session
                </h3>
                <p className="text-xs text-[#6B756E]">
                  Sign out and return to the login portal.
                </p>
              </div>
              <Button
                variant="danger"
                leftIcon={<LogOut size={16} />}
                onClick={onRequestLogout}
                className="w-full sm:w-auto"
              >
                Log Out
              </Button>
            </div>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={confirmPwdOpen}
        onClose={() => setConfirmPwdOpen(false)}
        onConfirm={() => {
          setCurPwd('');
          setNewPwd('');
          setConfirmPwd('');
          onPasswordUpdated();
        }}
        title="Update Administrator Password?"
        description="Simulate updating the administrator password for this frontend prototype session?"
        confirmLabel="Update Password"
      />
    </div>
  );
}
