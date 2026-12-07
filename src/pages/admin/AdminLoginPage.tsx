import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  QrCode,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { Button } from '../../components/ui/Button';
import { InputField } from '../../components/ui/FormField';
import { StatusBadge } from '../../components/ui/StatusBadge';

interface AdminLoginPageProps {
  onAdminLoginSuccess: () => void;
  onSwitchToStudentLogin: () => void;
}

export function AdminLoginPage({
  onAdminLoginSuccess,
  onSwitchToStudentLogin,
}: AdminLoginPageProps) {
  const [email, setEmail] = useState('admin@majesticmess.edu');
  const [password, setPassword] = useState('AdminMess@2026');
  const [showPwd, setShowPwd] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  const [forgotMode, setForgotMode] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('admin@majesticmess.edu');
  const [forgotError, setForgotError] = useState('');
  const [forgotSent, setForgotSent] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const nextErrors: { email?: string; password?: string } = {};
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Please enter a valid administrator email address.';
    }
    if (!password || password.length < 6) {
      nextErrors.password = 'Please enter your administrator password (minimum 6 characters).';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length === 0) {
      onAdminLoginSuccess();
    }
  };

  const handleForgotSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!forgotEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(forgotEmail.trim())) {
      setForgotError('Enter a valid administrator email address.');
      return;
    }
    setForgotError('');
    setForgotSent(true);
  };

  return (
    <div className="min-h-screen bg-[#F7F7F2] lg:grid lg:grid-cols-12">
      {/* Desktop Forest-Green Admin Editorial Panel */}
      <aside className="hidden lg:flex lg:col-span-5 flex-col justify-between bg-[#12352D] p-10 xl:p-12 text-white">
        <div>
          <div className="flex items-center gap-3">
            <BrandLogo size="lg" inverted />
            <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white ring-1 ring-white/20">
              Admin Portal
            </span>
          </div>

          <div className="mt-12 max-w-md">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-[#D5E1CD] ring-1 ring-white/15">
              <ShieldCheck size={13} aria-hidden="true" />
              Hostel Mess Operations Console
            </span>
            <h1 className="mt-5 font-display text-3xl xl:text-4xl font-bold leading-tight text-white">
              Manage student approvals, QR attendance, menus, and mess accounts cleanly.
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-[#C9D6C3]">
              Built specifically for hostel mess administrators managing 100–300 resident students across daily meals, monthly fees, and pause/resume workflows.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 max-w-md">
          <div className="rounded-2xl bg-white/8 p-4 ring-1 ring-white/12">
            <QrCode size={18} className="text-[#A8B9A0]" aria-hidden="true" />
            <p className="mt-2.5 text-sm font-semibold text-white">QR Check-Ins</p>
            <p className="mt-1 text-xs text-[#C9D6C3]">
              Breakfast, lunch & dinner scan verification.
            </p>
          </div>
          <div className="rounded-2xl bg-white/8 p-4 ring-1 ring-white/12">
            <Users size={18} className="text-[#A8B9A0]" aria-hidden="true" />
            <p className="mt-2.5 text-sm font-semibold text-white">Student Control</p>
            <p className="mt-1 text-xs text-[#C9D6C3]">
              Approve applications, manage pauses &amp; offline fee entries.
            </p>
          </div>
        </div>
      </aside>

      {/* Main Login Column */}
      <main className="flex min-h-screen flex-col justify-between px-4 py-6 sm:px-8 lg:col-span-7 lg:justify-center lg:px-12 xl:px-20">
        {/* Mobile Header */}
        <div className="lg:hidden flex items-center justify-between mb-6">
          <BrandLogo />
          <StatusBadge variant="forest">Admin Portal</StatusBadge>
        </div>

        <div className="mx-auto w-full max-w-md">
          <div className="rounded-2xl border border-[#E8EBE5] bg-white p-6 sm:p-8 shadow-[0_2px_10px_rgba(23,63,53,0.04)]">
            {!forgotMode ? (
              <>
                <div className="mb-6">
                  <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#DCE5D8] bg-[#EEF3EB] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#173F35]">
                    <ShieldCheck size={12} aria-hidden="true" />
                    Admin Portal
                  </div>
                  <h2 className="text-2xl font-bold text-[#202923]">
                    Administrator Sign In
                  </h2>
                  <p className="mt-1.5 text-sm text-[#6B756E]">
                    Sign in with authorized mess management credentials to open the operations dashboard.
                  </p>
                </div>

                <form onSubmit={handleSubmit} noValidate className="space-y-4">
                  <InputField
                    id="admin-login-email"
                    label="Admin Email"
                    type="email"
                    required
                    placeholder="admin@majesticmess.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    error={errors.email}
                    leftIcon={<Mail size={16} />}
                  />

                  <InputField
                    id="admin-login-password"
                    label="Password"
                    type={showPwd ? 'text' : 'password'}
                    required
                    placeholder="Enter admin password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    error={errors.password}
                    leftIcon={<Lock size={16} />}
                    rightAdornment={
                      <button
                        type="button"
                        onClick={() => setShowPwd((v) => !v)}
                        aria-label={showPwd ? 'Hide password' : 'Show password'}
                        className="rounded-lg p-1.5 text-[#6B756E] hover:bg-[#F2F4EF] hover:text-[#202923] cursor-pointer"
                      >
                        {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    }
                  />

                  <div className="flex items-center justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setForgotSent(false);
                        setForgotMode(true);
                      }}
                      className="text-xs font-semibold text-[#173F35] hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>

                  <Button type="submit" variant="primary" size="lg" fullWidth>
                    Log in to Admin Portal
                  </Button>
                </form>

                <div className="mt-5 rounded-xl border border-[#E8EBE5] bg-[#FAFBF7] p-3.5 text-xs text-[#5E6761]">
                  <p className="font-semibold text-[#202923]">Demo Admin Account</p>
                  <p className="mt-0.5">
                    Pre-filled with sample admin credentials (<span className="font-medium text-[#173F35]">admin@majesticmess.edu</span>) for frontend prototype access.
                  </p>
                </div>
              </>
            ) : (
              <div>
                <button
                  type="button"
                  onClick={() => setForgotMode(false)}
                  className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#5E6761] hover:text-[#173F35] cursor-pointer"
                >
                  <ArrowLeft size={14} aria-hidden="true" />
                  <span>Back to Admin Login</span>
                </button>

                {!forgotSent ? (
                  <>
                    <h2 className="text-2xl font-bold text-[#202923]">
                      Admin Password Reset
                    </h2>
                    <p className="mt-1.5 text-sm text-[#6B756E]">
                      Enter your administrator email to preview the reset confirmation state.
                    </p>
                    <form onSubmit={handleForgotSubmit} noValidate className="mt-5 space-y-4">
                      <InputField
                        id="admin-forgot-email"
                        label="Administrator Email"
                        type="email"
                        required
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        error={forgotError}
                        leftIcon={<Mail size={16} />}
                      />
                      <Button type="submit" variant="primary" size="lg" fullWidth>
                        Request Reset Link
                      </Button>
                    </form>
                  </>
                ) : (
                  <div className="text-center py-2">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAF5EE] text-[#1D6B44] border border-[#C6E3D0]">
                      <CheckCircle2 size={24} aria-hidden="true" />
                    </div>
                    <h2 className="mt-4 text-xl font-bold text-[#202923]">
                      Reset Request Confirmed
                    </h2>
                    <p className="mt-2 text-sm text-[#5E6761]">
                      Simulated confirmation for{' '}
                      <span className="font-semibold text-[#202923]">{forgotEmail}</span>. No email was sent in prototype mode.
                    </p>
                    <Button
                      variant="primary"
                      fullWidth
                      className="mt-5"
                      onClick={() => setForgotMode(false)}
                    >
                      Return to Admin Login
                    </Button>
                  </div>
                )}
              </div>
            )}

            <div className="mt-6 border-t border-[#E8EBE5] pt-4 text-center">
              <button
                type="button"
                onClick={onSwitchToStudentLogin}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5E6761] hover:text-[#173F35] cursor-pointer"
              >
                <ArrowLeft size={13} aria-hidden="true" />
                <span>Switch to Student Portal Login</span>
              </button>
            </div>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-[#777F79]">
          Majestic Mess · Admin Portal Prototype (Role-Separated Demo)
        </p>
      </main>
    </div>
  );
}
