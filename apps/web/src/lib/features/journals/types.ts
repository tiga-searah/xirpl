export interface JournalCoreWorship {
	tahajud: boolean;
	dhuha: boolean;
	qobliyahSubuh: boolean;
	badiyahIsya: boolean;
}

export interface JournalWorshipEntry {
	id: string;
	name: string;
	isCore: boolean;
	completed: boolean;
	points: number;
}

export interface JournalExerciseEntry {
	id: string;
	performed: boolean;
	skipReason: string | null;
	exerciseType: string | null;
	intensity: 'light' | 'medium' | 'heavy' | null;
	durationMinutes: number | null;
	proofUrl: string | null;
	points: number;
}

export interface JournalStudyEntry {
	id: string;
	performed: boolean;
	skipReason: string | null;
	topic: string | null;
	media: string | null;
	durationMinutes: number | null;
	startProofUrl: string | null;
	finishProofUrl: string | null;
	points: number;
}

export interface JournalCheckinInfo {
	id: string;
	mode: 'attendance' | 'early_wake';
	method: 'app' | 'rfid';
	checkedInAt: Date | string;
	isLate: boolean;
	xpEarned: number;
}

export interface JournalDetail {
	id: string;
	userId: string;
	date: string;
	totalPoints: number;
	xpEarned: number;
	isEditable: boolean;
	checkin: JournalCheckinInfo | null;
	worshipEntries: JournalWorshipEntry[];
	exerciseEntry: JournalExerciseEntry | null;
	studyEntry: JournalStudyEntry | null;
	breakdown: {
		checkin: number;
		worship: number;
		exercise: number;
		study: number;
	};
}

export interface JournalSummaryModules {
	checkin: number;
	worship: number;
	exercise: number;
	study: number;
}

export interface JournalDaySummary {
	date: string;
	totalPoints: number;
	checkinPoints: number;
	worshipPoints: number;
	exercisePoints: number;
	studyPoints: number;
	checkinAt: Date | string | null;
	isLate: boolean;
	worship: {
		tahajud: boolean;
		dhuha: boolean;
		qobliyahSubuh: boolean;
		badiyahIsya: boolean;
		extraCount: number;
		points: number;
	};
	exercise: JournalExerciseEntry | null;
	study: JournalStudyEntry | null;
}

export interface JournalUserRef {
	id: string;
	username: string;
	displayName: string;
	avatarUrl: string | null;
}

export interface UserJournalSummary {
	from: string;
	to: string;
	daysCount: number;
	user: JournalUserRef;
	averageScore: number;
	totalScore: number;
	totalModules: JournalSummaryModules;
	averageModules: JournalSummaryModules;
	perfectDays: number;
	lateCount: number;
	absentCount: number;
	maxStreak: number;
	days?: JournalDaySummary[];
}

export interface ClassJournalStudent {
	user: JournalUserRef;
	averageScore: number;
	totalScore: number;
	totalModules: JournalSummaryModules;
	averageModules: JournalSummaryModules;
	perfectDays: number;
	lateCount: number;
	absentCount: number;
	maxStreak: number;
	days: JournalDaySummary[];
}

export interface ClassJournalSummary {
	from: string;
	to: string;
	daysCount: number;
	studentCount: number;
	summary: {
		averageScore: number;
		averageModules: JournalSummaryModules;
		completedDays: number;
		lateCount: number;
		needAttentionCount: number;
		scoreDistribution: {
			'0-20': number;
			'21-40': number;
			'41-60': number;
			'61-80': number;
			'81-100': number;
		};
	};
	dailyTrend?: Array<{ date: string; averageScore: number }>;
	students: ClassJournalStudent[];
}
