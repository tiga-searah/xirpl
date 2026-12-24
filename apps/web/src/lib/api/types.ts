import type { Treaty } from '@elysia/eden';
import type { api } from './client.js';

export type AuthUser = Treaty.Data<typeof api.users.me.get>['data'];

export type UserRole = AuthUser['role'];

export type UserGender = NonNullable<AuthUser['gender']>;

export type EquippedDecoration = AuthUser['equippedDecorations'][number];

export type GamificationPayload = NonNullable<
	Treaty.Data<typeof api.checkins.post>['gamification']
>;

export type GamificationQuestUpdate = GamificationPayload['quests'][number];

export type GamificationAchievementUnlock =
	GamificationPayload['achievements'][number];

export type GamificationBadgeUnlock = GamificationPayload['badges'][number];

export type GamificationDecorationUnlock =
	GamificationPayload['decorations'][number];

export type UnseenGamificationAwards = Treaty.Data<
	typeof api.gamification.unseen.get
>['data'];

export type NotificationItem = Treaty.Data<
	typeof api.notifications.get
>['data']['items'][number];
