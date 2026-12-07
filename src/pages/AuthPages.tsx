import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
  User,
  Utensils,
} from 'lucide-react';
import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import type { AuthScreen, MealPreference, StudentProfile } from '../types';
import { Avatar } from '../components/ui/Avatar';
import { BrandLogo } from '../components/ui/BrandLogo';
import { Button } from '../components/ui/Button';
import { InputField, SelectField } from '../components/ui/FormField';
import { StatusBadge } from '../components/ui/StatusBadge';

interface AuthPagesProps {
  screen: AuthScreen;
  onNavigate: (screen: AuthScreen) => void;
  onLoginSuccess: (customStudent?: Partial<StudentProfile>) => void;
  onLoginWithEmail?: (email: string) => void;
  pendingStudent: Partial<StudentProfile> | null;
  onSubmitRegistration: (student: Partial<StudentProfile>) => void;
  onOpenAdminLogin?: () => void;
}

export function AuthPages({
  screen,
  onNavigate,
  onLoginSuccess,
  onLoginWithEmail,
  pendingStudent,
  onSubmitRegistration,
  onOpenAdminLogin,
}: AuthPagesProps) {
  // Login state
  const [loginEmail, setLoginEmail] = useState('alex.johnson@hostel.edu');
  const [loginPassword, setLoginPassword] = useState('HostelPass@2026');
  const [showLoginPwd, setShowLoginPwd] = useState(false);
  const [loginErrors, setLoginErrors] = useState<{ email?: string; password?: string }>({});

  // Registration state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regHostel, setRegHostel] = useState('');
  const [regRoom, setRegRoom] = useState('');
  const [regCourse, setRegCourse] = useState('');
  const [regPref, setRegPref] = useState<MealPreference>('Vegetarian');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPwd, setShowRegPwd] = useState(false);
  const [showRegConfirmPwd, setShowRegConfirmPwd] = useState(false);
  const [regAvatar, setRegAvatar] = useState<string | null>(null);
  const [regErrors, setRegErrors] = useState<Record<string, string>>({});

  // Forgot password state
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [forgotSubmitted, setForgotSubmitted] = useState(false);

  const handleLoginSubmit = (e: FormEvent) => {
    e.preventDefault();
    const errors: { email?: string; password?: string } = {};
    if (!loginEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(loginEmail.trim())) {
      errors.email = 'Please enter a valid student email address.';
    }
    if (!loginPassword || loginPassword.length < 6) {
      errors.password = 'Please enter your password (minimum 6 characters).';
    }
    setLoginErrors(errors);
    if (Object.keys(errors).length === 0) {
      if (onLoginWithEmail) {
        onLoginWithEmail(loginEmail.trim());
      } else {
        onLoginSuccess();
      }
    }
  };

  const handlePhotoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setRegErrors((prev) => ({
        ...prev,
        photo: 'Please choose an image file (JPG, PNG, or WebP).',
      }));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRegAvatar(reader.result);
        setRegErrors((prev) => {
          const next = { ...prev };
          delete next.photo;
          return next;
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRegisterSubmit = (e: FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};

    if (!regName.trim() || regName.trim().length < 2) {
      errors.name = 'Full name is required.';
    }
    if (!regEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail.trim())) {
      errors.email = 'Enter a valid email address.';
    }
    const digits = regPhone.replace(/\D/g, '');
    if (digits.length < 10) {
      errors.phone = 'Enter a valid 10-digit phone number.';
    }
    if (!regHostel.trim()) {
      errors.hostel = 'Hostel name is required.';
    }
    if (!regRoom.trim()) {
      errors.room = 'Room number is required.';
    }
    if (!regCourse.trim()) {
      errors.course = 'Course / Year is required.';
    }
    if (regPassword.length < 8) {
      errors.password = 'Password must be at least 8 characters.';
    }
    if (regConfirmPassword !== regPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }
    if (!regAvatar) {
      errors.photo = 'Please upload a student profile photo (or use the demo photo option below).';
    }

    setRegErrors(errors);
    if (Object.keys(errors).length === 0) {
      onSubmitRegistration({
        name: regName.trim(),
        email: regEmail.trim(),
        phone: regPhone.trim(),
        hostel: regHostel.trim(),
        roomNumber: regRoom.trim().startsWith('Room') ? regRoom.trim() : `Room ${regRoom.trim()}`,
        courseYear: regCourse.trim(),
        mealPreference: regPref,
        avatarUrl: regAvatar,
        approvalState: 'Pending Approval',
        profileLocked: true,
        editRequestStatus: 'None',
        editPermissionGrantedAt: null,
        editPermissionExpiresAt: null,
        lastProfileUpdatedAt: null,
      });
      onNavigate('pending');
    }
  };

  const handleUseDemoPhoto = () => {
    // Generate a clean SVG data URL avatar for effortless mobile/desktop testing
    const svg = encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160"><rect width="160" height="160" fill="#E5EFEA"/><circle cx="80" cy="60" r="28" fill="#173F35" opacity="0.88"/><path d="M32 142c6-26 24-40 48-40s42 14 48 40" fill="#173F35" opacity="0.88"/></svg>`
    );
    setRegAvatar(`data:image/svg+xml;utf8,${svg}`);
    setRegErrors((prev) => {
      const next = { ...prev };
      delete next.photo;
      return next;
    });
  };

  const handleForgotSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!forgotEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(forgotEmail.trim())) {
      setForgotError('Please enter your registered student email address.');
      return;
    }
    setForgotError('');
    setForgotSubmitted(true);
  };

  const displayName = pendingStudent?.name || 'Alex Johnson';
  const displayEmail = pendingStudent?.email || 'alex.johnson@hostel.edu';
  const displayHostel = pendingStudent?.hostel || 'Block B';
  const displayRoom = pendingStudent?.roomNumber || 'Room 214';

  return (
    <div className="min-h-screen bg-[#F7F7F2] lg:grid lg:grid-cols-12">
      {/* Desktop Left Forest-Green Editorial Panel */}
      <aside className="hidden lg:flex lg:col-span-5 xl:col-span-5 flex-col justify-between bg-[#173F35] p-10 xl:p-12 text-white relative overflow-hidden">
        <div className="relative z-10">
          <BrandLogo size="lg" inverted showSubtitle />
          <div className="mt-12 max-w-md">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-[#D5E1CD] ring-1 ring-white/15">
              <Sparkles size={13} aria-hidden="true" />
              Hostel Dining Made Effortless
            </span>
            <h1 className="mt-5 font-display text-3xl xl:text-4xl font-bold leading-tight text-white">
              Your daily mess pass, menus, and attendance in one calm place.
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-[#C9D6C3]">
              Built for hostel students to check daily meals, show their QR meal pass at dining counters, track attendance transparently, and manage mess requests cleanly.
            </p>
          </div>
        </div>

        <div className="relative z-10 space-y-4">
          <div className="grid grid-cols-2 gap-3 max-w-md">
            <div className="rounded-2xl bg-white/8 p-4 ring-1 ring-white/12">
              <Utensils size={18} className="text-[#A8B9A0]" aria-hidden="true" />
              <p className="mt-2.5 text-sm font-semibold text-white">Daily Menus</p>
              <p className="mt-1 text-xs text-[#C9D6C3]">
                Breakfast, lunch & dinner timings clearly laid out.
              </p>
            </div>
            <div className="rounded-2xl bg-white/8 p-4 ring-1 ring-white/12">
              <ShieldCheck size={18} className="text-[#A8B9A0]" aria-hidden="true" />
              <p className="mt-2.5 text-sm font-semibold text-white">Instant QR Pass</p>
              <p className="mt-1 text-xs text-[#C9D6C3]">
                Large scannable student pass ready at every meal.
              </p>
            </div>
          </div>

          <div className="border-t border-white/15 pt-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A8B9A0] mb-2">
              Prototype Auth State Switcher
            </p>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['login', 'Login'],
                  ['register', 'Register'],
                  ['pending', 'Pending'],
                  ['approved', 'Approved'],
                  ['forgot-password', 'Forgot Password'],
                ] as Array<[AuthScreen, string]>
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    if (key === 'forgot-password') setForgotSubmitted(false);
                    onNavigate(key);
                  }}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    screen === key
                      ? 'bg-white text-[#173F35]'
                      : 'bg-white/10 text-[#E5EFEA] hover:bg-white/20'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </aside>

      {/* Right / Mobile Main Auth Column */}
      <main className="flex min-h-screen flex-col justify-between px-4 py-6 sm:px-8 lg:col-span-7 lg:justify-center lg:px-12 xl:px-20">
        {/* Mobile Brand Header */}
        <div className="lg:hidden flex items-center justify-between mb-6">
          <BrandLogo showSubtitle />
          <span className="rounded-full border border-[#DCE5D8] bg-[#EEF3EB] px-2.5 py-1 text-[11px] font-medium text-[#173F35]">
            Demo Prototype
          </span>
        </div>

        <div className="mx-auto w-full max-w-md">
          {/* Mobile Prototype Auth Switcher for quick journey testing */}
          <div className="lg:hidden mb-4 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {(
              [
                ['login', 'Login'],
                ['register', 'Register'],
                ['pending', 'Pending'],
                ['approved', 'Approved'],
                ['forgot-password', 'Reset'],
              ] as Array<[AuthScreen, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  if (key === 'forgot-password') setForgotSubmitted(false);
                  onNavigate(key);
                }}
                className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  screen === key
                    ? 'border-[#173F35] bg-[#173F35] text-white'
                    : 'border-[#E8EBE5] bg-white text-[#5E6761]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="rounded-2xl border border-[#E8EBE5] bg-white p-6 sm:p-8 shadow-[0_2px_10px_rgba(23,63,53,0.04)]">
            {/* A1. LOGIN */}
            {screen === 'login' && (
              <div>
                <div className="mb-6">
                  <h2 className="text-2xl font-bold text-[#202923]">Welcome back</h2>
                  <p className="mt-1.5 text-sm text-[#6B756E]">
                    Sign in to access your Majestic Mess meal QR pass, daily menu, and attendance.
                  </p>
                </div>

                <form onSubmit={handleLoginSubmit} noValidate className="space-y-4">
                  <InputField
                    id="login-email"
                    label="Student Email"
                    type="email"
                    required
                    placeholder="alex.johnson@hostel.edu"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    error={loginErrors.email}
                    leftIcon={<Mail size={16} />}
                  />

                  <InputField
                    id="login-password"
                    label="Password"
                    type={showLoginPwd ? 'text' : 'password'}
                    required
                    placeholder="Enter your password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    error={loginErrors.password}
                    leftIcon={<Lock size={16} />}
                    rightAdornment={
                      <button
                        type="button"
                        onClick={() => setShowLoginPwd((v) => !v)}
                        aria-label={showLoginPwd ? 'Hide password' : 'Show password'}
                        className="rounded-lg p-1.5 text-[#6B756E] hover:bg-[#F2F4EF] hover:text-[#202923] cursor-pointer"
                      >
                        {showLoginPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    }
                  />

                  <div className="flex items-center justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setForgotSubmitted(false);
                        onNavigate('forgot-password');
                      }}
                      className="text-xs font-semibold text-[#173F35] hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>

                  <Button type="submit" variant="primary" size="lg" fullWidth>
                    Log in to Student Portal
                  </Button>
                </form>

                <div className="mt-5 rounded-xl border border-[#E8EBE5] bg-[#FAFBF7] p-3.5 text-xs text-[#5E6761] space-y-2">
                  <div>
                    <p className="font-semibold text-[#202923]">Prototype Demo Account</p>
                    <p className="mt-0.5">
                      Pre-filled with sample student <span className="font-medium text-[#173F35]">Alex Johnson (MM2026001)</span>. Tap log in to explore.
                    </p>
                  </div>
                  {pendingStudent?.email && (
                    <button
                      type="button"
                      onClick={() => setLoginEmail(pendingStudent.email ?? '')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4E0CD] bg-[#EEF3EB] px-2.5 py-1 text-[11px] font-semibold text-[#173F35] hover:bg-[#E1EADA] cursor-pointer"
                    >
                      Use registered student ({pendingStudent.email})
                    </button>
                  )}
                </div>

                <p className="mt-6 text-center text-sm text-[#5E6761]">
                  New to the hostel mess?{' '}
                  <button
                    type="button"
                    onClick={() => onNavigate('register')}
                    className="font-semibold text-[#173F35] hover:underline cursor-pointer"
                  >
                    Create a student account
                  </button>
                </p>

                {onOpenAdminLogin && (
                  <div className="mt-5 border-t border-[#E8EBE5] pt-4 text-center">
                    <button
                      type="button"
                      onClick={onOpenAdminLogin}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5E6761] hover:text-[#173F35] cursor-pointer"
                    >
                      <ShieldCheck size={14} aria-hidden="true" />
                      <span>Mess Administrator? Open Admin Login</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* A2. STUDENT REGISTRATION */}
            {screen === 'register' && (
              <div>
                <div className="mb-5">
                  <h2 className="text-2xl font-bold text-[#202923]">Student Registration</h2>
                  <p className="mt-1 text-sm text-[#6B756E]">
                    Submit your hostel details for mess admin verification.
                  </p>
                </div>

                <form onSubmit={handleRegisterSubmit} noValidate className="space-y-4">
                  {/* Profile Photo Upload + Preview */}
                  <div className="rounded-xl border border-[#E8EBE5] bg-[#FAFBF7] p-3.5">
                    <div className="flex items-center gap-4">
                      <Avatar
                        name={regName || 'Student'}
                        src={regAvatar}
                        size="lg"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-[#202923]">
                          Student Profile Photo <span className="text-[#A63A3A]">*</span>
                        </p>
                        <p className="text-xs text-[#6B756E] mt-0.5">
                          Used on your meal QR pass for counter verification.
                        </p>
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          <label className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#D4E0CD] bg-white px-3 text-xs font-semibold text-[#173F35] hover:bg-[#EEF3EB] cursor-pointer">
                            <Camera size={14} aria-hidden="true" />
                            <span>{regAvatar ? 'Change Photo' : 'Upload Photo'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handlePhotoUpload}
                              className="sr-only"
                            />
                          </label>
                          {!regAvatar && (
                            <button
                              type="button"
                              onClick={handleUseDemoPhoto}
                              className="inline-flex h-8 items-center rounded-lg border border-[#E8EBE5] bg-white px-2.5 text-xs font-medium text-[#5E6761] hover:text-[#173F35] cursor-pointer"
                            >
                              Use Sample Photo
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                    {regErrors.photo && (
                      <p role="alert" className="mt-2 text-xs font-medium text-[#A63A3A]">
                        {regErrors.photo}
                      </p>
                    )}
                  </div>

                  <InputField
                    id="reg-name"
                    label="Full Name"
                    required
                    placeholder="e.g., Alex Johnson"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    error={regErrors.name}
                    leftIcon={<User size={16} />}
                  />

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <InputField
                      id="reg-email"
                      label="Email Address"
                      type="email"
                      required
                      placeholder="student@hostel.edu"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      error={regErrors.email}
                      leftIcon={<Mail size={16} />}
                    />
                    <InputField
                      id="reg-phone"
                      label="Phone Number"
                      type="tel"
                      required
                      placeholder="+91 98765 43210"
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      error={regErrors.phone}
                      leftIcon={<Phone size={16} />}
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <InputField
                      id="reg-hostel"
                      label="Hostel"
                      type="text"
                      required
                      placeholder="Enter your hostel name"
                      value={regHostel}
                      onChange={(e) => setRegHostel(e.target.value)}
                      error={regErrors.hostel}
                    />
                    <InputField
                      id="reg-room"
                      label="Room Number"
                      required
                      placeholder="e.g., 214"
                      value={regRoom}
                      onChange={(e) => setRegRoom(e.target.value)}
                      error={regErrors.room}
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <InputField
                      id="reg-course"
                      label="Course & Year"
                      required
                      placeholder="e.g., B.Tech CSE · 3rd Yr"
                      value={regCourse}
                      onChange={(e) => setRegCourse(e.target.value)}
                      error={regErrors.course}
                    />
                    <SelectField
                      id="reg-pref"
                      label="Meal Preference"
                      required
                      value={regPref}
                      onChange={(e) => setRegPref(e.target.value as MealPreference)}
                    >
                      <option value="Vegetarian">Vegetarian</option>
                      <option value="Non-Vegetarian">Non-Vegetarian</option>
                      <option value="Jain">Jain</option>
                    </SelectField>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <InputField
                      id="reg-password"
                      label="Password"
                      type={showRegPwd ? 'text' : 'password'}
                      required
                      placeholder="Min 8 characters"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      error={regErrors.password}
                      rightAdornment={
                        <button
                          type="button"
                          onClick={() => setShowRegPwd((v) => !v)}
                          aria-label={showRegPwd ? 'Hide password' : 'Show password'}
                          className="rounded-lg p-1.5 text-[#6B756E] hover:bg-[#F2F4EF] cursor-pointer"
                        >
                          {showRegPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      }
                    />
                    <InputField
                      id="reg-confirm"
                      label="Confirm Password"
                      type={showRegConfirmPwd ? 'text' : 'password'}
                      required
                      placeholder="Re-enter password"
                      value={regConfirmPassword}
                      onChange={(e) => setRegConfirmPassword(e.target.value)}
                      error={regErrors.confirmPassword}
                      rightAdornment={
                        <button
                          type="button"
                          onClick={() => setShowRegConfirmPwd((v) => !v)}
                          aria-label={showRegConfirmPwd ? 'Hide confirm password' : 'Show confirm password'}
                          className="rounded-lg p-1.5 text-[#6B756E] hover:bg-[#F2F4EF] cursor-pointer"
                        >
                          {showRegConfirmPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      }
                    />
                  </div>

                  <Button type="submit" variant="primary" size="lg" fullWidth>
                    Submit Registration
                  </Button>
                </form>

                <p className="mt-5 text-center text-sm text-[#5E6761]">
                  Already registered?{' '}
                  <button
                    type="button"
                    onClick={() => onNavigate('login')}
                    className="font-semibold text-[#173F35] hover:underline cursor-pointer"
                  >
                    Log in here
                  </button>
                </p>
              </div>
            )}

            {/* A3. REGISTRATION PENDING APPROVAL */}
            {screen === 'pending' && (
              <div className="text-center py-2">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FDF4E3] text-[#9A5B13] border border-[#F0D7A7]">
                  <Clock size={28} aria-hidden="true" />
                </div>

                <div className="mt-4">
                  <StatusBadge variant="warning" dot>
                    Pending Admin Approval
                  </StatusBadge>
                </div>

                <h2 className="mt-4 text-2xl font-bold text-[#202923]">
                  Registration Submitted
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#5E6761]">
                  Thank you for registering with <span className="font-semibold text-[#202923]">Majestic Mess</span>. Your student account is currently awaiting review and approval by the Hostel Mess Administrator.
                </p>

                <div className="mt-5 rounded-2xl border border-[#E8EBE5] bg-[#FAFBF7] p-4 text-left flex items-center gap-3.5">
                  <Avatar
                    name={displayName}
                    src={pendingStudent?.avatarUrl}
                    size="md"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[#202923]">
                      {displayName}
                    </p>
                    <p className="truncate text-xs text-[#6B756E]">{displayEmail}</p>
                    <p className="mt-0.5 text-xs font-medium text-[#173F35]">
                      {displayHostel} · {displayRoom}
                    </p>
                  </div>
                </div>

                <div className="mt-5 rounded-xl border border-[#DCE5D8] bg-[#EEF3EB]/60 p-3.5 text-left text-xs leading-relaxed text-[#414B44]">
                  <p className="font-semibold text-[#173F35]">What happens next?</p>
                  <p className="mt-1">
                    Your submitted profile details and photo are locked for security while the mess office verifies your hostel room and assigns your monthly mess plan.
                  </p>
                </div>

                <div className="mt-6 space-y-2.5">
                  {pendingStudent && (
                    <Button
                      variant="primary"
                      fullWidth
                      onClick={() =>
                        onLoginSuccess({
                          ...pendingStudent,
                          approvalState: 'Pending Approval',
                          profileLocked: true,
                        })
                      }
                    >
                      Open Portal (Pending Approval View)
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    fullWidth
                    onClick={() => onNavigate('login')}
                  >
                    Return to Login
                  </Button>
                  <Button
                    variant="secondary"
                    fullWidth
                    onClick={() => onNavigate('approved')}
                  >
                    Preview Approved State (Prototype)
                  </Button>
                </div>
              </div>
            )}

            {/* A4. REGISTRATION APPROVED */}
            {screen === 'approved' && (
              <div className="text-center py-2">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EAF5EE] text-[#1D6B44] border border-[#C6E3D0]">
                  <CheckCircle2 size={28} aria-hidden="true" />
                </div>

                <div className="mt-4">
                  <StatusBadge variant="success" dot>
                    Account Approved
                  </StatusBadge>
                </div>

                <h2 className="mt-4 text-2xl font-bold text-[#202923]">
                  You’re Ready for Majestic Mess
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#5E6761]">
                  Great news, <span className="font-semibold text-[#202923]">{displayName}</span>! Your student registration has been approved and your meal QR pass is now active.
                </p>

                <div className="mt-5 rounded-2xl border border-[#C5DDD1] bg-[#F2F7F4] p-4 text-left space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#5E6761]">Assigned Student ID</span>
                    <span className="font-semibold text-[#173F35]">MM2026001</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#5E6761]">Assigned Mess Plan</span>
                    <span className="font-semibold text-[#202923]">
                      {pendingStudent?.planName || 'Assigned upon admin approval'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#5E6761]">Hostel Allocation</span>
                    <span className="font-medium text-[#202923]">
                      {displayHostel} · {displayRoom}
                    </span>
                  </div>
                </div>

                <div className="mt-6 space-y-2.5">
                  <Button
                    variant="primary"
                    size="lg"
                    fullWidth
                    onClick={() =>
                      onLoginSuccess(
                        pendingStudent ?? undefined
                      )
                    }
                  >
                    Enter Student Dashboard
                  </Button>
                  <Button
                    variant="ghost"
                    fullWidth
                    onClick={() => onNavigate('login')}
                  >
                    Back to Login
                  </Button>
                </div>
              </div>
            )}

            {/* A5. FORGOT PASSWORD */}
            {screen === 'forgot-password' && (
              <div>
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#5E6761] hover:text-[#173F35] cursor-pointer"
                >
                  <ArrowLeft size={14} aria-hidden="true" />
                  <span>Back to Login</span>
                </button>

                {!forgotSubmitted ? (
                  <>
                    <h2 className="text-2xl font-bold text-[#202923]">Reset Password</h2>
                    <p className="mt-1.5 text-sm text-[#6B756E]">
                      Enter your registered hostel email address to preview the password reset confirmation flow.
                    </p>

                    <form onSubmit={handleForgotSubmit} noValidate className="mt-5 space-y-4">
                      <InputField
                        id="forgot-email"
                        label="Registered Email Address"
                        type="email"
                        required
                        placeholder="alex.johnson@hostel.edu"
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        error={forgotError}
                        leftIcon={<Mail size={16} />}
                      />

                      <Button type="submit" variant="primary" size="lg" fullWidth>
                        Request Password Reset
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
                    <p className="mt-2 text-sm leading-relaxed text-[#5E6761]">
                      In the live portal, reset instructions would be sent to{' '}
                      <span className="font-semibold text-[#202923]">{forgotEmail}</span>.
                    </p>
                    <p className="mt-2 rounded-xl border border-[#E8EBE5] bg-[#FAFBF7] px-3 py-2 text-xs text-[#6B756E]">
                      Visual prototype preview only — no real email was sent.
                    </p>
                    <Button
                      variant="primary"
                      fullWidth
                      className="mt-5"
                      onClick={() => onNavigate('login')}
                    >
                      Return to Login
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-[#777F79]">
          Majestic Mess · Hostel Student Portal UI/UX Prototype
        </p>
      </main>
    </div>
  );
}
