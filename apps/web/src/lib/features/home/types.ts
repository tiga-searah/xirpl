export interface CheckinRecord {
	id: string;
	date: string;
	mode: 'attendance' | 'early_wake';
	method: 'app' | 'rfid';
	isLate: boolean;
	xpEarned: number;
	checkedInAt: string | Date;
}

export interface StreakAlert {
	kind: 'none' | 'frozen' | 'lost';
	previousStreak: number;
	freezesUsed: number;
	freezesRemaining: number;
}

export interface CheckinTodayData {
	date: string;
	mode: 'attendance' | 'early_wake';
	label: string;
	isHoliday: boolean;
	holidayName: string | null;
	isOpen: boolean;
	opensAt: string;
	lateAfter: string;
	checkin: CheckinRecord | null;
	streakAlert: StreakAlert;
}

export interface JournalTodayData {
	date: string;
	totalPoints: number;
	isEditable: boolean;
	breakdown: {
		checkin: number;
		worship: number;
		exercise: number;
		study: number;
	};
}

export interface LessonScheduleItem {
	id: string;
	day: DayOfWeek;
	startPeriod: number;
	endPeriod: number;
	subject: string;
	teacherName: string | null;
	room: string | null;
	startTime: string | null;
	endTime: string | null;
}

export interface AssignmentSummaryItem {
	id: string;
	title: string;
	deadline: string | Date | null;
	source: 'internal' | 'classroom';
	classroomUrl: string | null;
	mySubmission: {
		status: 'pending' | 'done';
		completedAt: string | Date | null;
		xpEarned: number;
	} | null;
}

export interface QuestItem {
	id: string;
	slug: string;
	name: string;
	description: string;
	kind: string;
	target: number;
	xpReward: number;
	assignedDate: string;
	expiresAt: string | Date;
	progress: number;
	status: 'active' | 'completed' | 'expired';
	completedAt: string | Date | null;
}

export interface AnnouncementSummaryItem {
	id: string;
	title: string;
	content: string;
	reminderAt: string | Date | null;
	rsvpEnabled: boolean;
	rsvpCount: number;
	myRsvp: boolean;
	createdAt: string | Date;
	creator: {
		id: string;
		username: string;
		displayName: string;
		avatarUrl: string | null;
	} | null;
}

export type DayOfWeek =
	| 'monday'
	| 'tuesday'
	| 'wednesday'
	| 'thursday'
	| 'friday'
	| 'saturday'
	| 'sunday';
