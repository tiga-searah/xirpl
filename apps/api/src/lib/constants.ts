// -- Auth & Tokens -------------------
export const ACCESS_TOKEN_TTL_SECONDS = 3_600;
export const REFRESH_TOKEN_TTL_SECONDS = 2_592_000;
export const OAUTH_COOKIE_TTL_SECONDS = 600;
export const LAST_SEEN_THROTTLE_SECONDS = 60;
export const ACCESS_TOKEN_COOKIE = 'access_token';
export const REFRESH_TOKEN_COOKIE = 'refresh_token';
export const OAUTH_STATE_COOKIE = 'oauth_state';

// -- Check-ins & Holidays ------------
export const WIB_OFFSET_MINUTES = 420;
export const HOLIDAYS_API_URL = 'https://api-hari-libur.vercel.app/api';
export const CHECKIN_MAX_POINTS = 30;
export const CHECKIN_XP_ON_TIME = 15;
export const CHECKIN_XP_LATE = 5;
export const CHECKIN_WINDOWS = {
	attendance: {
		mode: 'attendance',
		label: 'Kehadiran',
		openMinute: 360,
		cutoffMinute: 420,
	},
	early_wake: {
		mode: 'early_wake',
		label: 'Bangun Pagi',
		openMinute: 0,
		cutoffMinute: 360,
	},
} as const;

// -- Daily Journals ------------------
export const JOURNAL_GRACE_HOUR_WIB = 3;
export const JOURNAL_TARGET_POINTS = 100;
export const JOURNAL_CORE_WORSHIP = [
	{ name: 'Salat Tahajud', points: 7 },
	{ name: 'Salat Dhuha', points: 5 },
	{ name: 'Salat Qobliyah Subuh', points: 4 },
	{ name: "Salat Ba'diah Isya", points: 4 },
] as const;
export const JOURNAL_EXTRA_WORSHIP_POINTS = 2;
export const JOURNAL_PERFORMED_POINTS = {
	yes: 3,
	no: 1,
	skipReason: 2,
} as const;
export const JOURNAL_EXERCISE_INTENSITY_POINTS = {
	light: 5,
	medium: 7,
	heavy: 9,
} as const;
export const JOURNAL_EXERCISE_PROOF_POINTS = 12;
export const JOURNAL_STUDY_TOPIC_POINTS = 4;
export const JOURNAL_STUDY_MEDIA_POINTS = 2;
export const JOURNAL_STUDY_PROOF_POINTS = 7;
export const JOURNAL_INTENSITY_LABELS = {
	light: 'Ringan',
	medium: 'Sedang',
	heavy: 'Berat',
} as const;
export const JOURNAL_XLSX_CHECK_DONE = '🗹';
export const JOURNAL_XLSX_CHECK_SKIP = '☒';
export const JOURNAL_XLSX_CHECK_EMPTY = '☐';
export const JOURNAL_XLSX_EMPTY_COLS_B_TO_T = 'BCDEFGHIJKLMNOPQRST'.split('');
export const JOURNAL_XLSX_EMPTY_COLS_D_TO_T = 'DEFGHIJKLMNOPQRST'.split('');

// -- Storage -------------------------
export const STORAGE_PRESIGN_UPLOAD_TTL_SECONDS = 300;
export const STORAGE_PRESIGN_READ_TTL_SECONDS = 300;
export const STORAGE_MAX_IMAGE_OR_DOC_BYTES = 10 * 1024 * 1024;
export const STORAGE_MAX_VIDEO_BYTES = 50 * 1024 * 1024;
export const STORAGE_PUBLIC_PURPOSES = [
	'avatar',
	'banner',
	'album',
	'attachment',
] as const;
export const STORAGE_PRIVATE_PURPOSES = ['journal_proof'] as const;
export const STORAGE_CONTENT_TYPE_EXT = {
	'image/jpeg': 'jpg',
	'image/png': 'png',
	'image/webp': 'webp',
	'image/gif': 'gif',
	'video/mp4': 'mp4',
	'video/webm': 'webm',
	'video/quicktime': 'mov',
	'application/pdf': 'pdf',
} as const;

// -- Assignments ---------------------
export const CLASSROOM_API_BASE_URL = 'https://classroom.googleapis.com/v1';
export const CLASSROOM_SYNC_COOLDOWN_SECONDS = 60;
export const CLASSROOM_MAX_PAGES = 5;
export const CLASSROOM_TOKEN_REFRESH_BUFFER_MS = 60_000;
export const ASSIGNMENT_XP_BASE = 25;
export const ASSIGNMENT_XP_EARLY_BONUS = 10;
export const ASSIGNMENT_EARLY_THRESHOLD_MS = 24 * 60 * 60 * 1000;

// -- Notifications -------------------
export const RESEND_BATCH_EMAIL_URL = 'https://api.resend.com/emails/batch';
export const RESEND_BATCH_LIMIT = 100;
export const FCM_SCOPE = 'https://www.googleapis.com/auth/firebase.messaging';
export const FCM_TOKEN_REFRESH_BUFFER_MS = 60_000;

// -- Treasury ------------------------
export const TREASURY_DUES_CATEGORY = 'Kas Mingguan';
export const TREASURY_DEFAULT_WEEKLY_FEE = 5_000;
export const TREASURY_DEFAULT_KAS_DAY = 'friday' as const;
export const TREASURY_XP_ON_TIME = 15;
export const TREASURY_XP_LATE = 5;

// -- Gamification & Events -----------
export const MULTIPLIER_CACHE_TTL_MS = 30_000;
export const MONTHLY_ARCHIVE_WIB = { hour: 0, minute: 0 } as const;
export const STREAK_FREEZE_MONTHLY_REFILL = 2;
export const QUEST_XP_DAILY = 30;
export const QUEST_XP_WEEKLY = 100;
export const ACHIEVEMENT_XP_BY_TIER = {
	bronze: 50,
	silver: 100,
	gold: 250,
} as const;
export const EVENT_TARGET_MODULES = [
	'journal',
	'checkin',
	'assignment',
	'all',
] as const;
export const LEADERBOARD_CATEGORIES = [
	'xp',
	'assignments',
	'journal',
	'streaks',
] as const;

// -- Schedules -----------------------
export const DAYS_OF_WEEK = [
	'monday',
	'tuesday',
	'wednesday',
	'thursday',
	'friday',
	'saturday',
	'sunday',
] as const;
export const DAY_ORDER: Record<(typeof DAYS_OF_WEEK)[number], number> = {
	monday: 0,
	tuesday: 1,
	wednesday: 2,
	thursday: 3,
	friday: 4,
	saturday: 5,
	sunday: 6,
};
export const SCHEDULE_SLOT_TYPES = ['lesson', 'break', 'activity'] as const;

// -- Activities ----------------------
export const ACTIVITY_STATUSES = ['active', 'archived'] as const;
export const BAZAAR_ACTIVITY_SLUG = 'bazaar';
export const BAZAAR_UNIT_PRICE = 5_000;
export const BAZAAR_FLAVORS = ['pedas', 'balado', 'manis', 'original'] as const;
export const BAZAAR_MAX_FLAVOR_ITEMS = 1_024;

// -- Cron Jobs -----------------------
export const CHECKIN_REMINDER_WEEKEND_WIB = { hour: 5, minute: 45 } as const;
export const CHECKIN_REMINDER_WEEKDAY_WIB = { hour: 6, minute: 45 } as const;
export const ANNOUNCEMENT_REMINDER_WIB = { hour: 19, minute: 0 } as const;
export const JOURNAL_REMINDER_WIB = { hour: 21, minute: 0 } as const;

// -- Google OAuth --------------------
export const GOOGLE_OAUTH_AUTH_URL =
	'https://accounts.google.com/o/oauth2/v2/auth';
export const GOOGLE_OAUTH_TOKEN_URL = 'https://oauth2.googleapis.com/token';
export const GOOGLE_USERINFO_URL =
	'https://openidconnect.googleapis.com/v1/userinfo';
export const GOOGLE_OAUTH_SCOPES = [
	'openid',
	'email',
	'profile',
	'https://www.googleapis.com/auth/classroom.courses.readonly',
	'https://www.googleapis.com/auth/classroom.coursework.me.readonly',
] as const;

// -- Errors --------------------------
export const ERROR_STATUS = {
	BAD_REQUEST: 400,
	UNAUTHORIZED: 401,
	FORBIDDEN: 403,
	NOT_FOUND: 404,
	CONFLICT: 409,
	UNPROCESSABLE_ENTITY: 422,
	TOO_MANY_REQUESTS: 429,
	INTERNAL_SERVER_ERROR: 500,
} as const;

// -- Permissions ---------------------
export const PERMISSION_SCOPES = [
	'users.view',
	'users.list',
	'users.create',
	'users.update',
	'users.delete',
	'users.permissions.update',
	'users.structure.manage',
	'checkins.view',
	'checkins.create',
	'checkins.summary',
	'checkins.others.view',
	'checkins.class.summary',
	'holidays.view',
	'holidays.create',
	'holidays.update',
	'holidays.delete',
	'holidays.manage',
	'journals.view',
	'journals.submit',
	'journals.summary',
	'journals.others.summary',
	'journals.others.view',
	'journals.class.summary',
	'journals.class.export',
	'assignments.view',
	'assignments.create',
	'assignments.update',
	'assignments.delete',
	'assignments.manage',
	'assignments.submit',
	'assignments.summary',
	'assignments.others.view',
	'assignments.class.view',
	'announcements.view',
	'announcements.create',
	'announcements.update',
	'announcements.delete',
	'announcements.manage',
	'announcements.rsvp',
	'treasury.view',
	'treasury.create',
	'treasury.update',
	'treasury.delete',
	'treasury.manage',
	'gamification.view',
	'gamification.others.badges.view',
	'gamification.others.achievements.view',
	'gamification.others.summary',
	'leaderboards.view',
	'events.view',
	'events.create',
	'events.update',
	'events.delete',
	'events.manage',
	'albums.create',
	'albums.update',
	'albums.delete',
	'albums.manage',
	'albums.upload',
	'schedules.lessons.update',
	'schedules.lessons.manage',
	'schedules.duty.update',
	'schedules.duty.manage',
	'activities.view',
	'activities.create',
	'notifications.register',
	'storage.public.upload',
	'storage.private.upload',
	'storage.private.read',
	'storage.delete',
] as const;

export const DEFAULT_ROLE_PERMISSIONS = {
	student: [
		'users.view',
		'checkins.view',
		'checkins.create',
		'checkins.summary',
		'holidays.view',
		'journals.view',
		'journals.submit',
		'journals.summary',
		'journals.others.summary',
		'assignments.view',
		'assignments.submit',
		'assignments.summary',
		'announcements.view',
		'announcements.rsvp',
		'treasury.view',
		'gamification.view',
		'gamification.others.badges.view',
		'gamification.others.achievements.view',
		'gamification.others.summary',
		'leaderboards.view',
		'events.view',
		'activities.view',
		'notifications.register',
		'storage.private.upload',
		'storage.private.read',
	],
	teacher: [
		'users.view',
		'users.list',
		'checkins.view',
		'checkins.create',
		'checkins.summary',
		'checkins.others.view',
		'checkins.class.summary',
		'holidays.view',
		'journals.view',
		'journals.submit',
		'journals.summary',
		'journals.others.summary',
		'journals.others.view',
		'journals.class.summary',
		'journals.class.export',
		'assignments.view',
		'assignments.create',
		'assignments.update',
		'assignments.delete',
		'assignments.submit',
		'assignments.summary',
		'assignments.others.view',
		'assignments.class.view',
		'announcements.view',
		'announcements.create',
		'announcements.update',
		'announcements.delete',
		'announcements.rsvp',
		'treasury.view',
		'gamification.view',
		'gamification.others.badges.view',
		'gamification.others.achievements.view',
		'gamification.others.summary',
		'leaderboards.view',
		'events.view',
		'activities.view',
		'notifications.register',
		'storage.public.upload',
		'storage.private.upload',
		'storage.private.read',
	],
	admin: [],
} as const;

export const DEFAULT_USER_SETTINGS = {
	pushCheckinReminder: true,
	pushJournalReminder: true,
	pushAnnouncements: true,
	emailAnnouncements: true,
	pushAwards: true,
} as const;

export const DEFAULT_PROFILE_VISIBILITY = {
	featuredMedals: true,
	recentlyEarned: true,
	journals: true,
	assignments: true,
} as const;
