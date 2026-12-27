export const WIB_OFFSET_MINUTES = 420;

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

export const DEFAULT_USER_SETTINGS = {
	pushCheckinReminder: true,
	pushJournalReminder: true,
	pushAnnouncements: true,
	emailAnnouncements: true,
	pushAwards: true,
} as const;

export const DEFAULT_PROFILE_VISIBILITY = {
	featuredMedals: true,
	featuredBadges: true,
	recentlyEarned: true,
	journals: true,
	assignments: true,
} as const;
