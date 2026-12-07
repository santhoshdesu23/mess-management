import type {
  AnnouncementItem,
  AttendanceRecord,
  ComplaintItem,
  DayMenu,
  FeeSummary,
  MealSlot,
  NotificationPrefs,
  PaymentRecord,
  StudentProfile,
} from '../types';
import {
  addDays,
  DEMO_TODAY_ISO,
  getActualTodayIso,
} from '../lib/dateUtils';
import {
  calculateCycleEndDate,
  calculateNextCycleStartDate,
  formatBillingPeriodRange,
} from '../lib/billingUtils';
import { buildStudentQrPayload } from '../lib/qrPayload';

const TODAY_ISO = getActualTodayIso();
const DEMO_SERVICE_START = addDays(TODAY_ISO, -31);
const DEMO_CYCLE2_START = calculateNextCycleStartDate(
  calculateCycleEndDate(DEMO_SERVICE_START)
);
const DEMO_CYCLE2_END = calculateCycleEndDate(DEMO_CYCLE2_START);

export const DEMO_STUDENT_PROFILE: StudentProfile = {
  id: 'MM2026001',
  name: 'Alex Johnson',
  email: 'alex.johnson@hostel.edu',
  phone: '+91 98765 43210',
  hostel: 'Block B',
  roomNumber: 'Room 214',
  courseYear: 'B.Tech CSE · 3rd Year',
  mealPreference: 'Vegetarian',
  avatarUrl: null,
  assignedPlanId: 'PLAN-FULL',
  planName: 'Full Meal Plan',
  messServiceStartDate: DEMO_SERVICE_START,
  firstBillingCycleStartDate: DEMO_SERVICE_START,
  planCycleStart: DEMO_CYCLE2_START,
  planCycleEnd: DEMO_CYCLE2_END,
  nextRenewalDate: calculateNextCycleStartDate(DEMO_CYCLE2_END),
  daysRemaining: 29,
  isMessPaused: false,
  pauseEffectiveDate: null,
  frozenRemainingDays: null,
  pausePreviousCycleEndDate: null,
  pauseExpectedResumeDate: null,
  pauseReason: null,
  pauseAdminNotes: null,
  pausedByAdminId: null,
  pausedAtTimestamp: null,
  qrPayload: buildStudentQrPayload('MM2026001'),
  approvalState: 'Approved',
  profileLocked: true,
  editRequestStatus: 'None',
  editPermissionGrantedAt: null,
  editPermissionExpiresAt: null,
  lastProfileUpdatedAt: null,
};

const WEEKLY_MEAL_TEMPLATES: Record<number, MealSlot[]> = {
  // Sunday
  0: [
    {
      type: 'Breakfast',
      title: 'Breakfast',
      timing: '7:30 AM – 9:30 AM',
      items: ['Idli', 'Sambar', 'Coconut Chutney', 'Masala Tea / Milk'],
      highlightNote: 'South Indian Sunday Special',
    },
    {
      type: 'Lunch',
      title: 'Lunch',
      timing: '12:30 PM – 2:30 PM',
      items: ['Rice', 'Dal', 'Vegetable Curry', 'Curd', 'Chapati', 'Roasted Papad'],
    },
    {
      type: 'Dinner',
      title: 'Dinner',
      timing: '7:30 PM – 9:30 PM',
      items: ['Chapati', 'Paneer Curry', 'Salad', 'Jeera Rice', 'Gulab Jamun'],
      highlightNote: 'Sunday Sweet Special',
    },
  ],
  // Monday
  1: [
    {
      type: 'Breakfast',
      title: 'Breakfast',
      timing: '7:30 AM – 9:30 AM',
      items: ['Kanda Poha', 'Sev & Lemon', 'Boiled Sprouts', 'Ginger Tea / Coffee'],
    },
    {
      type: 'Lunch',
      title: 'Lunch',
      timing: '12:30 PM – 2:30 PM',
      items: ['Steamed Rice', 'Rajma Masala', 'Aloo Gobhi', 'Phulka Roti', 'Buttermilk'],
    },
    {
      type: 'Dinner',
      title: 'Dinner',
      timing: '7:30 PM – 9:30 PM',
      items: ['Tawa Chapati', 'Dal Tadka', 'Bhindi Fry', 'Green Salad'],
    },
  ],
  // Tuesday
  2: [
    {
      type: 'Breakfast',
      title: 'Breakfast',
      timing: '7:30 AM – 9:30 AM',
      items: ['Aloo Paratha', 'Fresh Curd', 'Mango Pickle', 'Masala Tea'],
    },
    {
      type: 'Lunch',
      title: 'Lunch',
      timing: '12:30 PM – 2:30 PM',
      items: ['Jeera Rice', 'Kadi Pakora', 'Mix Veg Sabzi', 'Chapati', 'Fryums'],
    },
    {
      type: 'Dinner',
      title: 'Dinner',
      timing: '7:30 PM – 9:30 PM',
      items: ['Chapati', 'Matar Paneer', 'Moong Dal', 'Onion Salad'],
    },
  ],
  // Wednesday
  3: [
    {
      type: 'Breakfast',
      title: 'Breakfast',
      timing: '7:30 AM – 9:30 AM',
      items: ['Masala Dosa', 'Sambar', 'Tomato Chutney', 'Filter Coffee / Milk'],
    },
    {
      type: 'Lunch',
      title: 'Lunch',
      timing: '12:30 PM – 2:30 PM',
      items: ['Steamed Rice', 'Chana Dal', 'Cabbage Peas', 'Chapati', 'Fresh Curd'],
    },
    {
      type: 'Dinner',
      title: 'Dinner',
      timing: '7:30 PM – 9:30 PM',
      items: ['Veg Pulao', 'Raita', 'Palak Paneer', 'Phulka Roti', 'Fruit Custard'],
      highlightNote: 'Midweek Dessert',
    },
  ],
  // Thursday
  4: [
    {
      type: 'Breakfast',
      title: 'Breakfast',
      timing: '7:30 AM – 9:30 AM',
      items: ['Vegetable Upma', 'Medu Vada', 'Coconut Chutney', 'Tea / Milk'],
    },
    {
      type: 'Lunch',
      title: 'Lunch',
      timing: '12:30 PM – 2:30 PM',
      items: ['Rice', 'Toor Dal Fry', 'Baingan Bharta', 'Chapati', 'Cucumber Salad'],
    },
    {
      type: 'Dinner',
      title: 'Dinner',
      timing: '7:30 PM – 9:30 PM',
      items: ['Chapati', 'Chole Masala', 'Steamed Rice', 'Pickle & Onions'],
    },
  ],
  // Friday
  5: [
    {
      type: 'Breakfast',
      title: 'Breakfast',
      timing: '7:30 AM – 9:30 AM',
      items: ['Bread Omelette / Paneer Sandwich', 'Cornflakes & Milk', 'Banana', 'Tea'],
    },
    {
      type: 'Lunch',
      title: 'Lunch',
      timing: '12:30 PM – 2:30 PM',
      items: ['Veg Biryani', 'Burani Raita', 'Mirchi Ka Salan', 'Moong Dal', 'Papad'],
      highlightNote: 'Friday Biryani',
    },
    {
      type: 'Dinner',
      title: 'Dinner',
      timing: '7:30 PM – 9:30 PM',
      items: ['Tawa Roti', 'Kadai Vegetable', 'Dal Makhani', 'Green Salad'],
    },
  ],
  // Saturday
  6: [
    {
      type: 'Breakfast',
      title: 'Breakfast',
      timing: '7:30 AM – 9:30 AM',
      items: ['Puri Bhaji', 'Suji Halwa', 'Pickle', 'Masala Tea'],
      highlightNote: 'Weekend Breakfast',
    },
    {
      type: 'Lunch',
      title: 'Lunch',
      timing: '12:30 PM – 2:30 PM',
      items: ['Khichdi / Steamed Rice', 'Aloo Matar', 'Curd', 'Chapati', 'Roasted Papad'],
    },
    {
      type: 'Dinner',
      title: 'Dinner',
      timing: '7:30 PM – 9:30 PM',
      items: ['Chapati', 'Shahi Paneer', 'Jeera Rice', 'Kachumber Salad'],
    },
  ],
};

// Dates that showcase "No menu available" (e.g. hostel kitchen deep-clean / closed)
const NO_MENU_DATES: Record<string, string> = {
  '2026-12-19': 'No meals are listed for this date due to scheduled annual hostel kitchen maintenance and deep sanitization.',
  '2026-11-29': 'No mess meals were scheduled for this hostel maintenance holiday.',
};

// Published window ends on 2026-12-18 (except 2026-12-19 no-menu); 2026-12-20 onward is "Menu not yet published"
const PUBLISHED_UNTIL_ISO = '2026-12-18';
const PUBLISHED_FROM_ISO = '2026-11-01';

export function getDayMenu(isoDate: string): DayMenu {
  if (NO_MENU_DATES[isoDate]) {
    return {
      date: isoDate,
      status: 'no-menu',
      statusNote: NO_MENU_DATES[isoDate],
      meals: [],
    };
  }

  if (isoDate > PUBLISHED_UNTIL_ISO) {
    return {
      date: isoDate,
      status: 'unpublished',
      statusNote:
        'The weekly menu for this date has not been published yet. New menus are released by the mess committee every Sunday by 6:00 PM.',
      meals: [],
    };
  }

  if (isoDate < PUBLISHED_FROM_ISO) {
    return {
      date: isoDate,
      status: 'no-menu',
      statusNote: 'Historical meal records prior to November 2026 are archived.',
      meals: [],
    };
  }

  const [year, month, day] = isoDate.split('-').map(Number);
  const weekday = new Date(year, month - 1, day).getDay();

  // Ensure DEMO_TODAY_ISO (2026-12-13, Sunday) matches prompt's exact example items
  return {
    date: isoDate,
    status: 'available',
    meals: WEEKLY_MEAL_TEMPLATES[weekday] ?? WEEKLY_MEAL_TEMPLATES[0],
  };
}

// Build realistic attendance records for Oct, Nov, Dec 2026
// IMPORTANT: Unrecorded dates and future dates are strictly left unrecorded (neutral), never marked absent.
export const DEMO_ATTENDANCE_MAP: Record<string, AttendanceRecord> = (() => {
  const map: Record<string, AttendanceRecord> = {};

  const addAttended = (
    date: string,
    mealsPresent: { b?: string; l?: string; d?: string }
  ) => {
    map[date] = {
      date,
      status: 'attended',
      meals: [
        { slot: 'Breakfast', recorded: Boolean(mealsPresent.b), scannedAt: mealsPresent.b },
        { slot: 'Lunch', recorded: Boolean(mealsPresent.l), scannedAt: mealsPresent.l },
        { slot: 'Dinner', recorded: Boolean(mealsPresent.d), scannedAt: mealsPresent.d },
      ],
    };
  };

  // December 2026 (Today is 2026-12-13)
  addAttended('2026-12-01', { b: '08:12 AM', l: '01:05 PM', d: '08:18 PM' });
  addAttended('2026-12-02', { b: '08:25 AM', l: '01:22 PM', d: '08:04 PM' });
  addAttended('2026-12-03', { b: '08:08 AM', l: '01:14 PM', d: '08:30 PM' });
  addAttended('2026-12-04', { l: '01:10 PM', d: '08:20 PM' });
  addAttended('2026-12-07', { b: '08:40 AM', l: '01:35 PM', d: '08:12 PM' });
  addAttended('2026-12-08', { b: '08:15 AM', l: '01:18 PM', d: '08:25 PM' });
  addAttended('2026-12-09', { b: '08:05 AM', d: '08:10 PM' });
  // Note: 2026-12-10 intentionally has no scan record (left neutral, never marked absent)
  addAttended('2026-12-11', { b: '08:19 AM', l: '01:28 PM', d: '08:02 PM' });
  addAttended('2026-12-12', { b: '08:52 AM', l: '01:40 PM', d: '08:36 PM' });
  addAttended(DEMO_TODAY_ISO, { b: '08:31 AM', l: '01:12 PM' }); // Dinner upcoming later today

  // November 2026
  const novAttendedDays = [1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 18, 19, 20, 21, 23, 24, 25, 26, 27, 30];
  novAttendedDays.forEach((d) => {
    const iso = `2026-11-${String(d).padStart(2, '0')}`;
    addAttended(iso, { b: '08:15 AM', l: '01:15 PM', d: '08:15 PM' });
  });

  // October 2026
  const octAttendedDays = [1, 2, 3, 5, 6, 7, 8, 9, 12, 13, 14, 15, 16, 19, 20, 21, 22, 23, 26, 27, 28, 29, 30];
  octAttendedDays.forEach((d) => {
    const iso = `2026-10-${String(d).padStart(2, '0')}`;
    addAttended(iso, { b: '08:20 AM', l: '01:20 PM', d: '08:10 PM' });
  });

  return map;
})();

export const DEMO_FEE_SUMMARY: FeeSummary = {
  monthlyFixedFee: 3600,
  assignedPlanName: 'Full Meal Plan',
  hasAssignedPlan: true,
  messServiceStartDate: DEMO_SERVICE_START,
  currentBillingPeriodId: `BP-MM2026001-${DEMO_CYCLE2_START}`,
  billingPeriodRange: formatBillingPeriodRange(
    DEMO_CYCLE2_START,
    DEMO_CYCLE2_END
  ),
  periodStartDate: DEMO_CYCLE2_START,
  periodEndDate: DEMO_CYCLE2_END,
  nextRenewalDate: calculateNextCycleStartDate(DEMO_CYCLE2_END),
  daysRemaining: 29,
  amountPaid: 1800,
  amountDue: 1800,
  dueDate: addDays(DEMO_CYCLE2_START, 3),
  paymentStatus: 'Partial',
  officeHours: 'Mon – Sat · 10:00 AM to 5:00 PM (Mess Accounts Desk)',
};

export const DEMO_PAYMENT_HISTORY: PaymentRecord[] = [];

export const DEMO_COMPLAINTS: ComplaintItem[] = [
  {
    id: 'CMP-2026-041',
    category: 'Food Quality',
    subject: 'Evening dinner sambar consistency',
    description:
      'On Tuesday evening, the sambar served at Counter 2 was a bit lukewarm towards 8:45 PM. Requesting warmer serving containers for late batches.',
    submittedDate: '2026-12-09',
    status: 'In Review',
    resolutionNote: 'Shared with head cook; inspecting insulated warmers.',
  },
  {
    id: 'CMP-2026-034',
    category: 'Hygiene & Cleanliness',
    subject: 'Handwash dispenser near dining exit',
    description: 'Liquid soap dispenser on the right sink was empty during lunch hours.',
    submittedDate: '2026-11-26',
    status: 'Resolved',
    resolutionNote: 'Refilled and added to twice-daily housekeeping checklist.',
  },
  {
    id: 'CMP-2026-029',
    category: 'Menu Suggestion',
    subject: 'Add millet khichdi option once a week',
    description: 'Many students would appreciate a light millet or vegetable khichdi option on Saturday lunch.',
    submittedDate: '2026-11-18',
    status: 'Submitted',
  },
];

export const DEMO_ANNOUNCEMENTS: AnnouncementItem[] = [
  {
    id: 'ANN-01',
    title: 'Sunday Special Dinner & Gulab Jamun Counter',
    description:
      'Tonight’s dinner (Dec 13) includes Paneer Curry, Jeera Rice, and hot Gulab Jamun. Please carry your student meal QR pass for smooth entry between 7:30 PM and 9:30 PM.',
    publishedDate: '2026-12-13',
    category: 'Menu Update',
    isUnread: true,
    pinned: true,
  },
  {
    id: 'ANN-02',
    title: 'Scheduled Kitchen Deep Cleaning — Dec 19',
    description:
      'The hostel main kitchen and dining hall will undergo annual deep sanitization on Saturday, Dec 19, 2026. No mess meals will be listed for that date; packed snacks will be coordinated separately by hostel wardens.',
    publishedDate: '2026-12-11',
    category: 'Schedule',
    isUnread: true,
  },
  {
    id: 'ANN-03',
    title: 'December Mess Fee Office Hours (Cash / UPI)',
    description:
      'Students clearing their remaining December monthly mess balance can visit the Mess Accounts Desk between 10:00 AM and 5:00 PM (Mon–Sat) for Cash or UPI verification and receipt issuance.',
    publishedDate: '2026-12-08',
    category: 'Billing Notice',
    isUnread: false,
  },
  {
    id: 'ANN-04',
    title: 'Extended Breakfast Window During Practical Exams',
    description:
      'From Dec 14 to Dec 18, morning breakfast service will open 15 minutes early at 7:15 AM to support students with 8:00 AM laboratory sessions.',
    publishedDate: '2026-12-05',
    category: 'General',
    isUnread: false,
  },
];

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  menuUpdates: true,
  announcements: true,
  feeReminders: true,
};
