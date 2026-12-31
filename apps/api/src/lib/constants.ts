export {
	CHECKIN_MAX_POINTS,
	CHECKIN_WINDOWS,
	CHECKIN_XP_LATE,
	CHECKIN_XP_ON_TIME,
	DEFAULT_PROFILE_VISIBILITY,
	DEFAULT_USER_SETTINGS,
	JOURNAL_CORE_WORSHIP,
	JOURNAL_EXERCISE_INTENSITY_POINTS,
	JOURNAL_EXERCISE_PROOF_POINTS,
	JOURNAL_EXTRA_WORSHIP_POINTS,
	JOURNAL_GRACE_HOUR_WIB,
	JOURNAL_INTENSITY_LABELS,
	JOURNAL_PERFORMED_POINTS,
	JOURNAL_STUDY_MEDIA_POINTS,
	JOURNAL_STUDY_PROOF_POINTS,
	JOURNAL_STUDY_TOPIC_POINTS,
	JOURNAL_TARGET_POINTS,
	WIB_OFFSET_MINUTES,
} from '@xirpl/shared/constants';
export {
	ACHIEVEMENT_XP_BY_TIER,
	QUEST_XP_DAILY,
	QUEST_XP_WEEKLY,
} from '@xirpl/shared/gamification';
export {
	DEFAULT_ROLE_PERMISSIONS,
	PERMISSION_SCOPES,
} from '@xirpl/shared/permissions';

// -- Auth & Tokens -------------------
export const ACCESS_TOKEN_TTL_SECONDS = 3_600;
export const REFRESH_TOKEN_TTL_SECONDS = 2_592_000;
export const OAUTH_COOKIE_TTL_SECONDS = 600;
export const LAST_SEEN_THROTTLE_SECONDS = 60;
export const ACCESS_TOKEN_COOKIE = 'access_token';
export const REFRESH_TOKEN_COOKIE = 'refresh_token';
export const ACCOUNT_SESSIONS_COOKIE = 'account_sessions';
export const MAX_SAVED_ACCOUNTS = 5;
export const OAUTH_STATE_COOKIE = 'oauth_state';

// -- Check-ins & Holidays ------------
export const HOLIDAYS_API_URL = 'https://api-hari-libur.vercel.app/api';

// -- Daily Journals ------------------
export const JOURNAL_XLSX_CHECK_DONE = '🗹';
export const JOURNAL_XLSX_CHECK_SKIP = '☒';
export const JOURNAL_XLSX_CHECK_EMPTY = '☐';
export const JOURNAL_XLSX_EMPTY_COLS_B_TO_T = 'BCDEFGHIJKLMNOPQRST'.split('');
export const JOURNAL_XLSX_EMPTY_COLS_D_TO_T = 'DEFGHIJKLMNOPQRST'.split('');

// -- Storage -------------------------
export const STORAGE_PRESIGN_UPLOAD_TTL_SECONDS = 300;
export const STORAGE_PRESIGN_READ_TTL_SECONDS = 300;
export const STORAGE_ORPHAN_GRACE_MS = 24 * 60 * 60 * 1000;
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
export const TREASURY_DEFAULT_WEEKLY_FEE = 5_000;
export const TREASURY_DEFAULT_KAS_DAY = 'friday' as const;
export const TREASURY_XP_ON_TIME = 15;
export const TREASURY_XP_LATE = 5;

// -- Gamification & Events -----------
export const MULTIPLIER_CACHE_TTL_MS = 30_000;
export const SESSION_CACHE_TTL_MS = 20_000;
export const PUBLIC_DATA_CACHE_TTL_MS = 300_000;
export const LEADERBOARD_CACHE_TTL_MS = 45_000;
export const RATE_LIMIT_WINDOW_MS = 60_000;
export const MONTHLY_ARCHIVE_WIB = { hour: 0, minute: 0 } as const;
export const STREAK_FREEZE_MONTHLY_REFILL = 2;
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
export const CLASS_ACTIVITIES = [
	{
		slug: BAZAAR_ACTIVITY_SLUG,
		name: 'Bazar XI RPL',
		description: 'Pencatatan pesanan makanan dan minuman bazar kelas XI RPL.',
		href: '/activities/bazaar',
		status: 'archived' as const,
	},
] as const;

// -- Cron Jobs -----------------------
export const CHECKIN_REMINDER_WEEKEND_WIB = { hour: 5, minute: 45 } as const;
export const CHECKIN_REMINDER_WEEKDAY_WIB = { hour: 6, minute: 45 } as const;
export const ANNOUNCEMENT_REMINDER_WIB = { hour: 19, minute: 0 } as const;
export const JOURNAL_REMINDER_WIB = { hour: 21, minute: 0 } as const;
export const STORAGE_ORPHAN_SWEEP_WIB = { hour: 3, minute: 0 } as const;

// -- Google OAuth --------------------
export const GOOGLE_OAUTH_AUTH_URL =
	'https://accounts.google.com/o/oauth2/v2/auth';
export const GOOGLE_OAUTH_TOKEN_URL = 'https://oauth2.googleapis.com/token';
export const GOOGLE_USERINFO_URL =
	'https://openidconnect.googleapis.com/v1/userinfo';
export const GOOGLE_OAUTH_SCOPES = ['openid', 'email', 'profile'] as const;
const GOOGLE_CLASSROOM_COMMON_SCOPES = [
	'https://www.googleapis.com/auth/classroom.courses.readonly',
	'https://www.googleapis.com/auth/classroom.courseworkmaterials.readonly',
	'https://www.googleapis.com/auth/classroom.topics.readonly',
] as const;
export const GOOGLE_CLASSROOM_STUDENT_SCOPES = [
	...GOOGLE_CLASSROOM_COMMON_SCOPES,
	'https://www.googleapis.com/auth/classroom.coursework.me.readonly',
] as const;
export const GOOGLE_CLASSROOM_TEACHER_SCOPES = [
	...GOOGLE_CLASSROOM_COMMON_SCOPES,
	'https://www.googleapis.com/auth/classroom.coursework.students.readonly',
	'https://www.googleapis.com/auth/classroom.rosters.readonly',
] as const;
export const GOOGLE_CLASSROOM_SCOPES = [
	...GOOGLE_CLASSROOM_COMMON_SCOPES,
	'https://www.googleapis.com/auth/classroom.coursework.me.readonly',
	'https://www.googleapis.com/auth/classroom.coursework.students.readonly',
	'https://www.googleapis.com/auth/classroom.rosters.readonly',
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
export const SECURITY_HEADERS = {
	'x-content-type-options': 'nosniff',
	'x-frame-options': 'DENY',
	'referrer-policy': 'strict-origin-when-cross-origin',
} as const;

// -- Permissions & Defaults ----------
// Re-exported from @xirpl/shared above.
