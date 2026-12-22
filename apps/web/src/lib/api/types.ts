export type UserRole = 'student' | 'teacher' | 'admin';

export interface EquippedDecoration {
	decorationSlug: string;
	decorationType: 'frame' | 'banner' | 'title' | 'color';
	unlockedAt: string | Date;
}

export interface AuthUser {
	id: string;
	email: string;
	username: string;
	displayName: string;
	nis: string | null;
	role: UserRole;
	avatarUrl: string | null;
	bio: string | null;
	profileColor: string | null;
	xp: number;
	streakCount: number;
	streakUpdatedAt: string | Date | null;
	streakFreezes: number;
	lastClassroomSyncAt: string | Date | null;
	lastSeenAt: string | Date | null;
	lastSignedInAt: string | Date | null;
	createdAt: string | Date;
	updatedAt: string | Date;
	equippedDecorations: EquippedDecoration[];
	effectivePermissions: string[];
}

export interface GamificationQuestUpdate {
	slug: string;
	name: string;
	description: string;
	kind: 'daily' | 'weekly';
	progress: number;
	target: number;
	completed: boolean;
	rewardXp: number;
}

export interface GamificationAchievementUnlock {
	slug: string;
	name: string;
	description: string;
	tier: 'bronze' | 'silver' | 'gold';
	rewardXp: number;
	decorationSlug: string | null;
}

export interface GamificationBadgeUnlock {
	slug: string;
	name: string;
	description: string;
	periodMonth: string | null;
}

export interface GamificationDecorationUnlock {
	slug: string;
	name: string;
	type: 'frame' | 'banner' | 'title' | 'color';
}

export interface GamificationPayload {
	xpGained: number;
	quests: GamificationQuestUpdate[];
	achievements: GamificationAchievementUnlock[];
	badges: GamificationBadgeUnlock[];
	decorations: GamificationDecorationUnlock[];
}

export interface UnseenGamificationAwards {
	badges: GamificationBadgeUnlock[];
	achievements: GamificationAchievementUnlock[];
	decorations: GamificationDecorationUnlock[];
}

export interface NotificationItem {
	id: string;
	type: string;
	title: string;
	body: string;
	data: Record<string, unknown> | null;
	readAt: string | Date | null;
	createdAt: string | Date;
}
