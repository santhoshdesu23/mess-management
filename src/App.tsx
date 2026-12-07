import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  buildInitialAdminMenus,
  DEFAULT_MESS_CONFIG,
  DEMO_ADMIN_ANNOUNCEMENTS,
  DEMO_ADMIN_ATTENDANCE_ENTRIES,
  DEMO_ADMIN_COMPLAINTS,
  DEMO_ADMIN_PAYMENTS,
  DEMO_ADMIN_PROFILE,
  DEMO_APPLICATIONS,
  DEMO_BILLING_PERIODS,
  DEMO_EXPENSES,
  DEMO_MANAGED_STUDENTS,
  DEMO_MESS_PLANS,
  DEMO_PAUSE_AUDIT_LOGS,
  DEMO_PROFILE_EDIT_REQUESTS,
  INITIAL_ACTIVITY_LOGS,
} from './data/adminMockData';
import {
  DEFAULT_NOTIFICATION_PREFS,
  DEMO_ATTENDANCE_MAP,
  getDayMenu,
} from './data/mockData';
import {
  addMonths,
  DEMO_TODAY_ISO,
  formatShortDate,
  getActualTodayIso,
} from './lib/dateUtils';
import {
  DEFAULT_STUDENT_PAUSE_FIELDS,
  formatBillingPeriodRange,
  pauseStudentMess,
  resolveStudentBillingSnapshot,
  resumeStudentMess,
  syncStudentBillingTimeline,
  updateStudentPauseDate,
  validateAndPreparePaymentAllocation,
} from './lib/billingUtils';
import {
  computePermissionDigest,
  formatCountdownMmSs,
  loadPersistedPortalState,
  PROFILE_ADMIN_ACTOR_ID,
  PROFILE_EDIT_WINDOW_MS,
  reconcileExpiredPermissions,
  resolveStudentPermission,
  savePersistedPortalState,
  syncStudentLockFields,
  validateAndPrepareProfileUpdate,
  type StudentEditablePayload,
} from './lib/profilePermissionService';
import { buildStudentQrPayload } from './lib/qrPayload';
import type {
  ActivityLogItem,
  AdminAnnouncementRecord,
  AdminAttendanceEntry,
  AdminComplaintEntry,
  AdminComplaintStatus,
  AdminManagedMenu,
  AdminNavSection,
  AdminPaymentEntry,
  AdminProfile,
  AnnouncementCategory,
  AnnouncementItem,
  AttendanceRecord,
  AuthRole,
  AuthScreen,
  BillingAdjustmentAudit,
  BillingPeriod,
  ComplaintCategory,
  ComplaintItem,
  DayMenu,
  ExpenseRecord,
  ManagedStudent,
  MealPlanMealKey,
  MealSlot,
  MealSlotType,
  MessConfiguration,
  MessPauseAuditEntry,
  MessPlan,
  MoreSubScreen,
  NotificationPrefs,
  PaymentMethod,
  PrimaryTab,
  ProfileEditRequest,
  StudentApplication,
  StudentProfile,
  ToastMessage,
} from './types';
import { QrModal } from './components/dashboard/QrModal';
import { AdminShell } from './components/layout/AdminShell';
import { AppShell } from './components/layout/AppShell';
import { ConfirmDialog } from './components/ui/Modal';
import { ToastContainer } from './components/ui/ToastContainer';
import { AttendancePage } from './pages/AttendancePage';
import { AuthPages } from './pages/AuthPages';
import { HomeDashboard } from './pages/HomeDashboard';
import { MealsPage } from './pages/MealsPage';
import { PlansPage } from './pages/PlansPage';
import { AnnouncementsPage } from './pages/more/AnnouncementsPage';
import { ComplaintsPage } from './pages/more/ComplaintsPage';
import { FeesPage } from './pages/more/FeesPage';
import { MoreHubPage } from './pages/more/MoreHubPage';
import { ProfilePage } from './pages/more/ProfilePage';
import { SettingsPage } from './pages/more/SettingsPage';

const AdminAnnouncementsPage = lazy(() =>
  import('./pages/admin/AdminAnnouncementsPage').then((m) => ({
    default: m.AdminAnnouncementsPage,
  }))
);
const AdminAttendancePage = lazy(() =>
  import('./pages/admin/AdminAttendancePage').then((m) => ({
    default: m.AdminAttendancePage,
  }))
);
const AdminComplaintsPage = lazy(() =>
  import('./pages/admin/AdminComplaintsPage').then((m) => ({
    default: m.AdminComplaintsPage,
  }))
);
const AdminDashboardPage = lazy(() =>
  import('./pages/admin/AdminDashboardPage').then((m) => ({
    default: m.AdminDashboardPage,
  }))
);
const AdminFeesPage = lazy(() =>
  import('./pages/admin/AdminFeesPage').then((m) => ({
    default: m.AdminFeesPage,
  }))
);
const AdminLoginPage = lazy(() =>
  import('./pages/admin/AdminLoginPage').then((m) => ({
    default: m.AdminLoginPage,
  }))
);
const AdminMoreHubPage = lazy(() =>
  import('./pages/admin/AdminMoreHubPage').then((m) => ({
    default: m.AdminMoreHubPage,
  }))
);
const AdminProfileRequestsPage = lazy(() =>
  import('./pages/admin/AdminProfileRequestsPage').then((m) => ({
    default: m.AdminProfileRequestsPage,
  }))
);
const AdminScannerPage = lazy(() =>
  import('./pages/admin/AdminScannerPage').then((m) => ({
    default: m.AdminScannerPage,
  }))
);
const AdminSettingsPage = lazy(() =>
  import('./pages/admin/AdminSettingsPage').then((m) => ({
    default: m.AdminSettingsPage,
  }))
);
const ApplicationsPage = lazy(() =>
  import('./pages/admin/ApplicationsPage').then((m) => ({
    default: m.ApplicationsPage,
  }))
);
const ExpensesPage = lazy(() =>
  import('./pages/admin/ExpensesPage').then((m) => ({
    default: m.ExpensesPage,
  }))
);
const MenuManagementPage = lazy(() =>
  import('./pages/admin/MenuManagementPage').then((m) => ({
    default: m.MenuManagementPage,
  }))
);
const PlanManagementPage = lazy(() =>
  import('./pages/admin/PlanManagementPage').then((m) => ({
    default: m.PlanManagementPage,
  }))
);
const ReportsPage = lazy(() =>
  import('./pages/admin/ReportsPage').then((m) => ({
    default: m.ReportsPage,
  }))
);
const StudentsPage = lazy(() =>
  import('./pages/admin/StudentsPage').then((m) => ({
    default: m.StudentsPage,
  }))
);

function mapAdminAnnCategoryToStudent(
  cat: AdminAnnouncementRecord['category']
): AnnouncementCategory {
  if (cat === 'Menu Update') return 'Menu Update';
  if (cat === 'Schedule' || cat === 'Holiday') return 'Schedule';
  if (cat === 'Payment Reminder' || cat === 'Billing Notice')
    return 'Billing Notice';
  return 'General';
}

function managedToStudentProfile(
  managed: ManagedStudent,
  requests: ProfileEditRequest[],
  nowMs: number,
  plans: MessPlan[],
  billingPeriods: BillingPeriod[],
  payments: AdminPaymentEntry[],
  todayIso: string
): StudentProfile {
  const resolved = resolveStudentPermission(managed.id, requests, nowMs);
  const plan = managed.assignedPlanId
    ? plans.find((p) => p.id === managed.assignedPlanId) ?? null
    : null;
  const billing = resolveStudentBillingSnapshot({
    student: managed,
    plan,
    billingPeriods,
    payments,
    referenceDateIso: todayIso,
  });

  return {
    id: managed.id,
    name: managed.name,
    email: managed.email,
    phone: managed.phone,
    hostel: managed.hostel,
    roomNumber: managed.roomNumber,
    courseYear: managed.courseYear,
    mealPreference: managed.mealPreference,
    avatarUrl: managed.avatarUrl,
    assignedPlanId: managed.assignedPlanId,
    planName: managed.planName,
    messServiceStartDate: managed.messServiceStartDate,
    firstBillingCycleStartDate: managed.firstBillingCycleStartDate,
    planCycleStart:
      billing.currentPeriod?.period.startDate ??
      billing.scheduledPreviewCycle?.startDate ??
      '',
    planCycleEnd:
      billing.currentPeriod?.period.endDate ??
      billing.scheduledPreviewCycle?.endDate ??
      '',
    nextRenewalDate: billing.nextRenewalDate,
    daysRemaining: billing.daysRemaining,
    isMessPaused: managed.isMessPaused,
    pauseEffectiveDate: managed.pauseEffectiveDate,
    frozenRemainingDays: managed.frozenRemainingDays,
    pausePreviousCycleEndDate: managed.pausePreviousCycleEndDate,
    pauseExpectedResumeDate: managed.pauseExpectedResumeDate,
    pauseReason: managed.pauseReason,
    pauseAdminNotes: managed.pauseAdminNotes,
    pausedByAdminId: managed.pausedByAdminId,
    pausedAtTimestamp: managed.pausedAtTimestamp,
    qrPayload: managed.qrPayload,
    approvalState: 'Approved',
    profileLocked: !resolved.canEdit,
    editRequestStatus: resolved.latestRequestStatus,
    editPermissionGrantedAt: resolved.canEdit ? resolved.grantedAt : null,
    editPermissionExpiresAt: resolved.canEdit ? resolved.expiresAt : null,
    lastProfileUpdatedAt: managed.lastProfileUpdatedAt,
  };
}

function materializeAllStudentTimelines(
  students: ManagedStudent[],
  plans: MessPlan[],
  existingPeriods: BillingPeriod[],
  todayIso: string
): BillingPeriod[] {
  const map = new Map<string, BillingPeriod>();
  existingPeriods.forEach((p) => map.set(p.id, p));

  students.forEach((st) => {
    const plan = st.assignedPlanId
      ? plans.find((p) => p.id === st.assignedPlanId) ?? null
      : null;
    const synced = syncStudentBillingTimeline({
      student: st,
      plan,
      existingPeriods,
      referenceDateIso: todayIso,
    });
    synced.forEach((p) => {
      if (!map.has(p.id)) map.set(p.id, p);
    });
  });

  return Array.from(map.values());
}

export function App() {
  const [bootstrap] = useState(() => {
    const now = Date.now();
    const todayIso = getActualTodayIso();
    const persisted = loadPersistedPortalState();
    const rawRequests = persisted?.profileEditRequests ?? DEMO_PROFILE_EDIT_REQUESTS;
    const { requests: cleanRequests } = reconcileExpiredPermissions(rawRequests, now);
    const plans = persisted?.messPlans ?? DEMO_MESS_PLANS;
    const managed = (persisted?.managedStudents ?? DEMO_MANAGED_STUDENTS).map((s) =>
      syncStudentLockFields(s, cleanRequests, now)
    );
    const payments = persisted?.payments ?? DEMO_ADMIN_PAYMENTS;
    const billingPeriods = materializeAllStudentTimelines(
      managed,
      plans,
      persisted?.billingPeriods ?? DEMO_BILLING_PERIODS,
      todayIso
    );
    const billingAdjustments = persisted?.billingAdjustments ?? [];
    const pauseAuditLogs = persisted?.pauseAuditLogs ?? DEMO_PAUSE_AUDIT_LOGS;
    const pendingAccts = (persisted?.pendingAccounts ?? []).map((p) =>
      syncStudentLockFields(p, cleanRequests, now)
    );

    let initialStudent: StudentProfile = managedToStudentProfile(
      managed[0] ?? DEMO_MANAGED_STUDENTS[0],
      cleanRequests,
      now,
      plans,
      billingPeriods,
      payments,
      todayIso
    );

    if (persisted?.activeStudentId) {
      const matchedManaged = managed.find((m) => m.id === persisted.activeStudentId);
      if (matchedManaged) {
        initialStudent = managedToStudentProfile(
          matchedManaged,
          cleanRequests,
          now,
          plans,
          billingPeriods,
          payments,
          todayIso
        );
      } else {
        const matchedPending = pendingAccts.find(
          (p) => p.id === persisted.activeStudentId
        );
        if (matchedPending) {
          initialStudent = syncStudentLockFields(matchedPending, cleanRequests, now);
        }
      }
    }

    return {
      now,
      isAuthenticated: persisted?.isAuthenticated ?? false,
      authRole: persisted?.authRole ?? ('student' as AuthRole),
      authScreen: persisted?.authScreen ?? ('login' as AuthScreen),
      pendingStudent: persisted?.pendingStudent ?? null,
      pendingAccounts: pendingAccts,
      managedStudents: managed,
      applications: persisted?.applications ?? DEMO_APPLICATIONS,
      messPlans: plans,
      billingPeriods,
      payments,
      billingAdjustments,
      pauseAuditLogs,
      legacyArchivedLeaves: persisted?.legacyArchivedLeaves,
      profileEditRequests: cleanRequests,
      initialStudent,
    };
  });

  // Auth & Role Separation State
  const [authRole, setAuthRole] = useState<AuthRole>(bootstrap.authRole);
  const [isAuthenticated, setIsAuthenticated] = useState(
    bootstrap.isAuthenticated
  );
  const [authScreen, setAuthScreen] = useState<AuthScreen>(bootstrap.authScreen);
  const [pendingStudent, setPendingStudent] =
    useState<Partial<StudentProfile> | null>(bootstrap.pendingStudent);
  const [pendingAccounts, setPendingAccounts] = useState<StudentProfile[]>(
    bootstrap.pendingAccounts
  );

  // Authoritative Real-Time Clock Tick (Synchronized across portals & persistence)
  const [nowMs, setNowMs] = useState<number>(bootstrap.now);

  // Shared Core Mess State (Synchronized across Student & Admin portals)
  const [student, setStudent] = useState<StudentProfile>(bootstrap.initialStudent);
  const [adminProfile, setAdminProfile] =
    useState<AdminProfile>(DEMO_ADMIN_PROFILE);
  const [messConfig, setMessConfig] =
    useState<MessConfiguration>(DEFAULT_MESS_CONFIG);

  const [managedStudents, setManagedStudents] = useState<ManagedStudent[]>(
    bootstrap.managedStudents
  );
  const [messPlans, setMessPlans] = useState<MessPlan[]>(bootstrap.messPlans);
  const [applications, setApplications] =
    useState<StudentApplication[]>(bootstrap.applications);
  const [billingPeriods, setBillingPeriods] = useState<BillingPeriod[]>(
    bootstrap.billingPeriods
  );
  const [billingAdjustments, setBillingAdjustments] = useState<
    BillingAdjustmentAudit[]
  >(bootstrap.billingAdjustments);
  const [pauseAuditLogs, setPauseAuditLogs] = useState<MessPauseAuditEntry[]>(
    bootstrap.pauseAuditLogs
  );
  const [profileEditRequests, setProfileEditRequests] = useState<
    ProfileEditRequest[]
  >(bootstrap.profileEditRequests);
  const [adminAttendanceEntries, setAdminAttendanceEntries] = useState<
    AdminAttendanceEntry[]
  >(DEMO_ADMIN_ATTENDANCE_ENTRIES);
  const [adminMenus, setAdminMenus] = useState<
    Record<string, AdminManagedMenu>
  >(() => buildInitialAdminMenus());
  const [adminPayments, setAdminPayments] = useState<AdminPaymentEntry[]>(
    bootstrap.payments
  );
  const [expenses, setExpenses] = useState<ExpenseRecord[]>(DEMO_EXPENSES);
  const [adminComplaints, setAdminComplaints] = useState<
    AdminComplaintEntry[]
  >(DEMO_ADMIN_COMPLAINTS);
  const [adminAnnouncements, setAdminAnnouncements] = useState<
    AdminAnnouncementRecord[]
  >(DEMO_ADMIN_ANNOUNCEMENTS);
  const [readAnnouncementIds, setReadAnnouncementIds] = useState<string[]>([
    'ANN-03',
    'ANN-04',
  ]);
  const [activities, setActivities] =
    useState<ActivityLogItem[]>(INITIAL_ACTIVITY_LOGS);
  const [notificationPrefs, setNotificationPrefs] = useState<NotificationPrefs>(
    DEFAULT_NOTIFICATION_PREFS
  );

  // Student Portal Navigation State
  const [activeTab, setActiveTab] = useState<PrimaryTab>('home');
  const [moreSubScreen, setMoreSubScreen] = useState<MoreSubScreen>('hub');
  const [profileInitialEdit, setProfileInitialEdit] = useState(false);

  const [homeSelectedDate, setHomeSelectedDate] = useState(DEMO_TODAY_ISO);
  const [mealsSelectedDate, setMealsSelectedDate] = useState(DEMO_TODAY_ISO);
  const [attendanceSelectedDate, setAttendanceSelectedDate] =
    useState(DEMO_TODAY_ISO);
  const [calendarMonth, setCalendarMonth] = useState({
    year: 2026,
    monthIndex: 11,
  });

  // Admin Portal Navigation & Quick-Action Modal Triggers
  const [adminSection, setAdminSection] =
    useState<AdminNavSection>('dashboard');
  const [inspectedApplication, setInspectedApplication] =
    useState<StudentApplication | null>(null);
  const [openAddStudentModal, setOpenAddStudentModal] = useState(false);
  const [openAddExpenseModal, setOpenAddExpenseModal] = useState(false);

  // Modals & Toasts
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const appendActivity = useCallback(
    (
      title: string,
      detail: string,
      category: ActivityLogItem['category']
    ) => {
      setActivities((prev) => [
        {
          id: `ACT-${Date.now()}`,
          title,
          detail,
          timestampLabel: 'Just now (Demo)',
          category,
        },
        ...prev,
      ]);
    },
    []
  );

  // ======================================
  // Derived Student Views from Shared State
  // ======================================
  const resolveStudentMenu = useCallback(
    (isoDate: string): DayMenu => {
      const override = adminMenus[isoDate];
      if (override) {
        if (override.status === 'Published') {
          return {
            date: isoDate,
            status: 'available',
            meals: override.meals,
          };
        }
        if (override.status === 'Draft') {
          return {
            date: isoDate,
            status: 'unpublished',
            statusNote:
              'The menu for this date is currently drafted and pending publication by the mess administrator.',
            meals: [],
          };
        }
      }
      return getDayMenu(isoDate);
    },
    [adminMenus]
  );

  const studentAttendanceMap = useMemo<Record<string, AttendanceRecord>>(() => {
    const merged: Record<string, AttendanceRecord> = { ...DEMO_ATTENDANCE_MAP };

    // Overlay QR / manual meal scans recorded for active student
    adminAttendanceEntries
      .filter((e) => e.studentId === student.id)
      .forEach((entry) => {
        merged[entry.date] = {
          date: entry.date,
          status: 'attended',
          meals: [
            {
              slot: 'Breakfast',
              recorded: Boolean(entry.breakfastAt),
              scannedAt: entry.breakfastAt,
            },
            {
              slot: 'Lunch',
              recorded: Boolean(entry.lunchAt),
              scannedAt: entry.lunchAt,
            },
            {
              slot: 'Dinner',
              recorded: Boolean(entry.dinnerAt),
              scannedAt: entry.dinnerAt,
            },
          ],
        };
      });

    return merged;
  }, [adminAttendanceEntries, student.id]);

  const studentComplaints = useMemo<ComplaintItem[]>(
    () =>
      adminComplaints
        .filter((c) => c.studentId === student.id)
        .map((c) => ({
          id: c.id,
          category: c.category,
          subject: c.subject,
          description: c.description,
          submittedDate: c.submittedDate,
          status: c.status,
          resolutionNote: c.resolutionNote,
        })),
    [adminComplaints, student.id]
  );

  const studentAnnouncements = useMemo<AnnouncementItem[]>(
    () =>
      adminAnnouncements
        .filter((a) => a.status === 'Published')
        .map((a) => ({
          id: a.id,
          title: a.title,
          description: a.description,
          publishedDate: a.publishedDate,
          category: mapAdminAnnCategoryToStudent(a.category),
          isUnread: !readAnnouncementIds.includes(a.id),
          pinned: a.pinned,
        })),
    [adminAnnouncements, readAnnouncementIds]
  );

  const studentAssignedPlan = useMemo<MessPlan | null>(() => {
    if (!student.assignedPlanId) return null;
    return messPlans.find((p) => p.id === student.assignedPlanId) ?? null;
  }, [messPlans, student.assignedPlanId]);

  const studentBilling = useMemo(() => {
    const todayIso = getActualTodayIso();
    const matchedManaged = managedStudents.find((m) => m.id === student.id);
    const billingStudentTarget = matchedManaged ?? {
      id: student.id,
      accountStatus: 'Active' as const,
      assignedPlanId: student.assignedPlanId,
      messServiceStartDate: student.messServiceStartDate,
      firstBillingCycleStartDate: student.firstBillingCycleStartDate,
    };

    return resolveStudentBillingSnapshot({
      student: billingStudentTarget,
      plan: studentAssignedPlan,
      billingPeriods,
      payments: adminPayments,
      referenceDateIso: todayIso,
    });
  }, [
    adminPayments,
    billingPeriods,
    managedStudents,
    student.assignedPlanId,
    student.firstBillingCycleStartDate,
    student.id,
    student.messServiceStartDate,
    studentAssignedPlan,
  ]);

  const hasAnyActiveEditWindow = useMemo(
    () => profileEditRequests.some((r) => r.status === 'Approved'),
    [profileEditRequests]
  );
  const profileRequestsRef = useRef(profileEditRequests);

  useEffect(() => {
    profileRequestsRef.current = profileEditRequests;
  }, [profileEditRequests]);

  // Sync shared portal state to localStorage so timers, locks, billing schedules & payments persist
  useEffect(() => {
    savePersistedPortalState({
      version: 3,
      isAuthenticated,
      authRole,
      authScreen,
      activeStudentId: student.id,
      pendingStudent,
      pendingAccounts,
      managedStudents,
      applications,
      messPlans,
      profileEditRequests,
      billingPeriods,
      payments: adminPayments,
      billingAdjustments,
      pauseAuditLogs,
      ...(bootstrap.legacyArchivedLeaves
        ? { legacyArchivedLeaves: bootstrap.legacyArchivedLeaves }
        : {}),
    });
  }, [
    adminPayments,
    applications,
    authRole,
    authScreen,
    billingAdjustments,
    billingPeriods,
    bootstrap.legacyArchivedLeaves,
    isAuthenticated,
    managedStudents,
    messPlans,
    pauseAuditLogs,
    pendingAccounts,
    pendingStudent,
    profileEditRequests,
    student.id,
  ]);

  // Live 500ms clock tick & auto-lock enforcement while any 5-minute edit window is active
  useEffect(() => {
    if (!hasAnyActiveEditWindow) return;
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      const { requests: reconciled, expiredAny } = reconcileExpiredPermissions(
        profileRequestsRef.current,
        current
      );
      if (expiredAny) {
        profileRequestsRef.current = reconciled;
        setProfileEditRequests(reconciled);
        setManagedStudents((prev) =>
          prev.map((s) => syncStudentLockFields(s, reconciled, current))
        );
        setPendingAccounts((prev) =>
          prev.map((p) => syncStudentLockFields(p, reconciled, current))
        );
        setStudent((prev) => syncStudentLockFields(prev, reconciled, current));
        pushToast({
          variant: 'warning',
          title: 'Editing time expired',
          description:
            'A 5-minute editing permission expired and the profile has been locked automatically.',
        });
      }
    }, 500);
    return () => window.clearInterval(timer);
  }, [hasAnyActiveEditWindow, pushToast]);

  const studentPermission = useMemo(
    () => resolveStudentPermission(student.id, profileEditRequests, nowMs),
    [student.id, profileEditRequests, nowMs]
  );

  const studentProfileEditRequests = useMemo(
    () =>
      profileEditRequests
        .filter((r) => r.studentId === student.id)
        .sort((a, b) => Date.parse(b.submittedAt) - Date.parse(a.submittedAt)),
    [profileEditRequests, student.id]
  );

  // ======================================
  // Auth Handlers
  // ======================================
  const handleStudentLoginSuccess = (
    customStudent?: Partial<StudentProfile>
  ) => {
    const currentNow = Date.now();
    const todayIso = getActualTodayIso();
    setNowMs(currentNow);
    const { requests: cleanReqs } = reconcileExpiredPermissions(
      profileEditRequests,
      currentNow
    );
    setProfileEditRequests(cleanReqs);

    let nextStudent: StudentProfile = managedToStudentProfile(
      managedStudents.find((m) => m.id === student.id) ??
        managedStudents[0] ??
        DEMO_MANAGED_STUDENTS[0],
      cleanReqs,
      currentNow,
      messPlans,
      billingPeriods,
      adminPayments,
      todayIso
    );

    if (customStudent) {
      const targetEmail = customStudent.email?.trim().toLowerCase();
      const matchedManaged = targetEmail
        ? managedStudents.find((m) => m.email.toLowerCase() === targetEmail)
        : undefined;
      const matchedPending = targetEmail
        ? pendingAccounts.find((p) => p.email.toLowerCase() === targetEmail)
        : undefined;

      if (matchedManaged) {
        nextStudent = managedToStudentProfile(
          matchedManaged,
          cleanReqs,
          currentNow,
          messPlans,
          billingPeriods,
          adminPayments,
          todayIso
        );
      } else if (matchedPending && customStudent.approvalState === 'Pending Approval') {
        nextStudent = syncStudentLockFields(matchedPending, cleanReqs, currentNow);
      } else {
        const nextId =
          customStudent.id ?? matchedPending?.id ?? student.id;
        nextStudent = syncStudentLockFields(
          {
            ...student,
            ...customStudent,
            id: nextId,
            assignedPlanId:
              customStudent.assignedPlanId !== undefined
                ? customStudent.assignedPlanId
                : null,
            planName: customStudent.planName ?? 'Plan not assigned',
            messServiceStartDate: customStudent.messServiceStartDate ?? null,
            firstBillingCycleStartDate:
              customStudent.firstBillingCycleStartDate ?? null,
            planCycleStart: '',
            planCycleEnd: '',
            nextRenewalDate: null,
            daysRemaining: 0,
            ...DEFAULT_STUDENT_PAUSE_FIELDS,
            qrPayload: buildStudentQrPayload(nextId),
            approvalState: customStudent.approvalState ?? 'Approved',
            profileLocked: true,
            editRequestStatus: 'None',
            editPermissionGrantedAt: null,
            editPermissionExpiresAt: null,
            lastProfileUpdatedAt:
              customStudent.lastProfileUpdatedAt ??
              matchedPending?.lastProfileUpdatedAt ??
              null,
          },
          cleanReqs,
          currentNow
        );
      }
    }

    setStudent(nextStudent);
    setAuthRole('student');
    setIsAuthenticated(true);
    setActiveTab('home');
    setMoreSubScreen('hub');
    pushToast({
      variant: 'success',
      title: `Welcome, ${nextStudent.name.split(' ')[0]}`,
      description: 'Signed in to Majestic Mess Student Portal.',
    });
  };

  const handleStudentLoginWithEmail = (email: string) => {
    const currentNow = Date.now();
    const todayIso = getActualTodayIso();
    setNowMs(currentNow);
    const { requests: cleanReqs } = reconcileExpiredPermissions(
      profileEditRequests,
      currentNow
    );
    setProfileEditRequests(cleanReqs);

    const norm = email.trim().toLowerCase();
    const matchedManaged = managedStudents.find(
      (m) => m.email.toLowerCase() === norm
    );
    const matchedPending = pendingAccounts.find(
      (p) => p.email.toLowerCase() === norm
    );

    const resolvedStudent = matchedManaged
      ? managedToStudentProfile(
          matchedManaged,
          cleanReqs,
          currentNow,
          messPlans,
          billingPeriods,
          adminPayments,
          todayIso
        )
      : matchedPending
        ? syncStudentLockFields(matchedPending, cleanReqs, currentNow)
        : managedToStudentProfile(
            managedStudents[0] ?? DEMO_MANAGED_STUDENTS[0],
            cleanReqs,
            currentNow,
            messPlans,
            billingPeriods,
            adminPayments,
            todayIso
          );

    setStudent(resolvedStudent);
    setAuthRole('student');
    setIsAuthenticated(true);
    setActiveTab('home');
    setMoreSubScreen('hub');
    pushToast({
      variant: 'success',
      title: `Welcome, ${resolvedStudent.name.split(' ')[0]}`,
      description: 'Signed in to Majestic Mess Student Portal.',
    });
  };

  const handleAdminLoginSuccess = () => {
    setAuthRole('admin');
    setIsAuthenticated(true);
    setAdminSection('dashboard');
    pushToast({
      variant: 'success',
      title: `Welcome, ${adminProfile.name.split(' ')[0]}`,
      description: 'Signed in to Majestic Mess Admin Portal.',
    });
  };

  const handleLogoutConfirm = () => {
    setIsAuthenticated(false);
    if (authRole === 'student') {
      setAuthScreen('login');
      setActiveTab('home');
      setMoreSubScreen('hub');
    } else {
      setAdminSection('dashboard');
    }
    pushToast({
      variant: 'info',
      title: 'Signed out',
      description:
        authRole === 'admin'
          ? 'Signed out of Majestic Mess Admin Portal.'
          : 'You have been logged out of Majestic Mess.',
    });
  };

  // ======================================
  // Student Portal Handlers
  // ======================================
  const handleChangeMonth = (delta: number) => {
    setCalendarMonth((prev) => {
      const next = addMonths(prev.year, prev.monthIndex, delta);
      const nextMonthIso =
        next.year === 2026 && next.monthIndex === 11
          ? DEMO_TODAY_ISO
          : `${next.year}-${String(next.monthIndex + 1).padStart(2, '0')}-01`;
      setHomeSelectedDate(nextMonthIso);
      setAttendanceSelectedDate(nextMonthIso);
      return next;
    });
  };

  const handleResetToCurrentMonth = () => {
    setCalendarMonth({ year: 2026, monthIndex: 11 });
    setAttendanceSelectedDate(DEMO_TODAY_ISO);
  };

  const handleSelectHomeDate = (isoDate: string) => {
    setHomeSelectedDate(isoDate);
    const [y, m] = isoDate.split('-').map(Number);
    setCalendarMonth({ year: y, monthIndex: m - 1 });
  };

  const handleSelectAttendanceDate = (isoDate: string) => {
    setAttendanceSelectedDate(isoDate);
    const [y, m] = isoDate.split('-').map(Number);
    setCalendarMonth({ year: y, monthIndex: m - 1 });
  };

  const handleSelectTab = (tab: PrimaryTab) => {
    setActiveTab(tab);
    if (tab === 'more') {
      setMoreSubScreen('hub');
      setProfileInitialEdit(false);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectMoreSub = (sub: MoreSubScreen, openEdit = false) => {
    setActiveTab('more');
    setMoreSubScreen(sub);
    setProfileInitialEdit(sub === 'profile' ? openEdit : false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpdateStudentProfile = (
    updated: Partial<StudentEditablePayload> & Record<string, unknown>
  ): { ok: boolean; code?: string; message?: string } => {
    const currentNow = Date.now();
    setNowMs(currentNow);

    const validation = validateAndPrepareProfileUpdate({
      isAuthenticated,
      authRole,
      currentStudent: student,
      candidatePayload: updated,
      requests: profileEditRequests,
      nowMs: currentNow,
    });

    if (!validation.allowed) {
      const { requests: reconciled } = reconcileExpiredPermissions(
        profileEditRequests,
        currentNow
      );
      setProfileEditRequests(reconciled);
      setManagedStudents((list) =>
        list.map((s) => syncStudentLockFields(s, reconciled, currentNow))
      );
      setPendingAccounts((list) =>
        list.map((p) => syncStudentLockFields(p, reconciled, currentNow))
      );
      setStudent((prev) => syncStudentLockFields(prev, reconciled, currentNow));
      pushToast({
        variant: 'error',
        title:
          validation.code === 'PERMISSION_EXPIRED'
            ? 'Editing time expired'
            : 'Profile update blocked',
        description: validation.message,
      });
      return {
        ok: false,
        code: validation.code,
        message: validation.message,
      };
    }

    const { activeRequestId, sanitizedUpdate, changes, updatedAtIso } =
      validation;

    setStudent((prev) => ({
      ...prev,
      ...sanitizedUpdate,
      lastProfileUpdatedAt: updatedAtIso,
      qrPayload: buildStudentQrPayload(prev.id),
    }));

    setManagedStudents((list) =>
      list.map((s) =>
        s.id === student.id
          ? {
              ...s,
              ...sanitizedUpdate,
              lastProfileUpdatedAt: updatedAtIso,
              qrPayload: buildStudentQrPayload(s.id),
            }
          : s
      )
    );

    setPendingAccounts((list) =>
      list.map((p) =>
        p.id === student.id
          ? {
              ...p,
              ...sanitizedUpdate,
              lastProfileUpdatedAt: updatedAtIso,
              qrPayload: buildStudentQrPayload(p.id),
            }
          : p
      )
    );

    setApplications((prev) =>
      prev.map((a) =>
        a.assignedStudentId === student.id ||
        a.email.toLowerCase() === student.email.toLowerCase()
          ? {
              ...a,
              name: sanitizedUpdate.name,
              email: sanitizedUpdate.email,
              phone: sanitizedUpdate.phone,
              hostel: sanitizedUpdate.hostel,
              roomNumber: sanitizedUpdate.roomNumber,
              courseYear: sanitizedUpdate.courseYear,
              mealPreference: sanitizedUpdate.mealPreference,
              avatarUrl: sanitizedUpdate.avatarUrl,
            }
          : a
      )
    );

    setProfileEditRequests((prev) =>
      prev.map((r) => {
        if (r.id !== activeRequestId) return r;
        const priorChanges = new Map(
          (r.changedFields ?? []).map((item) => [item.field, item])
        );
        changes.forEach((ch) => {
          const existing = priorChanges.get(ch.field);
          if (existing) {
            priorChanges.set(ch.field, {
              ...existing,
              newValue: ch.newValue,
            });
          } else {
            priorChanges.set(ch.field, ch);
          }
        });
        return {
          ...r,
          studentName: sanitizedUpdate.name,
          studentEmail: sanitizedUpdate.email,
          studentPhone: sanitizedUpdate.phone,
          studentHostel: sanitizedUpdate.hostel,
          studentRoom: sanitizedUpdate.roomNumber,
          studentCourseYear: sanitizedUpdate.courseYear,
          studentMealPreference: sanitizedUpdate.mealPreference,
          studentAvatarUrl: sanitizedUpdate.avatarUrl,
          profileUpdatedAt: updatedAtIso,
          changedFields: Array.from(priorChanges.values()),
          updatesLog: [
            ...(r.updatesLog ?? []),
            { updatedAt: updatedAtIso, changedFields: changes },
          ],
        };
      })
    );

    const remainingAfterSave = studentPermission.expiresAt
      ? Math.max(0, Date.parse(studentPermission.expiresAt) - currentNow)
      : 0;

    appendActivity(
      'Student profile updated (timed access)',
      `${sanitizedUpdate.name} (${student.id}) updated ${
        changes.length > 0
          ? changes.map((c) => c.label).join(', ')
          : 'profile details'
      } within the 5-minute window.`,
      'profile-edit'
    );

    pushToast({
      variant: 'success',
      title: 'Profile updated',
      description: `Saved. Remaining edit window: ${formatCountdownMmSs(
        remainingAfterSave
      )} (timer not restarted).`,
    });

    return { ok: true };
  };

  const handleSubmitProfileEditRequest = (payload: {
    reason: string;
    description?: string;
  }): boolean => {
    if (!isAuthenticated || authRole !== 'student') return false;
    const currentNow = Date.now();
    const { requests: cleanReqs } = reconcileExpiredPermissions(
      profileEditRequests,
      currentNow
    );
    const currentPerm = resolveStudentPermission(
      student.id,
      cleanReqs,
      currentNow
    );

    if (currentPerm.pendingRequest) {
      pushToast({
        variant: 'warning',
        title: 'Request already pending',
        description:
          'You already have a pending profile edit request awaiting admin review.',
      });
      return false;
    }

    if (currentPerm.canEdit) {
      pushToast({
        variant: 'info',
        title: 'Editing already active',
        description:
          'Your profile edit permission window is currently active.',
      });
      return false;
    }

    const reqId = `PER-2026-${String(15 + cleanReqs.length).padStart(3, '0')}`;
    const newRequest: ProfileEditRequest = {
      id: reqId,
      studentId: student.id,
      studentName: student.name,
      studentEmail: student.email,
      studentPhone: student.phone,
      studentHostel: student.hostel,
      studentRoom: student.roomNumber,
      studentCourseYear: student.courseYear,
      studentMealPreference: student.mealPreference,
      studentAvatarUrl: student.avatarUrl,
      reason: payload.reason.trim(),
      requestedChangesDescription: payload.description?.trim() || undefined,
      submittedAt: new Date(currentNow).toISOString(),
      status: 'Pending',
    };

    const nextRequests = [newRequest, ...cleanReqs];
    setProfileEditRequests(nextRequests);
    setStudent((prev) => ({
      ...prev,
      editRequestStatus: 'Pending',
      profileLocked: true,
    }));

    appendActivity(
      'Profile edit permission requested',
      `${student.name} (${student.id}) submitted request ${reqId}: "${newRequest.reason}".`,
      'profile-edit'
    );
    pushToast({
      variant: 'success',
      title: 'Profile edit request submitted',
      description: 'Status set to Pending for mess administrator review.',
    });
    return true;
  };

  const handleSubmitStudentRegistration = (data: Partial<StudentProfile>) => {
    const newAppId = `APP-2026-${32 + applications.length}`;
    const pendingAccountId = `PENDING-${newAppId}`;
    const newApp: StudentApplication = {
      id: newAppId,
      name: data.name ?? 'New Student',
      email: data.email ?? '',
      phone: data.phone ?? '',
      hostel: data.hostel ?? '',
      roomNumber: data.roomNumber ?? '',
      courseYear: data.courseYear ?? '',
      mealPreference: data.mealPreference ?? 'Vegetarian',
      avatarUrl: data.avatarUrl ?? null,
      submittedDate: DEMO_TODAY_ISO,
      status: 'Pending',
    };
    const lockedPendingProfile: StudentProfile = {
      id: pendingAccountId,
      name: newApp.name,
      email: newApp.email,
      phone: newApp.phone,
      hostel: newApp.hostel,
      roomNumber: newApp.roomNumber,
      courseYear: newApp.courseYear,
      mealPreference: newApp.mealPreference,
      avatarUrl: newApp.avatarUrl,
      assignedPlanId: null,
      planName: 'Plan not assigned',
      messServiceStartDate: null,
      firstBillingCycleStartDate: null,
      planCycleStart: '',
      planCycleEnd: '',
      nextRenewalDate: null,
      daysRemaining: 0,
      ...DEFAULT_STUDENT_PAUSE_FIELDS,
      qrPayload: buildStudentQrPayload(pendingAccountId),
      approvalState: 'Pending Approval',
      profileLocked: true,
      editRequestStatus: 'None',
      editPermissionGrantedAt: null,
      editPermissionExpiresAt: null,
      lastProfileUpdatedAt: null,
    };

    setPendingStudent(lockedPendingProfile);
    setPendingAccounts((prev) => [
      lockedPendingProfile,
      ...prev.filter(
        (p) => p.email.toLowerCase() !== lockedPendingProfile.email.toLowerCase()
      ),
    ]);
    setApplications((prev) => [newApp, ...prev]);
    appendActivity(
      'New student application submitted',
      `${newApp.name} (${newApp.hostel} · ${newApp.roomNumber}) registered with profile locked.`,
      'registration'
    );
    pushToast({
      variant: 'info',
      title: 'Registration submitted & profile locked',
      description: 'Awaiting hostel mess administrator approval.',
    });
  };

  const handleSubmitComplaint = (payload: {
    category: ComplaintCategory;
    subject: string;
    description: string;
  }) => {
    const newItem: AdminComplaintEntry = {
      id: `CMP-2026-${42 + adminComplaints.length}`,
      studentId: student.id,
      studentName: student.name,
      studentHostel: student.hostel,
      category: payload.category,
      subject: payload.subject,
      description: payload.description,
      submittedDate: DEMO_TODAY_ISO,
      status: 'Submitted',
    };
    setAdminComplaints((prev) => [newItem, ...prev]);
    pushToast({
      variant: 'success',
      title: 'Feedback submitted',
      description: 'Thank you. Your submission is logged for committee review.',
    });
  };

  const handleMarkAllAnnouncementsRead = () => {
    setReadAnnouncementIds(adminAnnouncements.map((a) => a.id));
    pushToast({ variant: 'info', title: 'All notices marked as read' });
  };

  const handleToggleNotificationPref = (key: keyof NotificationPrefs) => {
    setNotificationPrefs((prev) => ({ ...prev, [key]: !prev[key] }));
    pushToast({ variant: 'info', title: 'Preference updated' });
  };

  // ======================================
  // Admin Portal Handlers
  // ======================================
  const handleSelectAdminSection = (section: AdminNavSection) => {
    setAdminSection(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCreatePlan = (payload: {
    name: string;
    description?: string;
    monthlyPrice: number;
    includedMeals: MealPlanMealKey[];
  }) => {
    const newPlan: MessPlan = {
      id: `PLAN-${Date.now()}`,
      name: payload.name,
      description: payload.description,
      monthlyPrice: payload.monthlyPrice,
      billingDuration: 'Monthly',
      includedMeals: payload.includedMeals,
      isActive: true,
      createdAt: DEMO_TODAY_ISO,
      updatedAt: DEMO_TODAY_ISO,
    };
    setMessPlans((prev) => [newPlan, ...prev]);
    appendActivity(
      'New meal plan created',
      `${newPlan.name} (₹${newPlan.monthlyPrice}/mo) added to Plan Management.`,
      'menu'
    );
    pushToast({
      variant: 'success',
      title: 'Mess plan created',
      description: newPlan.name,
    });
  };

  const handleUpdatePlan = (
    planId: string,
    payload: {
      name: string;
      description?: string;
      monthlyPrice: number;
      includedMeals: MealPlanMealKey[];
    }
  ) => {
    setMessPlans((prev) =>
      prev.map((p) =>
        p.id === planId
          ? {
              ...p,
              name: payload.name,
              description: payload.description,
              monthlyPrice: payload.monthlyPrice,
              includedMeals: payload.includedMeals,
              updatedAt: DEMO_TODAY_ISO,
            }
          : p
      )
    );
    // Keep assigned student display labels synced only for students assigned to THIS plan
    setManagedStudents((prev) =>
      prev.map((s) =>
        s.assignedPlanId === planId ? { ...s, planName: payload.name } : s
      )
    );
    if (student.assignedPlanId === planId) {
      setStudent((prev) => ({ ...prev, planName: payload.name }));
    }
    pushToast({
      variant: 'success',
      title: 'Mess plan updated',
      description: `${payload.name} saved without affecting historical records.`,
    });
  };

  const handleTogglePlanStatus = (planId: string) => {
    setMessPlans((prev) =>
      prev.map((p) => {
        if (p.id !== planId) return p;
        const nextActive = !p.isActive;
        pushToast({
          variant: 'info',
          title: nextActive ? 'Mess plan activated' : 'Mess plan deactivated',
          description: `${p.name} is now ${nextActive ? 'active' : 'inactive'}.`,
        });
        return { ...p, isActive: nextActive, updatedAt: DEMO_TODAY_ISO };
      })
    );
  };

  const handleApproveApplication = (
    appId: string,
    assignedPlanId: string,
    messServiceStartDate: string,
    firstBillingCycleStartDate: string
  ) => {
    const target = applications.find((a) => a.id === appId);
    const chosenPlan = messPlans.find((p) => p.id === assignedPlanId);
    if (!target || target.status !== 'Pending' || !chosenPlan) return;

    const todayIso = getActualTodayIso();
    const assignedId = `MM2026${String(managedStudents.length + 1).padStart(
      3,
      '0'
    )}`;
    setApplications((prev) =>
      prev.map((a) =>
        a.id === appId
          ? {
              ...a,
              status: 'Approved',
              assignedStudentId: assignedId,
              assignedPlanId: chosenPlan.id,
              messServiceStartDate,
              firstBillingCycleStartDate,
            }
          : a
      )
    );
    const newStudent: ManagedStudent = {
      id: assignedId,
      name: target.name,
      email: target.email,
      phone: target.phone,
      hostel: target.hostel,
      roomNumber: target.roomNumber,
      courseYear: target.courseYear,
      mealPreference: target.mealPreference,
      avatarUrl: target.avatarUrl,
      assignedPlanId: chosenPlan.id,
      planName: chosenPlan.name,
      joinedDate: todayIso,
      messServiceStartDate,
      firstBillingCycleStartDate,
      accountStatus: 'Active',
      ...DEFAULT_STUDENT_PAUSE_FIELDS,
      qrPayload: buildStudentQrPayload(assignedId),
      profileLocked: true,
      editPermissionGrantedAt: null,
      editPermissionExpiresAt: null,
      lastProfileUpdatedAt: null,
    };

    const nextStudents = [newStudent, ...managedStudents];
    setManagedStudents(nextStudents);

    const newPeriods = materializeAllStudentTimelines(
      [newStudent],
      messPlans,
      billingPeriods,
      todayIso
    );
    setBillingPeriods(newPeriods);

    const oldPendingId = `PENDING-${target.id}`;
    setProfileEditRequests((prev) =>
      prev.map((r) => {
        if (
          r.studentId !== oldPendingId &&
          r.studentEmail.toLowerCase() !== target.email.toLowerCase()
        ) {
          return r;
        }
        const remappedDigest =
          r.status === 'Approved' &&
          r.adminId &&
          r.permissionStartAt &&
          r.permissionExpiresAt
            ? computePermissionDigest({
                requestId: r.id,
                studentId: assignedId,
                adminId: r.adminId,
                permissionStartAt: r.permissionStartAt,
                permissionExpiresAt: r.permissionExpiresAt,
              })
            : r.permissionDigest;
        return {
          ...r,
          studentId: assignedId,
          permissionDigest: remappedDigest,
        };
      })
    );

    setPendingAccounts((prev) =>
      prev.filter((p) => p.email.toLowerCase() !== target.email.toLowerCase())
    );

    // Sync pendingStudent & active session if matching
    if (
      pendingStudent &&
      pendingStudent.email?.toLowerCase() === target.email.toLowerCase()
    ) {
      setPendingStudent((prev) =>
        prev
          ? {
              ...prev,
              id: assignedId,
              assignedPlanId: chosenPlan.id,
              planName: chosenPlan.name,
              messServiceStartDate,
              firstBillingCycleStartDate,
              approvalState: 'Approved',
              profileLocked: true,
              qrPayload: newStudent.qrPayload,
            }
          : prev
      );
    }

    if (student.email.toLowerCase() === target.email.toLowerCase()) {
      setStudent((prev) => ({
        ...prev,
        id: assignedId,
        assignedPlanId: chosenPlan.id,
        planName: chosenPlan.name,
        messServiceStartDate,
        firstBillingCycleStartDate,
        approvalState: 'Approved',
        qrPayload: newStudent.qrPayload,
        profileLocked: true,
      }));
    }

    appendActivity(
      'Student application approved',
      `${target.name} assigned ID ${assignedId} (${chosenPlan.name}) · Service starts ${formatShortDate(
        messServiceStartDate
      )}.`,
      'registration'
    );
    pushToast({
      variant: 'success',
      title: `${target.name} approved`,
      description: `Assigned ${chosenPlan.name} starting ${formatShortDate(
        messServiceStartDate
      )}.`,
    });
  };

  const handleRejectApplication = (appId: string, reason?: string) => {
    const target = applications.find((a) => a.id === appId);
    if (!target) return;
    setApplications((prev) =>
      prev.map((a) =>
        a.id === appId
          ? { ...a, status: 'Rejected', rejectionReason: reason }
          : a
      )
    );
    appendActivity(
      'Student application rejected',
      `${target.name}'s registration was rejected.`,
      'registration'
    );
    pushToast({
      variant: 'info',
      title: 'Application rejected',
      description: `${target.name}'s registration status updated.`,
    });
  };

  const handleAddStudent = (
    payload: Omit<
      ManagedStudent,
      | 'id'
      | 'joinedDate'
      | 'qrPayload'
      | 'profileLocked'
      | 'editPermissionGrantedAt'
      | 'editPermissionExpiresAt'
      | 'lastProfileUpdatedAt'
    >
  ) => {
    const todayIso = getActualTodayIso();
    const newId = `MM2026${String(managedStudents.length + 1).padStart(
      3,
      '0'
    )}`;
    const created: ManagedStudent = {
      ...payload,
      id: newId,
      joinedDate: todayIso,
      qrPayload: buildStudentQrPayload(newId),
      profileLocked: true,
      editPermissionGrantedAt: null,
      editPermissionExpiresAt: null,
      lastProfileUpdatedAt: null,
    };
    setManagedStudents((prev) => [created, ...prev]);
    setBillingPeriods((prev) =>
      materializeAllStudentTimelines([created], messPlans, prev, todayIso)
    );
    appendActivity(
      'New student added manually',
      `${created.name} (${newId}) added to ${created.hostel}.`,
      'registration'
    );
    pushToast({
      variant: 'success',
      title: 'Student created',
      description: `${created.name} added with ID ${newId}.`,
    });
  };

  const handleUpdateManagedStudent = (
    studentId: string,
    updated: Partial<ManagedStudent>
  ) => {
    const todayIso = getActualTodayIso();
    const existingSt = managedStudents.find((s) => s.id === studentId);
    const updatedStudent = existingSt ? { ...existingSt, ...updated } : null;

    setManagedStudents((prev) =>
      prev.map((s) => (s.id === studentId ? { ...s, ...updated } : s))
    );

    if (
      existingSt &&
      updatedStudent &&
      (updated.messServiceStartDate !== undefined ||
        updated.firstBillingCycleStartDate !== undefined) &&
      (updated.messServiceStartDate !== existingSt.messServiceStartDate ||
        updated.firstBillingCycleStartDate !==
          existingSt.firstBillingCycleStartDate)
    ) {
      const nextPlan = updatedStudent.assignedPlanId
        ? messPlans.find((p) => p.id === updatedStudent.assignedPlanId) ?? null
        : null;
      setBillingPeriods((prev) => {
        const preservedPaidOrOther = prev.filter((p) => {
          if (p.studentId !== studentId) return true;
          const hasPaid = adminPayments.some(
            (pay) => pay.billingPeriodId === p.id
          );
          return hasPaid;
        });
        return materializeAllStudentTimelines(
          [updatedStudent],
          messPlans,
          preservedPaidOrOther,
          todayIso
        );
      });
      if (nextPlan && updatedStudent.messServiceStartDate) {
        const auditEntry: BillingAdjustmentAudit = {
          id: `ADJ-${Date.now()}`,
          studentId,
          studentName: updatedStudent.name,
          adminId: PROFILE_ADMIN_ACTOR_ID,
          adminName: adminProfile.name,
          timestamp: new Date().toLocaleString('en-IN'),
          actionType: 'service-start-change',
          previousSchedule: existingSt.messServiceStartDate
            ? formatShortDate(existingSt.messServiceStartDate)
            : 'Not set',
          newSchedule: formatShortDate(
            updatedStudent.firstBillingCycleStartDate ??
              updatedStudent.messServiceStartDate
          ),
          reason: 'Updated via Admin Student Directory.',
        };
        setBillingAdjustments((prev) => [auditEntry, ...prev]);
      }
    }

    if (studentId === student.id) {
      setStudent((prev) => ({
        ...prev,
        name: updated.name ?? prev.name,
        email: updated.email ?? prev.email,
        phone: updated.phone ?? prev.phone,
        hostel: updated.hostel ?? prev.hostel,
        roomNumber: updated.roomNumber ?? prev.roomNumber,
        courseYear: updated.courseYear ?? prev.courseYear,
        mealPreference: updated.mealPreference ?? prev.mealPreference,
        assignedPlanId:
          updated.assignedPlanId !== undefined
            ? updated.assignedPlanId
            : prev.assignedPlanId,
        planName: updated.planName ?? prev.planName,
        messServiceStartDate:
          updated.messServiceStartDate !== undefined
            ? updated.messServiceStartDate
            : prev.messServiceStartDate,
        firstBillingCycleStartDate:
          updated.firstBillingCycleStartDate !== undefined
            ? updated.firstBillingCycleStartDate
            : prev.firstBillingCycleStartDate,
      }));
    }
    pushToast({
      variant: 'success',
      title: 'Student record updated',
    });
  };

  const handleToggleStudentStatus = (studentId: string) => {
    setManagedStudents((prev) =>
      prev.map((s) => {
        if (s.id !== studentId) return s;
        const nextStatus =
          s.accountStatus === 'Active' ? 'Inactive' : 'Active';
        pushToast({
          variant: 'info',
          title: `Account ${nextStatus.toLowerCase()}`,
          description: `${s.name} (${s.id}) is now ${nextStatus}.`,
        });
        return { ...s, accountStatus: nextStatus };
      })
    );
  };

  const recordAttendanceInternal = (
    studentId: string,
    meal: MealSlotType,
    timeLabel: string,
    overrideAudit?: { reason: string }
  ): { status: 'recorded' | 'duplicate'; existingTime?: string } => {
    const existing = adminAttendanceEntries.find(
      (e) => e.studentId === studentId && e.date === DEMO_TODAY_ISO
    );
    const slotKey =
      meal === 'Breakfast'
        ? 'breakfastAt'
        : meal === 'Lunch'
          ? 'lunchAt'
          : 'dinnerAt';

    if (existing && existing[slotKey]) {
      return { status: 'duplicate', existingTime: existing[slotKey] };
    }

    const todayIso = getActualTodayIso();
    const st = managedStudents.find((s) => s.id === studentId);
    const stPlan = st?.assignedPlanId
      ? messPlans.find((p) => p.id === st.assignedPlanId) ?? null
      : null;
    const activeBilling = st
      ? resolveStudentBillingSnapshot({
          student: st,
          plan: stPlan,
          billingPeriods,
          payments: adminPayments,
          referenceDateIso: todayIso,
        })
      : null;

    if (existing) {
      setAdminAttendanceEntries((prev) =>
        prev.map((e) =>
          e.id === existing.id
            ? {
                ...e,
                [slotKey]: timeLabel,
                ...(overrideAudit
                  ? {
                      auditedOverrideReason: overrideAudit.reason,
                      auditedOverrideByAdminId: PROFILE_ADMIN_ACTOR_ID,
                    }
                  : {}),
              }
            : e
        )
      );
    } else {
      setAdminAttendanceEntries((prev) => [
        {
          id: `ATT-${Date.now()}`,
          studentId,
          date: DEMO_TODAY_ISO,
          billingPeriodId: activeBilling?.currentPeriod?.period.id,
          ...(overrideAudit
            ? {
                auditedOverrideReason: overrideAudit.reason,
                auditedOverrideByAdminId: PROFILE_ADMIN_ACTOR_ID,
              }
            : {}),
          [slotKey]: timeLabel,
        },
        ...prev,
      ]);
    }

    appendActivity(
      overrideAudit
        ? `${meal} attendance audited override`
        : `${meal} attendance recorded`,
      overrideAudit
        ? `${st?.name ?? studentId} (${studentId}) override at ${timeLabel}: ${overrideAudit.reason}`
        : `${st?.name ?? studentId} (${studentId}) checked in at ${timeLabel}.`,
      'attendance'
    );
    pushToast({
      variant: overrideAudit ? 'warning' : 'success',
      title: overrideAudit
        ? `${meal} override recorded (Audited)`
        : `${meal} attendance recorded`,
      description: `${st?.name ?? studentId} · ${timeLabel} (Demo)`,
    });
    return { status: 'recorded' };
  };

  const handleRecordMealAttendance = (
    studentId: string,
    meal: MealSlotType,
    timeLabel: string
  ) => recordAttendanceInternal(studentId, meal, timeLabel);

  const handleAuditedManualOverrideAttendance = (
    studentId: string,
    meal: MealSlotType,
    timeLabel: string,
    reason: string
  ) => recordAttendanceInternal(studentId, meal, timeLabel, { reason });

  const handlePauseMess = (payload: {
    studentId: string;
    pauseEffectiveDate: string;
    expectedResumeDate?: string;
    reason?: string;
    adminNotes?: string;
  }): string | null => {
    const targetSt = managedStudents.find((s) => s.id === payload.studentId);
    if (!targetSt) return 'Student record not found.';
    const stPlan = targetSt.assignedPlanId
      ? messPlans.find((p) => p.id === targetSt.assignedPlanId) ?? null
      : null;
    const todayIso = getActualTodayIso();

    const result = pauseStudentMess({
      student: targetSt,
      plan: stPlan,
      billingPeriods,
      payments: adminPayments,
      pauseEffectiveDate: payload.pauseEffectiveDate,
      expectedResumeDate: payload.expectedResumeDate,
      reason: payload.reason,
      adminNotes: payload.adminNotes,
      adminId: PROFILE_ADMIN_ACTOR_ID,
      adminName: adminProfile.name,
      referenceDateIso: todayIso,
    });

    if (!result.ok) return result.error;

    setManagedStudents((prev) =>
      prev.map((s) => (s.id === targetSt.id ? result.updatedStudent : s))
    );
    setBillingPeriods(result.updatedPeriods);
    setPauseAuditLogs((prev) => [result.auditEntry, ...prev]);

    if (targetSt.id === student.id) {
      setStudent(
        managedToStudentProfile(
          result.updatedStudent,
          profileEditRequests,
          Date.now(),
          messPlans,
          result.updatedPeriods,
          adminPayments,
          todayIso
        )
      );
    }

    appendActivity(
      `Mess paused for ${targetSt.name}`,
      `${targetSt.id} · ${result.auditEntry.remainingBillingDaysAtAction} remaining days frozen from ${formatShortDate(
        payload.pauseEffectiveDate
      )}.`,
      'mess-pause'
    );
    pushToast({
      variant: 'warning',
      title: 'Mess subscription paused',
      description: `${targetSt.name}'s ${result.auditEntry.remainingBillingDaysAtAction} remaining days have been frozen.`,
    });
    return null;
  };

  const handleResumeMess = (payload: {
    studentId: string;
    resumeEffectiveDate: string;
    adminNotes?: string;
  }): string | null => {
    const targetSt = managedStudents.find((s) => s.id === payload.studentId);
    if (!targetSt) return 'Student record not found.';
    const stPlan = targetSt.assignedPlanId
      ? messPlans.find((p) => p.id === targetSt.assignedPlanId) ?? null
      : null;
    const todayIso = getActualTodayIso();

    const result = resumeStudentMess({
      student: targetSt,
      plan: stPlan,
      billingPeriods,
      payments: adminPayments,
      resumeEffectiveDate: payload.resumeEffectiveDate,
      adminNotes: payload.adminNotes,
      adminId: PROFILE_ADMIN_ACTOR_ID,
      adminName: adminProfile.name,
      referenceDateIso: todayIso,
    });

    if (!result.ok) return result.error;

    const nextPayments = result.updatedPayments ?? adminPayments;
    setManagedStudents((prev) =>
      prev.map((s) => (s.id === targetSt.id ? result.updatedStudent : s))
    );
    setBillingPeriods(result.updatedPeriods);
    if (result.updatedPayments) {
      setAdminPayments(result.updatedPayments);
    }
    setPauseAuditLogs((prev) => [result.auditEntry, ...prev]);

    if (targetSt.id === student.id) {
      setStudent(
        managedToStudentProfile(
          result.updatedStudent,
          profileEditRequests,
          Date.now(),
          messPlans,
          result.updatedPeriods,
          nextPayments,
          todayIso
        )
      );
    }

    appendActivity(
      `Mess resumed for ${targetSt.name}`,
      `${targetSt.id} · Resumed ${formatShortDate(
        payload.resumeEffectiveDate
      )} with ${result.auditEntry.remainingBillingDaysAtAction} remaining days; cycle now ends ${formatShortDate(
        result.auditEntry.updatedBillingEndDate ?? result.pausedPeriod.endDate
      )}.`,
      'mess-pause'
    );
    pushToast({
      variant: 'success',
      title: 'Mess subscription resumed',
      description: `${targetSt.name}'s new billing end date is ${formatShortDate(
        result.auditEntry.updatedBillingEndDate ?? result.pausedPeriod.endDate
      )}.`,
    });
    return null;
  };

  const handleUpdatePauseSchedule = (payload: {
    studentId: string;
    newPauseEffectiveDate: string;
    expectedResumeDate?: string;
    reason?: string;
    adminNotes?: string;
  }): string | null => {
    const targetSt = managedStudents.find((s) => s.id === payload.studentId);
    if (!targetSt) return 'Student record not found.';
    const todayIso = getActualTodayIso();

    const result = updateStudentPauseDate({
      student: targetSt,
      billingPeriods,
      newPauseEffectiveDate: payload.newPauseEffectiveDate,
      expectedResumeDate: payload.expectedResumeDate,
      reason: payload.reason,
      adminNotes: payload.adminNotes,
      adminId: PROFILE_ADMIN_ACTOR_ID,
      adminName: adminProfile.name,
    });

    if (!result.ok) return result.error;

    setManagedStudents((prev) =>
      prev.map((s) => (s.id === targetSt.id ? result.updatedStudent : s))
    );
    setPauseAuditLogs((prev) => [result.auditEntry, ...prev]);

    if (targetSt.id === student.id) {
      setStudent(
        managedToStudentProfile(
          result.updatedStudent,
          profileEditRequests,
          Date.now(),
          messPlans,
          billingPeriods,
          adminPayments,
          todayIso
        )
      );
    }

    appendActivity(
      `Pause schedule updated for ${targetSt.name}`,
      `${targetSt.id} · Effective ${formatShortDate(
        payload.newPauseEffectiveDate
      )} (${result.auditEntry.remainingBillingDaysAtAction} days frozen).`,
      'mess-pause'
    );
    pushToast({
      variant: 'info',
      title: 'Pause details updated',
      description: `Recalculated ${result.auditEntry.remainingBillingDaysAtAction} remaining frozen days.`,
    });
    return null;
  };

  const handleSaveAdminMenu = (
    date: string,
    meals: MealSlot[],
    status: 'Draft' | 'Published'
  ) => {
    setAdminMenus((prev) => ({
      ...prev,
      [date]: {
        date,
        status,
        meals: meals.map((m) => ({ ...m, items: [...m.items] })),
        updatedAt: status === 'Published' ? 'Published just now' : 'Draft saved',
      },
    }));
    if (status === 'Published') {
      appendActivity(
        'Meal menu published',
        `Menu for ${date} published and visible in Student Portal.`,
        'menu'
      );
    }
    pushToast({
      variant: 'success',
      title: status === 'Published' ? 'Menu published' : 'Menu draft saved',
      description: `Changes saved for ${date}.`,
    });
  };

  const handleRecordPayment = (payload: {
    studentId: string;
    billingPeriodId: string;
    targetPeriod: BillingPeriod;
    isNewPeriod: boolean;
    amount: number;
    paymentDate: string;
    method: PaymentMethod;
    transactionRef?: string;
    notes?: string;
  }): { ok: boolean; error?: string } => {
    const st = managedStudents.find((s) => s.id === payload.studentId) ?? null;
    const stPlan = st?.assignedPlanId
      ? messPlans.find((p) => p.id === st.assignedPlanId) ?? null
      : null;

    const validation = validateAndPreparePaymentAllocation({
      isAdmin: isAuthenticated && authRole === 'admin',
      student: st,
      plan: stPlan,
      targetPeriod: payload.targetPeriod,
      isNewPeriod: payload.isNewPeriod,
      amount: payload.amount,
      paymentDate: payload.paymentDate,
      method: payload.method,
      transactionRef: payload.transactionRef,
      existingPayments: adminPayments,
      existingPeriods: billingPeriods,
    });

    if (!validation.ok) {
      return { ok: false, error: validation.error };
    }

    const { targetPeriod, shouldPersistNewPeriod, newPeriodStatusAfterPayment } =
      validation;

    if (shouldPersistNewPeriod) {
      setBillingPeriods((prev) =>
        prev.some((p) => p.id === targetPeriod.id) ? prev : [...prev, targetPeriod]
      );
    }

    const receiptRef = `MM-RCP-${9010 + adminPayments.length}`;
    const entry: AdminPaymentEntry = {
      id: `PAY-${Date.now()}`,
      studentId: payload.studentId,
      studentName: st?.name ?? payload.studentId,
      studentHostel: st?.hostel ?? '',
      billingPeriodId: targetPeriod.id,
      billingPeriodLabel: formatBillingPeriodRange(
        targetPeriod.startDate,
        targetPeriod.endDate
      ),
      periodStartDate: targetPeriod.startDate,
      periodEndDate: targetPeriod.endDate,
      amount: payload.amount,
      paymentDate: payload.paymentDate,
      method: payload.method,
      status: newPeriodStatusAfterPayment,
      receiptRef,
      transactionRef: payload.transactionRef,
      planNameSnapshot: targetPeriod.planName,
      monthlyFeeSnapshot: targetPeriod.monthlyFee,
      notes: payload.notes,
    };

    setAdminPayments((prev) => [entry, ...prev]);
    appendActivity(
      'Payment allocated to 30-day cycle',
      `${entry.studentName} (${entry.studentId}) · ₹${payload.amount} (${payload.method}) for ${entry.billingPeriodLabel}.`,
      'payment'
    );
    pushToast({
      variant: 'success',
      title: 'Payment recorded',
      description: `${entry.studentName} · Receipt ${receiptRef}`,
    });

    return { ok: true };
  };

  const handleAdjustBillingSchedule = (payload: {
    studentId: string;
    newServiceStartDate: string;
    newFirstBillingStartDate: string;
    reason: string;
  }): { ok: boolean; error?: string } => {
    if (!isAuthenticated || authRole !== 'admin') {
      return { ok: false, error: 'Admin authorization required.' };
    }
    const targetSt = managedStudents.find((s) => s.id === payload.studentId);
    if (!targetSt) {
      return { ok: false, error: 'Student not found.' };
    }
    const todayIso = getActualTodayIso();
    const updatedSt: ManagedStudent = {
      ...targetSt,
      messServiceStartDate: payload.newServiceStartDate,
      firstBillingCycleStartDate: payload.newFirstBillingStartDate,
    };

    setManagedStudents((prev) =>
      prev.map((s) => (s.id === targetSt.id ? updatedSt : s))
    );

    if (targetSt.id === student.id) {
      setStudent((prev) => ({
        ...prev,
        messServiceStartDate: payload.newServiceStartDate,
        firstBillingCycleStartDate: payload.newFirstBillingStartDate,
      }));
    }

    setBillingPeriods((prev) => {
      // Preserve cycles that already have payment receipts; rebuild open schedule cleanly
      const preservedWithPayments = prev.filter((p) => {
        if (p.studentId !== targetSt.id) return true;
        return adminPayments.some((pay) => pay.billingPeriodId === p.id);
      });
      return materializeAllStudentTimelines(
        [updatedSt],
        messPlans,
        preservedWithPayments,
        todayIso
      );
    });

    const auditEntry: BillingAdjustmentAudit = {
      id: `ADJ-${Date.now()}`,
      studentId: targetSt.id,
      studentName: targetSt.name,
      adminId: PROFILE_ADMIN_ACTOR_ID,
      adminName: adminProfile.name,
      timestamp: new Date().toLocaleString('en-IN'),
      actionType: 'schedule-adjustment',
      previousSchedule: targetSt.firstBillingCycleStartDate
        ? formatShortDate(targetSt.firstBillingCycleStartDate)
        : targetSt.messServiceStartDate
          ? formatShortDate(targetSt.messServiceStartDate)
          : 'Unscheduled',
      newSchedule: formatShortDate(payload.newFirstBillingStartDate),
      reason: payload.reason,
    };

    setBillingAdjustments((prev) => [auditEntry, ...prev]);
    appendActivity(
      'Billing schedule explicitly adjusted',
      `${targetSt.name} (${targetSt.id}) cycle anchor updated to ${formatShortDate(
        payload.newFirstBillingStartDate
      )}.`,
      'billing-adjustment'
    );
    pushToast({
      variant: 'success',
      title: 'Billing schedule adjusted',
      description: `Audit entry logged for ${targetSt.name}.`,
    });
    return { ok: true };
  };

  const handleAddExpense = (payload: Omit<ExpenseRecord, 'id'>) => {
    const newExp: ExpenseRecord = {
      ...payload,
      id: `EXP-2026-${62 + expenses.length}`,
    };
    setExpenses((prev) => [newExp, ...prev]);
    appendActivity(
      'Mess expense recorded',
      `${payload.title} · ₹${payload.amount} (${payload.category}).`,
      'expense'
    );
    pushToast({
      variant: 'success',
      title: 'Expense added',
      description: payload.title,
    });
  };

  const handleUpdateExpense = (
    id: string,
    payload: Omit<ExpenseRecord, 'id'>
  ) => {
    setExpenses((prev) =>
      prev.map((e) => (e.id === id ? { ...payload, id } : e))
    );
    pushToast({ variant: 'success', title: 'Expense updated' });
  };

  const handleDeleteExpense = (id: string) => {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    pushToast({ variant: 'info', title: 'Expense deleted' });
  };

  const handleUpdateComplaintStatus = (
    complaintId: string,
    status: AdminComplaintStatus,
    note?: string
  ) => {
    setAdminComplaints((prev) =>
      prev.map((c) =>
        c.id === complaintId
          ? {
              ...c,
              status,
              resolutionNote: note ?? c.resolutionNote,
            }
          : c
      )
    );
    pushToast({
      variant: 'success',
      title: 'Complaint status updated',
    });
  };

  const handleSaveAnnouncement = (
    payload: Omit<AdminAnnouncementRecord, 'id'>,
    editingId?: string
  ) => {
    if (editingId) {
      setAdminAnnouncements((prev) =>
        prev.map((a) => (a.id === editingId ? { ...payload, id: editingId } : a))
      );
      pushToast({
        variant: 'success',
        title: 'Announcement updated',
      });
      return;
    }

    const newAnn: AdminAnnouncementRecord = {
      ...payload,
      id: `ANN-${String(adminAnnouncements.length + 1).padStart(2, '0')}`,
    };
    setAdminAnnouncements((prev) => [newAnn, ...prev]);
    if (payload.status === 'Published') {
      appendActivity(
        'Announcement published',
        `"${payload.title}" published to Student Portal.`,
        'notice'
      );
    }
    pushToast({
      variant: 'success',
      title:
        payload.status === 'Published'
          ? 'Announcement published'
          : 'Draft saved',
    });
  };

  const handlePublishDraftAnnouncement = (id: string) => {
    const target = adminAnnouncements.find((a) => a.id === id);
    setAdminAnnouncements((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status: 'Published' } : a))
    );
    if (target) {
      appendActivity(
        'Announcement published',
        `"${target.title}" published to Student Portal.`,
        'notice'
      );
    }
    pushToast({
      variant: 'success',
      title: 'Announcement published',
      description: 'Now visible to students in the Student Portal.',
    });
  };

  const handleDeleteAnnouncement = (id: string) => {
    setAdminAnnouncements((prev) => prev.filter((a) => a.id !== id));
    pushToast({ variant: 'info', title: 'Announcement deleted' });
  };

  // ======================================
  // Badges & Titles
  // ======================================
  const unreadStudentAnnouncementsCount = studentAnnouncements.filter(
    (a) => a.isUnread
  ).length;
  const openStudentComplaintsCount = studentComplaints.filter(
    (c) => c.status !== 'Resolved' && c.status !== 'Rejected'
  ).length;

  const pendingAppsCount = applications.filter(
    (a) => a.status === 'Pending'
  ).length;
  const pendingProfileRequestsCount = profileEditRequests.filter(
    (r) => r.status === 'Pending'
  ).length;
  const openAdminComplaintsCount = adminComplaints.filter(
    (c) => c.status === 'Submitted' || c.status === 'In Review'
  ).length;

  const handleApproveProfileEditRequest = (requestId: string) => {
    if (!isAuthenticated || authRole !== 'admin') return;
    const target = profileEditRequests.find((r) => r.id === requestId);
    if (!target || target.status !== 'Pending') return;

    const grantedMs = Date.now();
    const expiresMs = grantedMs + PROFILE_EDIT_WINDOW_MS;
    const permissionStartAt = new Date(grantedMs).toISOString();
    const permissionExpiresAt = new Date(expiresMs).toISOString();
    const digest = computePermissionDigest({
      requestId: target.id,
      studentId: target.studentId,
      adminId: PROFILE_ADMIN_ACTOR_ID,
      permissionStartAt,
      permissionExpiresAt,
    });

    const nextRequests: ProfileEditRequest[] = profileEditRequests.map((r) =>
      r.id === requestId
        ? {
            ...r,
            status: 'Approved',
            adminId: PROFILE_ADMIN_ACTOR_ID,
            adminName: adminProfile.name,
            decidedAt: permissionStartAt,
            permissionStartAt,
            permissionExpiresAt,
            permissionDigest: digest,
          }
        : r
    );

    setNowMs(grantedMs);
    setProfileEditRequests(nextRequests);
    setManagedStudents((prev) =>
      prev.map((s) => syncStudentLockFields(s, nextRequests, grantedMs))
    );
    setPendingAccounts((prev) =>
      prev.map((p) => syncStudentLockFields(p, nextRequests, grantedMs))
    );
    setStudent((prev) => syncStudentLockFields(prev, nextRequests, grantedMs));

    appendActivity(
      'Profile edit permission granted (5 mins)',
      `${target.studentName} (${target.studentId}) unlocked for 5 minutes until ${new Date(
        expiresMs
      ).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}.`,
      'profile-edit'
    );
    pushToast({
      variant: 'success',
      title: 'Profile unlocked for 5 minutes',
      description: `${target.studentName} can update details until ${new Date(
        expiresMs
      ).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}.`,
    });
  };

  const handleRejectProfileEditRequest = (
    requestId: string,
    reason?: string
  ) => {
    if (!isAuthenticated || authRole !== 'admin') return;
    const target = profileEditRequests.find((r) => r.id === requestId);
    if (!target || target.status !== 'Pending') return;

    const decidedAt = new Date().toISOString();
    const nextRequests: ProfileEditRequest[] = profileEditRequests.map((r) =>
      r.id === requestId
        ? {
            ...r,
            status: 'Rejected',
            rejectionReason: reason,
            adminId: PROFILE_ADMIN_ACTOR_ID,
            adminName: adminProfile.name,
            decidedAt,
          }
        : r
    );

    setProfileEditRequests(nextRequests);
    setStudent((prev) =>
      prev.id === target.studentId
        ? { ...prev, editRequestStatus: 'Rejected', profileLocked: true }
        : prev
    );

    appendActivity(
      'Profile edit request rejected',
      `${target.studentName} (${target.studentId}) request ${requestId} rejected.${
        reason ? ` Reason: ${reason}` : ''
      }`,
      'profile-edit'
    );
    pushToast({
      variant: 'info',
      title: 'Profile edit request rejected',
      description: `${target.studentName} has been notified and remains locked.`,
    });
  };

  const getStudentPageTitle = () => {
    if (activeTab === 'home') return 'Student Dashboard';
    if (activeTab === 'meals') return 'Daily Mess Menu';
    if (activeTab === 'plans') return 'Mess Plans';
    if (activeTab === 'attendance') return 'Meal Attendance';
    switch (moreSubScreen) {
      case 'attendance':
        return 'Meal Attendance';
      case 'profile':
        return 'My Profile';
      case 'fees':
        return 'Fees and Payments';
      case 'complaints':
        return 'Complaints & Feedback';
      case 'announcements':
        return 'Announcements';
      case 'settings':
        return 'Account Settings';
      default:
        return 'More & Services';
    }
  };

  const getAdminPageTitle = () => {
    const titles: Record<AdminNavSection, string> = {
      dashboard: 'Admin Dashboard',
      applications: 'Student Applications',
      'profile-requests': 'Profile Edit Requests',
      students: 'Student Directory',
      plans: 'Plan Management',
      scanner: 'Meal Attendance Scanner',
      attendance: 'Attendance Management',
      menu: 'Meal Menu Management',
      fees: 'Fees & Payments',
      expenses: 'Expense Management',
      complaints: 'Complaints & Feedback',
      announcements: 'Announcement Management',
      reports: 'Reports & Analytics',
      settings: 'Admin Settings',
      more: 'Admin Modules',
    };
    return titles[adminSection];
  };

  return (
    <>
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      {/* 1. Unauthenticated Views (Strict Student vs Admin Login Separation) */}
      {!isAuthenticated && authRole === 'student' && (
        <AuthPages
          screen={authScreen}
          onNavigate={setAuthScreen}
          onLoginSuccess={handleStudentLoginSuccess}
          onLoginWithEmail={handleStudentLoginWithEmail}
          pendingStudent={pendingStudent}
          onSubmitRegistration={handleSubmitStudentRegistration}
          onOpenAdminLogin={() => setAuthRole('admin')}
        />
      )}

      {!isAuthenticated && authRole === 'admin' && (
        <Suspense
          fallback={
            <div className="flex min-h-screen items-center justify-center bg-[#F7F7F2] text-sm font-medium text-[#5E6761]">
              Loading Majestic Mess Admin Portal…
            </div>
          }
        >
          <AdminLoginPage
            onAdminLoginSuccess={handleAdminLoginSuccess}
            onSwitchToStudentLogin={() => {
              setAuthRole('student');
              setAuthScreen('login');
            }}
          />
        </Suspense>
      )}

      {/* 2. Authenticated Student Portal */}
      {isAuthenticated && authRole === 'student' && (
        <AppShell
          student={student}
          activeTab={activeTab}
          moreSubScreen={moreSubScreen}
          unreadAnnouncementsCount={unreadStudentAnnouncementsCount}
          pageTitle={getStudentPageTitle()}
          pageSubtitle={student.id}
          onSelectTab={handleSelectTab}
          onSelectMoreSubScreen={(sub) => handleSelectMoreSub(sub, false)}
          onOpenNotifications={() => handleSelectMoreSub('announcements')}
          onRequestLogout={() => setLogoutDialogOpen(true)}
        >
          {activeTab === 'home' && (
            <HomeDashboard
              student={student}
              assignedPlan={studentAssignedPlan}
              billing={studentBilling}
              attendanceMap={studentAttendanceMap}
              selectedDate={homeSelectedDate}
              calendarYear={calendarMonth.year}
              calendarMonthIndex={calendarMonth.monthIndex}
              onSelectDate={handleSelectHomeDate}
              onChangeMonth={handleChangeMonth}
              onOpenQrModal={() => setQrModalOpen(true)}
              onGoToMeals={(date) => {
                if (date) setMealsSelectedDate(date);
                handleSelectTab('meals');
              }}
              onGoToAttendance={() => handleSelectTab('attendance')}
              onGoToFees={() => handleSelectMoreSub('fees', false)}
              onGoToProfile={() => handleSelectMoreSub('profile', false)}
              resolveMenu={resolveStudentMenu}
            />
          )}

          {activeTab === 'meals' && (
            <MealsPage
              selectedDate={mealsSelectedDate}
              mealPreference={student.mealPreference}
              attendanceMap={studentAttendanceMap}
              onSelectDate={setMealsSelectedDate}
              resolveMenu={resolveStudentMenu}
            />
          )}

          {activeTab === 'plans' && (
            <PlansPage plans={messPlans} assignedPlan={studentAssignedPlan} />
          )}

          {activeTab === 'attendance' && (
            <AttendancePage
              year={calendarMonth.year}
              monthIndex={calendarMonth.monthIndex}
              selectedDate={attendanceSelectedDate}
              attendanceMap={studentAttendanceMap}
              onSelectDate={handleSelectAttendanceDate}
              onChangeMonth={handleChangeMonth}
              onResetToCurrentMonth={handleResetToCurrentMonth}
            />
          )}

          {activeTab === 'more' && moreSubScreen === 'hub' && (
            <MoreHubPage
              student={student}
              unreadAnnouncementsCount={unreadStudentAnnouncementsCount}
              openComplaintsCount={openStudentComplaintsCount}
              onNavigate={(sub) => handleSelectMoreSub(sub, false)}
            />
          )}

          {activeTab === 'more' && moreSubScreen === 'attendance' && (
            <AttendancePage
              year={calendarMonth.year}
              monthIndex={calendarMonth.monthIndex}
              selectedDate={attendanceSelectedDate}
              attendanceMap={studentAttendanceMap}
              onSelectDate={handleSelectAttendanceDate}
              onChangeMonth={handleChangeMonth}
              onResetToCurrentMonth={handleResetToCurrentMonth}
              onBack={() => handleSelectMoreSub('hub')}
            />
          )}

          {activeTab === 'more' && moreSubScreen === 'profile' && (
            <ProfilePage
              key={`${student.id}-${profileInitialEdit && studentPermission.canEdit ? 'edit' : 'view'}`}
              student={student}
              assignedPlan={studentAssignedPlan}
              initialEditMode={profileInitialEdit && studentPermission.canEdit}
              permission={studentPermission}
              editRequests={studentProfileEditRequests}
              onBack={() => handleSelectMoreSub('hub')}
              onSubmitEditRequest={handleSubmitProfileEditRequest}
              onUpdateProfile={handleUpdateStudentProfile}
              onRequestLogout={() => setLogoutDialogOpen(true)}
            />
          )}

          {activeTab === 'more' && moreSubScreen === 'fees' && (
            <FeesPage
              assignedPlan={studentAssignedPlan}
              billing={studentBilling}
              officeHours="Mon – Sat · 10:00 AM to 5:00 PM (Mess Accounts Desk)"
              onBack={() => handleSelectMoreSub('hub')}
            />
          )}

          {activeTab === 'more' && moreSubScreen === 'complaints' && (
            <ComplaintsPage
              complaints={studentComplaints}
              onBack={() => handleSelectMoreSub('hub')}
              onSubmitComplaint={handleSubmitComplaint}
            />
          )}

          {activeTab === 'more' && moreSubScreen === 'announcements' && (
            <AnnouncementsPage
              announcements={studentAnnouncements}
              onBack={() => handleSelectMoreSub('hub')}
              onMarkAllRead={handleMarkAllAnnouncementsRead}
            />
          )}

          {activeTab === 'more' && moreSubScreen === 'settings' && (
            <SettingsPage
              prefs={notificationPrefs}
              canEditProfile={studentPermission.canEdit}
              onBack={() => handleSelectMoreSub('hub')}
              onOpenEditProfile={() =>
                handleSelectMoreSub('profile', studentPermission.canEdit)
              }
              onTogglePref={handleToggleNotificationPref}
              onChangePasswordSuccess={() =>
                pushToast({
                  variant: 'success',
                  title: 'Password updated',
                  description: 'Password change simulated in prototype mode.',
                })
              }
              onRequestLogout={() => setLogoutDialogOpen(true)}
            />
          )}
        </AppShell>
      )}

      {/* 3. Authenticated Admin Portal */}
      {isAuthenticated && authRole === 'admin' && (
        <AdminShell
          admin={adminProfile}
          activeSection={adminSection}
          pageTitle={getAdminPageTitle()}
          pendingApplicationsCount={pendingAppsCount}
          pendingProfileRequestsCount={pendingProfileRequestsCount}
          openComplaintsCount={openAdminComplaintsCount}
          onSelectSection={handleSelectAdminSection}
          onRequestLogout={() => setLogoutDialogOpen(true)}
        >
          <Suspense
            fallback={
              <div className="rounded-2xl border border-[#E8EBE5] bg-white p-8 text-center text-sm text-[#5E6761]">
                Loading module…
              </div>
            }
          >
          {adminSection === 'dashboard' && (
            <AdminDashboardPage
              admin={adminProfile}
              students={managedStudents}
              plans={messPlans}
              applications={applications}
              pendingProfileRequestsCount={pendingProfileRequestsCount}
              attendanceEntries={adminAttendanceEntries}
              billingPeriods={billingPeriods}
              payments={adminPayments}
              expenses={expenses}
              todayMenu={adminMenus[DEMO_TODAY_ISO]}
              activities={activities}
              onNavigate={handleSelectAdminSection}
              onQuickAddStudent={() => {
                setOpenAddStudentModal(true);
                handleSelectAdminSection('students');
              }}
              onQuickAddExpense={() => {
                setOpenAddExpenseModal(true);
                handleSelectAdminSection('expenses');
              }}
              onInspectApplication={(app) => {
                setInspectedApplication(app);
                handleSelectAdminSection('applications');
              }}
              onApproveApplication={(
                app,
                assignedPlanId,
                messServiceStartDate,
                firstBillingCycleStartDate
              ) =>
                handleApproveApplication(
                  app.id,
                  assignedPlanId,
                  messServiceStartDate,
                  firstBillingCycleStartDate
                )
              }
              onRejectApplication={(app) => {
                setInspectedApplication(app);
                handleSelectAdminSection('applications');
              }}
              onResumeMess={handleResumeMess}
            />
          )}

          {adminSection === 'applications' && (
            <ApplicationsPage
              applications={applications}
              plans={messPlans}
              initialSelectedApp={inspectedApplication}
              onClearInitialSelected={() => setInspectedApplication(null)}
              onApprove={handleApproveApplication}
              onReject={handleRejectApplication}
            />
          )}

          {adminSection === 'profile-requests' && (
            <AdminProfileRequestsPage
              requests={profileEditRequests}
              nowMs={nowMs}
              onApproveRequest={handleApproveProfileEditRequest}
              onRejectRequest={handleRejectProfileEditRequest}
            />
          )}

          {adminSection === 'students' && (
            <StudentsPage
              students={managedStudents}
              plans={messPlans}
              attendanceEntries={adminAttendanceEntries}
              billingPeriods={billingPeriods}
              payments={adminPayments}
              profileEditRequests={profileEditRequests}
              pauseAuditLogs={pauseAuditLogs}
              nowMs={nowMs}
              openAddModalInitial={openAddStudentModal}
              onClearAddModalInitial={() => setOpenAddStudentModal(false)}
              onAddStudent={handleAddStudent}
              onUpdateStudent={handleUpdateManagedStudent}
              onToggleStatus={handleToggleStudentStatus}
              onPauseMess={handlePauseMess}
              onResumeMess={handleResumeMess}
              onUpdatePauseSchedule={handleUpdatePauseSchedule}
            />
          )}

          {adminSection === 'plans' && (
            <PlanManagementPage
              plans={messPlans}
              students={managedStudents}
              onCreatePlan={handleCreatePlan}
              onUpdatePlan={handleUpdatePlan}
              onTogglePlanStatus={handleTogglePlanStatus}
            />
          )}

          {adminSection === 'scanner' && (
            <AdminScannerPage
              students={managedStudents}
              plans={messPlans}
              attendanceEntries={adminAttendanceEntries}
              billingPeriods={billingPeriods}
              payments={adminPayments}
              onRecordMealAttendance={handleRecordMealAttendance}
              onAuditedManualOverrideAttendance={
                handleAuditedManualOverrideAttendance
              }
            />
          )}

          {adminSection === 'attendance' && (
            <AdminAttendancePage
              students={managedStudents}
              attendanceEntries={adminAttendanceEntries}
            />
          )}

          {adminSection === 'menu' && (
            <MenuManagementPage
              menusByDate={adminMenus}
              onSaveMenu={handleSaveAdminMenu}
            />
          )}

          {adminSection === 'fees' && (
            <AdminFeesPage
              students={managedStudents}
              plans={messPlans}
              billingPeriods={billingPeriods}
              payments={adminPayments}
              billingAdjustments={billingAdjustments}
              onRecordPayment={handleRecordPayment}
              onAdjustBillingSchedule={handleAdjustBillingSchedule}
              onPauseMess={handlePauseMess}
              onResumeMess={handleResumeMess}
            />
          )}

          {adminSection === 'expenses' && (
            <ExpensesPage
              expenses={expenses}
              openAddInitial={openAddExpenseModal}
              onClearAddInitial={() => setOpenAddExpenseModal(false)}
              onAddExpense={handleAddExpense}
              onUpdateExpense={handleUpdateExpense}
              onDeleteExpense={handleDeleteExpense}
            />
          )}

          {adminSection === 'complaints' && (
            <AdminComplaintsPage
              complaints={adminComplaints}
              onUpdateStatus={handleUpdateComplaintStatus}
            />
          )}

          {adminSection === 'announcements' && (
            <AdminAnnouncementsPage
              announcements={adminAnnouncements}
              onSaveAnnouncement={handleSaveAnnouncement}
              onPublishDraft={handlePublishDraftAnnouncement}
              onDeleteAnnouncement={handleDeleteAnnouncement}
            />
          )}

          {adminSection === 'reports' && (
            <ReportsPage
              students={managedStudents}
              plans={messPlans}
              applications={applications}
              attendanceEntries={adminAttendanceEntries}
              billingPeriods={billingPeriods}
              payments={adminPayments}
              expenses={expenses}
              onExportSuccess={(filename) =>
                pushToast({
                  variant: 'success',
                  title: 'CSV report exported',
                  description: `Downloaded ${filename} (demo data).`,
                })
              }
            />
          )}

          {adminSection === 'settings' && (
            <AdminSettingsPage
              admin={adminProfile}
              messConfig={messConfig}
              onUpdateAdminProfile={(updated) => {
                setAdminProfile((prev) => ({ ...prev, ...updated }));
                pushToast({
                  variant: 'success',
                  title: 'Admin profile saved',
                });
              }}
              onUpdateMessConfig={(updated) => {
                setMessConfig(updated);
                pushToast({
                  variant: 'success',
                  title: 'Mess configuration saved',
                });
              }}
              onPasswordUpdated={() =>
                pushToast({
                  variant: 'success',
                  title: 'Admin password updated',
                  description: 'Password change simulated in prototype mode.',
                })
              }
              onRequestLogout={() => setLogoutDialogOpen(true)}
            />
          )}

          {adminSection === 'more' && (
            <AdminMoreHubPage
              admin={adminProfile}
              pendingApplicationsCount={pendingAppsCount}
              pendingProfileRequestsCount={pendingProfileRequestsCount}
              openComplaintsCount={openAdminComplaintsCount}
              onSelectSection={handleSelectAdminSection}
              onRequestLogout={() => setLogoutDialogOpen(true)}
            />
          )}
          </Suspense>
        </AdminShell>
      )}

      {/* Enlarged Student QR Pass Modal */}
      <QrModal
        open={qrModalOpen}
        onClose={() => setQrModalOpen(false)}
        student={student}
        assignedPlan={studentAssignedPlan}
        billing={studentBilling}
      />

      {/* Shared Logout Confirmation Dialog */}
      <ConfirmDialog
        open={logoutDialogOpen}
        onClose={() => setLogoutDialogOpen(false)}
        onConfirm={handleLogoutConfirm}
        title={
          authRole === 'admin'
            ? 'Log out of Majestic Mess Admin?'
            : 'Log out of Majestic Mess?'
        }
        description={
          authRole === 'admin'
            ? 'You will return to the Administrator login screen.'
            : 'You will be returned to the student login screen. Any unsaved form edits will be cleared.'
        }
        confirmLabel="Log out"
        confirmVariant="danger"
      />
    </>
  );
}

export default App;
