import type {
  AdminPaymentEntry,
  AuthRole,
  AuthScreen,
  BillingAdjustmentAudit,
  BillingPeriod,
  ManagedStudent,
  MealPreference,
  MessPauseAuditEntry,
  MessPlan,
  ProfileEditChangeEntry,
  ProfileEditRequest,
  ProfileLockStatus,
  StudentApplication,
  StudentProfile,
} from '../types';

export const PROFILE_EDIT_WINDOW_MS = 5 * 60 * 1000; // Strictly 5 minutes (300,000 ms)
export const PROFILE_ADMIN_ACTOR_ID = 'ADMIN-001';
export const PORTAL_STORAGE_KEY = 'majestic_mess_state_v3';

// Simulated server integrity secret for prototype tamper detection.
// Production deployments must validate and sign permissions server-side using server clock.
const INTEGRITY_PEPPER = 'MM_LOCK_V1_AUTHORITATIVE_2026';

export const ALLOWED_STUDENT_EDIT_FIELDS = [
  'name',
  'email',
  'phone',
  'hostel',
  'roomNumber',
  'courseYear',
  'mealPreference',
  'avatarUrl',
] as const;

export type AllowedStudentEditField = (typeof ALLOWED_STUDENT_EDIT_FIELDS)[number];

const FIELD_LABELS: Record<AllowedStudentEditField, string> = {
  name: 'Full Name',
  email: 'Email Address',
  phone: 'Phone Number',
  hostel: 'Hostel',
  roomNumber: 'Room Number',
  courseYear: 'Course & Year',
  mealPreference: 'Meal Preference',
  avatarUrl: 'Profile Photo',
};

export interface StudentEditablePayload {
  name: string;
  email: string;
  phone: string;
  hostel: string;
  roomNumber: string;
  courseYear: string;
  mealPreference: MealPreference;
  avatarUrl: string | null;
}

export function computePermissionDigest(params: {
  requestId: string;
  studentId: string;
  adminId: string;
  permissionStartAt: string;
  permissionExpiresAt: string;
}): string {
  const raw = [
    params.requestId,
    params.studentId,
    params.adminId,
    params.permissionStartAt,
    params.permissionExpiresAt,
    INTEGRITY_PEPPER,
  ].join('|');

  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + (i << 1);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0)
    .toString(16)
    .padStart(8, '0')}`;
}

export function isRequestWindowIntegrityValid(req: ProfileEditRequest): boolean {
  if (
    req.status !== 'Approved' ||
    !req.adminId ||
    !req.permissionStartAt ||
    !req.permissionExpiresAt ||
    !req.permissionDigest
  ) {
    return false;
  }

  const startMs = Date.parse(req.permissionStartAt);
  const expiresMs = Date.parse(req.permissionExpiresAt);
  if (!Number.isFinite(startMs) || !Number.isFinite(expiresMs)) {
    return false;
  }

  // Strictly enforce exact 5-minute ceiling
  if (expiresMs - startMs !== PROFILE_EDIT_WINDOW_MS) {
    return false;
  }

  const expectedDigest = computePermissionDigest({
    requestId: req.id,
    studentId: req.studentId,
    adminId: req.adminId,
    permissionStartAt: req.permissionStartAt,
    permissionExpiresAt: req.permissionExpiresAt,
  });

  return req.permissionDigest === expectedDigest;
}

export function isApprovedWindowActive(
  req: ProfileEditRequest,
  nowMs: number = Date.now()
): boolean {
  if (!isRequestWindowIntegrityValid(req)) return false;
  const startMs = Date.parse(req.permissionStartAt!);
  const expiresMs = Date.parse(req.permissionExpiresAt!);
  return nowMs >= startMs && nowMs < expiresMs;
}

export interface ResolvedStudentPermission {
  lockStatus: ProfileLockStatus;
  canEdit: boolean;
  activeRequest: ProfileEditRequest | null;
  pendingRequest: ProfileEditRequest | null;
  latestRejectedRequest: ProfileEditRequest | null;
  latestFinishedWindowRequest: ProfileEditRequest | null;
  remainingMs: number;
  grantedAt: string | null;
  expiresAt: string | null;
  latestRequestStatus: ProfileEditRequest['status'] | 'None';
}

function getRequestSortMs(req: ProfileEditRequest): number {
  return Date.parse(req.decidedAt ?? req.permissionExpiresAt ?? req.submittedAt) || 0;
}

export function resolveStudentPermission(
  studentId: string,
  requests: ProfileEditRequest[],
  nowMs: number = Date.now()
): ResolvedStudentPermission {
  const mine = requests
    .filter((r) => r.studentId === studentId)
    .sort((a, b) => getRequestSortMs(b) - getRequestSortMs(a));

  const latestRequestStatus = mine[0]?.status ?? 'None';

  const activeRequest =
    mine.find((r) => isApprovedWindowActive(r, nowMs)) ?? null;

  if (activeRequest && activeRequest.permissionExpiresAt) {
    const expiresMs = Date.parse(activeRequest.permissionExpiresAt);
    return {
      lockStatus: 'Edit Permission Active',
      canEdit: true,
      activeRequest,
      pendingRequest: null,
      latestRejectedRequest: null,
      latestFinishedWindowRequest: null,
      remainingMs: Math.max(0, expiresMs - nowMs),
      grantedAt: activeRequest.permissionStartAt ?? null,
      expiresAt: activeRequest.permissionExpiresAt,
      latestRequestStatus: 'Approved',
    };
  }

  const pendingRequest = mine.find((r) => r.status === 'Pending') ?? null;
  if (pendingRequest) {
    return {
      lockStatus: 'Locked',
      canEdit: false,
      activeRequest: null,
      pendingRequest,
      latestRejectedRequest: null,
      latestFinishedWindowRequest: null,
      remainingMs: 0,
      grantedAt: null,
      expiresAt: null,
      latestRequestStatus: 'Pending',
    };
  }

  const latest = mine[0] ?? null;

  // Check if the most recent finalized request ended from an expired/completed permission window
  const isFinishedWindow =
    latest &&
    (latest.status === 'Expired' ||
      latest.status === 'Completed' ||
      (latest.status === 'Approved' &&
        (!isRequestWindowIntegrityValid(latest) ||
          nowMs >= (Date.parse(latest.permissionExpiresAt ?? '') || 0))));

  if (isFinishedWindow && latest) {
    return {
      lockStatus: 'Permission Expired',
      canEdit: false,
      activeRequest: null,
      pendingRequest: null,
      latestRejectedRequest: null,
      latestFinishedWindowRequest: latest,
      remainingMs: 0,
      grantedAt: latest.permissionStartAt ?? null,
      expiresAt: latest.permissionExpiresAt ?? null,
      latestRequestStatus:
        latest.status === 'Approved'
          ? (latest.updatesLog?.length ?? 0) > 0
            ? 'Completed'
            : 'Expired'
          : latest.status,
    };
  }

  const latestRejectedRequest =
    latest && latest.status === 'Rejected' ? latest : null;

  return {
    lockStatus: 'Locked',
    canEdit: false,
    activeRequest: null,
    pendingRequest: null,
    latestRejectedRequest,
    latestFinishedWindowRequest: null,
    remainingMs: 0,
    grantedAt: null,
    expiresAt: null,
    latestRequestStatus,
  };
}

export function reconcileExpiredPermissions(
  requests: ProfileEditRequest[],
  nowMs: number = Date.now()
): { requests: ProfileEditRequest[]; expiredAny: boolean } {
  let expiredAny = false;
  const next = requests.map((req) => {
    if (req.status !== 'Approved') return req;

    const valid = isRequestWindowIntegrityValid(req);
    const expiresMs = Date.parse(req.permissionExpiresAt ?? '');
    if (!valid || !Number.isFinite(expiresMs) || nowMs >= expiresMs) {
      expiredAny = true;
      const hadSavedChanges =
        (req.updatesLog?.length ?? 0) > 0 || (req.changedFields?.length ?? 0) > 0;
      return {
        ...req,
        status: hadSavedChanges ? ('Completed' as const) : ('Expired' as const),
      };
    }
    return req;
  });

  return { requests: next, expiredAny };
}

export function syncStudentLockFields<
  T extends Pick<
    ManagedStudent | StudentProfile,
    | 'id'
    | 'profileLocked'
    | 'editPermissionGrantedAt'
    | 'editPermissionExpiresAt'
  >
>(student: T, requests: ProfileEditRequest[], nowMs: number = Date.now()): T {
  const resolved = resolveStudentPermission(student.id, requests, nowMs);
  return {
    ...student,
    profileLocked: !resolved.canEdit,
    editPermissionGrantedAt: resolved.canEdit ? resolved.grantedAt : null,
    editPermissionExpiresAt: resolved.canEdit ? resolved.expiresAt : null,
  };
}

export type ProfileUpdateValidationResult =
  | {
      allowed: true;
      activeRequestId: string;
      sanitizedUpdate: StudentEditablePayload;
      changes: ProfileEditChangeEntry[];
      updatedAtIso: string;
    }
  | {
      allowed: false;
      code: 'UNAUTHORIZED_ROLE' | 'NO_PERMISSION' | 'PERMISSION_EXPIRED';
      message: string;
    };

export function validateAndPrepareProfileUpdate(params: {
  isAuthenticated: boolean;
  authRole: AuthRole;
  currentStudent: StudentProfile;
  candidatePayload: Partial<StudentEditablePayload> & Record<string, unknown>;
  requests: ProfileEditRequest[];
  nowMs?: number;
}): ProfileUpdateValidationResult {
  const nowMs = params.nowMs ?? Date.now();

  if (!params.isAuthenticated || params.authRole !== 'student') {
    return {
      allowed: false,
      code: 'UNAUTHORIZED_ROLE',
      message: 'Only the authenticated student may submit profile edits.',
    };
  }

  const mine = params.requests
    .filter((r) => r.studentId === params.currentStudent.id)
    .sort((a, b) => getRequestSortMs(b) - getRequestSortMs(a));

  const latestApproved = mine.find((r) => r.status === 'Approved') ?? null;

  if (!latestApproved) {
    // Also inspect if an approved window just ended
    const recentlyExpired = mine.find(
      (r) =>
        (r.status === 'Expired' || r.status === 'Completed') &&
        r.permissionExpiresAt &&
        nowMs >= Date.parse(r.permissionExpiresAt)
    );
    if (recentlyExpired) {
      return {
        allowed: false,
        code: 'PERMISSION_EXPIRED',
        message:
          'Editing time expired. Your profile has been locked automatically — submit a new request to the administrator.',
      };
    }
    return {
      allowed: false,
      code: 'NO_PERMISSION',
      message:
        'Your profile is locked. Admin permission is required before updating details or uploading a photo.',
    };
  }

  if (!isApprovedWindowActive(latestApproved, nowMs)) {
    return {
      allowed: false,
      code: 'PERMISSION_EXPIRED',
      message:
        'Editing time expired. Your profile has been locked automatically and this update was rejected.',
    };
  }

  const sanitizedUpdate: StudentEditablePayload = {
    name:
      typeof params.candidatePayload.name === 'string'
        ? params.candidatePayload.name.trim()
        : params.currentStudent.name,
    email:
      typeof params.candidatePayload.email === 'string'
        ? params.candidatePayload.email.trim()
        : params.currentStudent.email,
    phone:
      typeof params.candidatePayload.phone === 'string'
        ? params.candidatePayload.phone.trim()
        : params.currentStudent.phone,
    hostel:
      typeof params.candidatePayload.hostel === 'string'
        ? params.candidatePayload.hostel.trim()
        : params.currentStudent.hostel,
    roomNumber:
      typeof params.candidatePayload.roomNumber === 'string'
        ? params.candidatePayload.roomNumber.trim()
        : params.currentStudent.roomNumber,
    courseYear:
      typeof params.candidatePayload.courseYear === 'string'
        ? params.candidatePayload.courseYear.trim()
        : params.currentStudent.courseYear,
    mealPreference:
      params.candidatePayload.mealPreference === 'Vegetarian' ||
      params.candidatePayload.mealPreference === 'Non-Vegetarian' ||
      params.candidatePayload.mealPreference === 'Jain'
        ? params.candidatePayload.mealPreference
        : params.currentStudent.mealPreference,
    avatarUrl:
      params.candidatePayload.avatarUrl === null ||
      typeof params.candidatePayload.avatarUrl === 'string'
        ? params.candidatePayload.avatarUrl
        : params.currentStudent.avatarUrl,
  };

  const changes: ProfileEditChangeEntry[] = [];
  ALLOWED_STUDENT_EDIT_FIELDS.forEach((field) => {
    const prevRaw = params.currentStudent[field];
    const nextRaw = sanitizedUpdate[field];

    if (field === 'avatarUrl') {
      if (prevRaw !== nextRaw) {
        changes.push({
          field,
          label: FIELD_LABELS[field],
          previousValue: prevRaw ? 'Previous photo' : 'No photo',
          newValue: nextRaw ? 'Updated photo uploaded' : 'Photo removed',
        });
      }
      return;
    }

    const prevStr = String(prevRaw ?? '').trim();
    const nextStr = String(nextRaw ?? '').trim();
    if (prevStr !== nextStr) {
      changes.push({
        field,
        label: FIELD_LABELS[field],
        previousValue: prevStr || '—',
        newValue: nextStr || '—',
      });
    }
  });

  return {
    allowed: true,
    activeRequestId: latestApproved.id,
    sanitizedUpdate,
    changes,
    updatedAtIso: new Date(nowMs).toISOString(),
  };
}

export function formatCountdownMmSs(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatTimestampDateTime(isoTimestamp?: string | null): string {
  if (!isoTimestamp) return '—';
  const parsed = new Date(isoTimestamp);
  if (Number.isNaN(parsed.getTime())) return isoTimestamp;
  return parsed.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatTimestampTimeOnly(isoTimestamp?: string | null): string {
  if (!isoTimestamp) return '—';
  const parsed = new Date(isoTimestamp);
  if (Number.isNaN(parsed.getTime())) return isoTimestamp;
  return parsed.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export interface PersistedPortalState {
  version: 3;
  isAuthenticated: boolean;
  authRole: AuthRole;
  authScreen: AuthScreen;
  activeStudentId: string | null;
  pendingStudent: Partial<StudentProfile> | null;
  pendingAccounts: StudentProfile[];
  managedStudents: ManagedStudent[];
  applications: StudentApplication[];
  messPlans: MessPlan[];
  profileEditRequests: ProfileEditRequest[];
  billingPeriods: BillingPeriod[];
  payments: AdminPaymentEntry[];
  billingAdjustments: BillingAdjustmentAudit[];
  pauseAuditLogs: MessPauseAuditEntry[];
  /** Historical read-only archive preserving any pre-existing leave records in local storage without activating leave UI/calculations */
  legacyArchivedLeaves?: unknown[];
}

export function loadPersistedPortalState(): PersistedPortalState | null {
  try {
    const raw = window.localStorage.getItem(PORTAL_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedPortalState> & {
      adminLeaves?: unknown;
      leaves?: unknown;
    };
    if (!parsed || parsed.version !== 3) return null;
    if (
      !Array.isArray(parsed.managedStudents) ||
      !Array.isArray(parsed.applications) ||
      !Array.isArray(parsed.messPlans) ||
      !Array.isArray(parsed.profileEditRequests) ||
      !Array.isArray(parsed.billingPeriods) ||
      !Array.isArray(parsed.payments)
    ) {
      return null;
    }

    const legacyLeaves = Array.isArray(parsed.legacyArchivedLeaves)
      ? parsed.legacyArchivedLeaves
      : Array.isArray(parsed.adminLeaves)
        ? parsed.adminLeaves
        : Array.isArray(parsed.leaves)
          ? parsed.leaves
          : undefined;

    return {
      version: 3,
      isAuthenticated: Boolean(parsed.isAuthenticated),
      authRole: parsed.authRole === 'admin' ? 'admin' : 'student',
      authScreen: parsed.authScreen ?? 'login',
      activeStudentId:
        typeof parsed.activeStudentId === 'string'
          ? parsed.activeStudentId
          : null,
      pendingStudent: parsed.pendingStudent ?? null,
      pendingAccounts: Array.isArray(parsed.pendingAccounts)
        ? parsed.pendingAccounts
        : [],
      managedStudents: parsed.managedStudents,
      applications: parsed.applications,
      messPlans: parsed.messPlans,
      profileEditRequests: parsed.profileEditRequests,
      billingPeriods: parsed.billingPeriods,
      payments: parsed.payments,
      billingAdjustments: Array.isArray(parsed.billingAdjustments)
        ? parsed.billingAdjustments
        : [],
      pauseAuditLogs: Array.isArray(parsed.pauseAuditLogs)
        ? parsed.pauseAuditLogs
        : [],
      ...(legacyLeaves ? { legacyArchivedLeaves: legacyLeaves } : {}),
    };
  } catch {
    return null;
  }
}

export function savePersistedPortalState(state: PersistedPortalState): void {
  try {
    window.localStorage.setItem(PORTAL_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in prototype mode
  }
}
