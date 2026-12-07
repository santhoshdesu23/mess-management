export type AuthScreen =
  | 'login'
  | 'register'
  | 'pending'
  | 'approved'
  | 'forgot-password';

export type PrimaryTab = 'home' | 'meals' | 'plans' | 'attendance' | 'more';

export type MoreSubScreen =
  | 'hub'
  | 'attendance'
  | 'profile'
  | 'fees'
  | 'complaints'
  | 'announcements'
  | 'settings';

export type MealPreference = 'Vegetarian' | 'Non-Vegetarian' | 'Jain';

export type ProfileLockStatus =
  | 'Locked'
  | 'Edit Permission Active'
  | 'Permission Expired';

export type ProfileEditRequestStatus =
  | 'Pending'
  | 'Approved'
  | 'Rejected'
  | 'Completed'
  | 'Expired';

export type StudentApprovalState = 'Approved' | 'Pending Approval' | 'Rejected';

export interface ProfileEditChangeEntry {
  field: string;
  label: string;
  previousValue: string;
  newValue: string;
}

export interface ProfileEditAuditEntry {
  updatedAt: string;
  changedFields: ProfileEditChangeEntry[];
}

export interface ProfileEditRequest {
  id: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  studentPhone: string;
  studentHostel: string;
  studentRoom: string;
  studentCourseYear: string;
  studentMealPreference: MealPreference;
  studentAvatarUrl: string | null;
  reason: string;
  requestedChangesDescription?: string;
  submittedAt: string;
  status: ProfileEditRequestStatus;
  adminId?: string;
  adminName?: string;
  decidedAt?: string;
  rejectionReason?: string;
  permissionStartAt?: string;
  permissionExpiresAt?: string;
  permissionDigest?: string;
  changedFields?: ProfileEditChangeEntry[];
  profileUpdatedAt?: string;
  updatesLog?: ProfileEditAuditEntry[];
}

export type MessServiceStatus = 'Active' | 'Paused' | 'Not Started' | 'Expired';

export type MessPauseActionType = 'Paused' | 'Resumed' | 'Schedule Updated';

export interface MessPauseAuditEntry {
  id: string;
  studentId: string;
  studentName: string;
  action: MessPauseActionType;
  effectiveDate: string;
  actionTimestamp: string;
  remainingBillingDaysAtAction: number;
  previousBillingEndDate: string | null;
  updatedBillingEndDate: string | null;
  pausedDurationDays?: number;
  reason?: string;
  adminId: string;
  adminName: string;
  adminNotes?: string;
}

export interface StudentProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  hostel: string;
  roomNumber: string;
  courseYear: string;
  mealPreference: MealPreference;
  avatarUrl: string | null;
  assignedPlanId: string | null;
  planName: string;
  messServiceStartDate: string | null;
  firstBillingCycleStartDate: string | null;
  planCycleStart: string;
  planCycleEnd: string;
  nextRenewalDate: string | null;
  daysRemaining: number;
  isMessPaused: boolean;
  pauseEffectiveDate: string | null;
  frozenRemainingDays: number | null;
  pausePreviousCycleEndDate: string | null;
  pauseExpectedResumeDate: string | null;
  pauseReason: string | null;
  pauseAdminNotes: string | null;
  pausedByAdminId: string | null;
  pausedAtTimestamp: string | null;
  qrPayload: string;
  approvalState?: StudentApprovalState;
  profileLocked: boolean;
  editRequestStatus: ProfileEditRequestStatus | 'None';
  editPermissionGrantedAt: string | null;
  editPermissionExpiresAt: string | null;
  lastProfileUpdatedAt: string | null;
}

export type MealSlotType = 'Breakfast' | 'Lunch' | 'Dinner';

export interface MealSlot {
  type: MealSlotType;
  title: string;
  timing: string;
  items: string[];
  highlightNote?: string;
}

export type DayMenuStatus = 'available' | 'unpublished' | 'no-menu';

export interface DayMenu {
  date: string; // YYYY-MM-DD
  status: DayMenuStatus;
  statusNote?: string;
  meals: MealSlot[];
}

export type AttendanceDayStatus = 'attended' | 'unrecorded';

export interface MealAttendanceEntry {
  slot: MealSlotType;
  recorded: boolean;
  scannedAt?: string;
}

export interface AttendanceRecord {
  date: string; // YYYY-MM-DD
  status: AttendanceDayStatus;
  meals?: MealAttendanceEntry[];
}

export type PaymentMethod = 'UPI' | 'Cash';
export type PaymentStatus = 'Paid' | 'Pending' | 'Partial' | 'Overdue';

export type BillingPeriodSource = 'initial' | 'renewal' | 'adjustment';

export interface BillingPeriod {
  id: string;
  studentId: string;
  cycleNumber: number;
  planId: string;
  planName: string;
  monthlyFee: number;
  startDate: string; // YYYY-MM-DD (inclusive)
  endDate: string; // YYYY-MM-DD (startDate + 29 days = 30 days inclusive, plus paused extensions)
  originalEndDate?: string;
  pausedDaysTotal?: number;
  dueDate: string; // YYYY-MM-DD
  createdAt: string;
  source: BillingPeriodSource;
  adjustmentNote?: string;
}

export interface BillingAdjustmentAudit {
  id: string;
  studentId: string;
  studentName: string;
  adminId: string;
  adminName: string;
  timestamp: string;
  actionType: 'service-start-change' | 'schedule-adjustment';
  previousSchedule: string;
  newSchedule: string;
  reason: string;
}

export interface FeeSummary {
  monthlyFixedFee: number;
  assignedPlanName: string | null;
  hasAssignedPlan: boolean;
  messServiceStartDate: string | null;
  currentBillingPeriodId: string | null;
  billingPeriodRange: string;
  periodStartDate: string | null;
  periodEndDate: string | null;
  nextRenewalDate: string | null;
  daysRemaining: number;
  amountPaid: number;
  amountDue: number;
  dueDate: string | null;
  paymentStatus: PaymentStatus | 'Scheduled' | 'No Plan';
  officeHours: string;
}

export interface PaymentRecord {
  id: string;
  billingPeriodId: string;
  billingPeriodLabel: string;
  periodStartDate: string;
  periodEndDate: string;
  amount: number;
  paymentDate: string;
  method: PaymentMethod;
  status: PaymentStatus;
  receiptRef: string;
  transactionRef?: string;
  planNameSnapshot?: string;
  monthlyFeeSnapshot?: number;
  notes?: string;
}

export type ComplaintCategory =
  | 'Food Quality'
  | 'Hygiene & Cleanliness'
  | 'Menu Suggestion'
  | 'Mess Timing / Service'
  | 'QR / Attendance Issue'
  | 'Other';

export type ComplaintStatus = 'Submitted' | 'In Review' | 'Resolved' | 'Rejected';

export interface ComplaintItem {
  id: string;
  category: ComplaintCategory;
  subject: string;
  description: string;
  submittedDate: string;
  status: ComplaintStatus;
  resolutionNote?: string;
}

export type AnnouncementCategory =
  | 'Menu Update'
  | 'Schedule'
  | 'Billing Notice'
  | 'General';

export interface AnnouncementItem {
  id: string;
  title: string;
  description: string;
  publishedDate: string;
  category: AnnouncementCategory;
  isUnread?: boolean;
  pinned?: boolean;
}

export interface NotificationPrefs {
  menuUpdates: boolean;
  announcements: boolean;
  feeReminders: boolean;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'info' | 'warning' | 'error';
}

/* ================================
 * STEP 2 — ADMIN PORTAL TYPES
 * ================================ */

export type AuthRole = 'student' | 'admin';

export type MealPlanMealKey = 'breakfast' | 'lunch' | 'dinner';

export interface MessPlan {
  id: string;
  name: string;
  description?: string;
  monthlyPrice: number;
  billingDuration: 'Monthly';
  includedMeals: MealPlanMealKey[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type AdminNavSection =
  | 'dashboard'
  | 'applications'
  | 'profile-requests'
  | 'students'
  | 'plans'
  | 'scanner'
  | 'attendance'
  | 'menu'
  | 'fees'
  | 'expenses'
  | 'complaints'
  | 'announcements'
  | 'reports'
  | 'settings'
  | 'more';

export interface AdminProfile {
  name: string;
  roleTitle: string;
  email: string;
  phone: string;
  avatarUrl: string | null;
}

export interface MessConfiguration {
  messName: string;
  monthlyFee: number;
  breakfastTiming: string;
  lunchTiming: string;
  dinnerTiming: string;
  qrGraceMinutes: number;
}

export type ApplicationStatus = 'Pending' | 'Approved' | 'Rejected';

export interface StudentApplication {
  id: string;
  name: string;
  email: string;
  phone: string;
  hostel: string;
  roomNumber: string;
  courseYear: string;
  mealPreference: MealPreference;
  avatarUrl: string | null;
  submittedDate: string;
  status: ApplicationStatus;
  assignedStudentId?: string;
  assignedPlanId?: string | null;
  messServiceStartDate?: string;
  firstBillingCycleStartDate?: string;
  rejectionReason?: string;
}

export type StudentAccountStatus = 'Active' | 'Inactive';

export interface ManagedStudent {
  id: string;
  name: string;
  email: string;
  phone: string;
  hostel: string;
  roomNumber: string;
  courseYear: string;
  mealPreference: MealPreference;
  avatarUrl: string | null;
  assignedPlanId: string | null;
  planName: string;
  joinedDate: string;
  messServiceStartDate: string | null;
  firstBillingCycleStartDate: string | null;
  accountStatus: StudentAccountStatus;
  isMessPaused: boolean;
  pauseEffectiveDate: string | null;
  frozenRemainingDays: number | null;
  pausePreviousCycleEndDate: string | null;
  pauseExpectedResumeDate: string | null;
  pauseReason: string | null;
  pauseAdminNotes: string | null;
  pausedByAdminId: string | null;
  pausedAtTimestamp: string | null;
  qrPayload: string;
  profileLocked: boolean;
  editPermissionGrantedAt: string | null;
  editPermissionExpiresAt: string | null;
  lastProfileUpdatedAt: string | null;
}

export interface AdminAttendanceEntry {
  id: string;
  studentId: string;
  date: string; // YYYY-MM-DD
  billingPeriodId?: string;
  auditedOverrideReason?: string;
  auditedOverrideByAdminId?: string;
  breakfastAt?: string;
  lunchAt?: string;
  dinnerAt?: string;
}

export type AdminMenuState = 'Published' | 'Draft' | 'Not Published';

export interface AdminManagedMenu {
  date: string;
  status: AdminMenuState;
  meals: MealSlot[];
  updatedAt?: string;
}

export interface AdminPaymentEntry extends PaymentRecord {
  studentId: string;
  studentName: string;
  studentHostel: string;
}

export type ExpenseCategory =
  | 'Groceries'
  | 'Vegetables'
  | 'Dairy'
  | 'Cooking Gas'
  | 'Transportation'
  | 'Cleaning'
  | 'Maintenance'
  | 'Other';

export type ExpensePaymentMethod = 'Cash' | 'UPI' | 'Bank Transfer';

export interface ExpenseRecord {
  id: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  date: string;
  paymentMethod: ExpensePaymentMethod;
  notes?: string;
}

export type AdminComplaintStatus = 'Submitted' | 'In Review' | 'Resolved' | 'Rejected';

export interface AdminComplaintEntry {
  id: string;
  studentId: string;
  studentName: string;
  studentHostel: string;
  category: ComplaintCategory;
  subject: string;
  description: string;
  submittedDate: string;
  status: AdminComplaintStatus;
  resolutionNote?: string;
}

export type AdminAnnouncementCategory =
  | 'General'
  | 'Menu Update'
  | 'Holiday'
  | 'Important Notice'
  | 'Payment Reminder'
  | 'Schedule'
  | 'Billing Notice';

export type AnnouncementPublishStatus = 'Published' | 'Draft';

export interface AdminAnnouncementRecord {
  id: string;
  title: string;
  category: AdminAnnouncementCategory;
  description: string;
  publishedDate: string;
  status: AnnouncementPublishStatus;
  pinned?: boolean;
}

export interface ActivityLogItem {
  id: string;
  title: string;
  detail: string;
  timestampLabel: string;
  category:
    | 'registration'
    | 'attendance'
    | 'payment'
    | 'billing-adjustment'
    | 'mess-pause'
    | 'menu'
    | 'expense'
    | 'notice'
    | 'profile-edit';
}

