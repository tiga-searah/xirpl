export const QUEST_XP_DAILY = 30;
export const QUEST_XP_WEEKLY = 100;

export const ACHIEVEMENT_XP_BY_TIER = {
	bronze: 50,
	silver: 100,
	gold: 250,
} as const;

export type AchievementTier = keyof typeof ACHIEVEMENT_XP_BY_TIER;
export type DecorationType = 'frame' | 'banner' | 'title' | 'color';
export type BadgeCategory = 'deadlines' | 'habits' | 'social' | 'misc';
export type QuestKind = 'daily' | 'weekly';
