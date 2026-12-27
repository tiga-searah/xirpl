import type { Treaty } from '@elysia/eden';
import type { api } from '#lib/api/client.js';

export interface ProfileVisibility {
	featuredMedals: boolean;
	featuredBadges: boolean;
	recentlyEarned: boolean;
	journals: boolean;
	assignments: boolean;
}

type BaseUserProfile = Treaty.Data<ReturnType<typeof api.users>['get']>['data'];

export type UserProfile = Omit<
	BaseUserProfile,
	'bannerUrl' | 'featuredAchievements' | 'profileVisibility'
> & {
	bannerUrl?: string | null;
	featuredAchievements?: (string | null)[] | null;
	featuredBadges?: (string | null)[] | null;
	profileVisibility?: ProfileVisibility | null;
};

export type EquippedDecoration = UserProfile['equippedDecorations'][number];

export type DecorationItem = Treaty.Data<
	typeof api.gamification.decorations.get
>['data'][number];

export type DecorationType = DecorationItem['type'];

export type AchievementItem = Treaty.Data<
	ReturnType<typeof api.users>['gamification']['achievements']['get']
>['data'][number];

export type BadgeItem = Treaty.Data<
	ReturnType<typeof api.users>['gamification']['badges']['get']
>['data'][number];

export type AchievementTier = 'bronze' | 'silver' | 'gold';

export type XpLogItem = Treaty.Data<
	ReturnType<typeof api.users>['gamification']['xp-logs']['get']
>['data'][number];

export type JournalSummary = Treaty.Data<
	ReturnType<typeof api.users>['journals']['summary']['get']
>['data'];

export type AssignmentSummary = Treaty.Data<
	ReturnType<typeof api.users>['assignments']['summary']['get']
>['data'];

export type TreasuryDuesSummary = Treaty.Data<
	ReturnType<typeof api.users>['treasury']['dues']['get']
>['data'];

export interface UserSummary {
	journals?: JournalSummary;
	assignments?: AssignmentSummary;
	treasury?: TreasuryDuesSummary;
}

export interface UnifiedRewardEvent {
	key: string;
	id: string;
	type: 'xp' | 'medal';
	title: string;
	subtitle: string;
	timestamp: string;
	amount?: number;
	tier?: AchievementTier;
	family?: string;
}

export interface FeaturedMedalItem {
	slot: number;
	achievement: AchievementItem | null;
}
