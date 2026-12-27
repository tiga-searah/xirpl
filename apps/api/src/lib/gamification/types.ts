import type { Checkin, UserQuest, UserStats } from '#lib/db/types';

export type GamificationEvent =
	| CheckinSubmittedEvent
	| JournalUpdatedEvent
	| AssignmentCompletedEvent
	| AssignmentCreatedEvent
	| TreasuryDuePaidEvent
	| TreasuryTransactionRecordedEvent
	| AnnouncementTodoCheckedEvent
	| AnnouncementCreatedEvent
	| JournalRecapExportedEvent
	| BazaarOrderRecordedEvent
	| ProfileUpdatedEvent
	| QuestsViewedEvent;

export type GamificationEventType = GamificationEvent['type'];

export type StatsCounterKey = Exclude<keyof UserStats, 'userId' | 'updatedAt'>;

export type StatsDelta = Partial<Record<StatsCounterKey, number>>;

export type StatsSnapshot = Omit<UserStats, 'userId' | 'updatedAt'>;

export interface CheckinSubmittedEvent {
	type: 'checkin.submitted';
	userId: string;
	now: Date;
	date: string;
	mode: 'attendance' | 'early_wake';
	isLate: boolean;
	freezeUsed: boolean;
	streakCount: number;
	checkedInAt: Date;
}

export interface JournalUpdatedEvent {
	type: 'journal.updated';
	userId: string;
	now: Date;
	date: string;
	totalPoints: number;
	deltaPoints: number;
	deltaPerfectDay: number;
	deltaFullCoreDay: number;
	deltaExtraSunnah: number;
	deltaVerifiedWorkout: number;
	deltaStudyMinutes: number;
	worshipCount: number;
	hasExercise: boolean;
	exercisePerformed: boolean;
	exerciseDurationMinutes: number;
	exerciseType: string | null;
	hasStudy: boolean;
	hasExtraSunnah: boolean;
}

export interface AssignmentCompletedEvent {
	type: 'assignment.completed';
	userId: string;
	now: Date;
	assignmentId: string;
	deadline: Date | null;
	createdAt: Date;
	completedAt: Date;
	isEarly: boolean;
}

export interface AssignmentCreatedEvent {
	type: 'assignment.created';
	userId: string;
	now: Date;
	assignmentId: string;
}

export interface AnnouncementCreatedEvent {
	type: 'announcement.created';
	userId: string;
	now: Date;
	announcementId: string;
}

export interface JournalRecapExportedEvent {
	type: 'journal.recap.exported';
	userId: string;
	now: Date;
}

export interface TreasuryDuePaidEvent {
	type: 'treasury.due_paid';
	userId: string;
	now: Date;
	periodYear: number;
	periodWeek: number;
	isOnTime: boolean;
}

export interface TreasuryTransactionRecordedEvent {
	type: 'treasury.transaction_recorded';
	userId: string;
	now: Date;
}

export interface AnnouncementTodoCheckedEvent {
	type: 'announcement.todo_checked';
	userId: string;
	now: Date;
	announcementId: string;
	completedAllBeforeH0: boolean;
	checkedBeforeH0: boolean;
}

export interface BazaarOrderRecordedEvent {
	type: 'bazaar.order_recorded';
	userId: string;
	now: Date;
	orderId: string;
}

export interface ProfileUpdatedEvent {
	type: 'profile.updated';
	userId: string;
	now: Date;
}

export interface QuestsViewedEvent {
	type: 'quests.viewed';
	userId: string;
	now: Date;
}

export interface RecentJournalSnapshot {
	date: string;
	totalPoints: number;
	updatedAt: Date;
	worshipEntries: Array<{ isCore: boolean; completed: boolean }>;
	exerciseEntry: {
		performed: boolean;
		durationMinutes: number | null;
		skipReason: string | null;
	} | null;
	studyEntry: {
		performed: boolean;
		skipReason: string | null;
	} | null;
}

export interface EvalContext {
	user: {
		id: string;
		avatarUrl: string | null;
		bio: string | null;
		profileColor: string | null;
		streakCount: number;
	};
	stats: StatsSnapshot;
	ownedPermanentBadges: Set<string>;
	totalBadgeCount: number;
	existingAchievements: Map<
		string,
		{ progress: number; unlockedAt: Date | null }
	>;
	ownedDecorations: Set<string>;
	equippedCount: number;
	existingQuests: UserQuest[];
	today: string;
	yesterday: string;
	dayOfWeek: number;
	recentCheckins: Checkin[];
	recentJournals: RecentJournalSnapshot[];
	journalEventMultiplier: number;
	classWeekAvgPoints: number;
	hasDueWithin24h: boolean;
	hasRecentAssignment: boolean;
	currentDuePaid: boolean;
	effectiveKasDate: string;
	dueDeadlineDate: string;
	hasActiveAnnouncementTodos: boolean;
	yesterdayCheckinIsLate: boolean;
}

export interface DecorationDef {
	slug: string;
	name: string;
	type: 'frame' | 'banner' | 'title' | 'color';
	description: string;
	unlockHint: string;
}

export interface BadgeDef {
	slug: string;
	name: string;
	description: string;
	category: 'deadlines' | 'habits' | 'social' | 'misc';
	audience?: 'student' | 'teacher' | 'all';
	triggers: readonly GamificationEventType[];
	check(
		event: GamificationEvent,
		ctx: EvalContext,
		nextStats: StatsSnapshot,
	): boolean;
}

export interface AchievementDef {
	slug: string;
	family: string;
	name: string;
	description: string;
	tier: 'bronze' | 'silver' | 'gold';
	target: number;
	xpReward: number;
	decorationSlug: string | null;
	audience?: 'student' | 'teacher' | 'all';
	triggers: readonly GamificationEventType[];
	progress(ctx: EvalContext, nextStats: StatsSnapshot): number;
}

export interface QuestDef {
	slug: string;
	name: string;
	description: string;
	kind: 'daily' | 'weekly';
	target: number;
	xpReward: number;
	triggers: readonly GamificationEventType[];
	shouldAssign(
		event: GamificationEvent,
		ctx: EvalContext,
		nextStats: StatsSnapshot,
	): boolean;
	progress(
		event: GamificationEvent,
		ctx: EvalContext,
		nextStats: StatsSnapshot,
	): number;
}

export interface GamificationPayload {
	xpGained: number;
	quests: Array<{
		slug: string;
		name: string;
		description: string;
		kind: 'daily' | 'weekly';
		progress: number;
		target: number;
		completed: boolean;
		rewardXp: number;
	}>;
	achievements: Array<{
		slug: string;
		name: string;
		description: string;
		tier: 'bronze' | 'silver' | 'gold';
		rewardXp: number;
		decorationSlug: string | null;
	}>;
	badges: Array<{
		slug: string;
		name: string;
		description: string;
		periodMonth: string | null;
	}>;
	decorations: Array<{
		slug: string;
		name: string;
		type: 'frame' | 'banner' | 'title' | 'color';
	}>;
}
