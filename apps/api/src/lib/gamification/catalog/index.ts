import type {
	AchievementDef,
	BadgeDef,
	DecorationDef,
	GamificationEventType,
	QuestDef,
} from '#lib/gamification/types';
import { ACHIEVEMENTS_CATALOG } from './achievements';
import { BADGES_CATALOG } from './badges';
import { DECORATIONS_CATALOG } from './decorations';
import { QUESTS_CATALOG } from './quests';

export { ACHIEVEMENTS_CATALOG } from './achievements';
export { BADGES_CATALOG } from './badges';
export { DECORATIONS_CATALOG } from './decorations';
export { QUESTS_CATALOG } from './quests';

export const decorationBySlug = new Map<string, DecorationDef>(
	DECORATIONS_CATALOG.map((item) => [item.slug, item]),
);
export const badgeBySlug = new Map<string, BadgeDef>(
	BADGES_CATALOG.map((item) => [item.slug, item]),
);
export const achievementBySlug = new Map<string, AchievementDef>(
	ACHIEVEMENTS_CATALOG.map((item) => [item.slug, item]),
);
export const questBySlug = new Map<string, QuestDef>(
	QUESTS_CATALOG.map((item) => [item.slug, item]),
);

export const badgesByTrigger = buildTriggerIndex(BADGES_CATALOG);
export const achievementsByTrigger = buildTriggerIndex(ACHIEVEMENTS_CATALOG);
export const questsByTrigger = buildTriggerIndex(QUESTS_CATALOG);

export const pemburuMisiAchievements = ACHIEVEMENTS_CATALOG.filter(
	(item) => item.family === 'pemburu-misi',
);
export const collectorBadge = badgeBySlug.get('collector') ?? null;

/**
 * Indexes catalog definitions by every event type they subscribe to on startup.
 * @param items Catalog definitions carrying a `triggers` array.
 */
function buildTriggerIndex<
	T extends { triggers: readonly GamificationEventType[] },
>(items: readonly T[]) {
	const index = new Map<GamificationEventType, T[]>();
	for (const item of items) {
		for (const trigger of item.triggers) {
			const list = index.get(trigger) ?? [];
			list.push(item);
			index.set(trigger, list);
		}
	}
	return index;
}
