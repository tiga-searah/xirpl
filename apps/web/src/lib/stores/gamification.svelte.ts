import { createContext } from 'svelte';
import { toast } from 'svelte-sonner';
import { api } from '#lib/api/client.js';
import { unwrapApi } from '#lib/api/envelope.js';
import type {
	GamificationAchievementUnlock,
	GamificationBadgeUnlock,
	GamificationDecorationUnlock,
	GamificationPayload,
	GamificationQuestUpdate,
	UnseenGamificationAwards,
} from '#lib/api/types.js';

export const [getGamificationContext, setGamificationContext] =
	createContext<GamificationState>();

export class GamificationState {
	queue = $state<RewardModalItem[]>([]);
	#unseenPendingAck = false;

	current = $derived(this.queue[0] ?? null);

	/**
	 * Routes an inline mutation gamification payload into XP toasts and the modal queue.
	 * @param payload Gamification delta returned by a mutating API endpoint.
	 */
	enqueue(payload: GamificationPayload) {
		if (payload.xpGained > 0) {
			toast.success(`+${payload.xpGained} XP didapat`);
		}

		const next: RewardModalItem[] = [];
		for (const quest of payload.quests) {
			if (quest.completed) {
				next.push({ kind: 'quest', data: quest });
			}
		}
		for (const badge of payload.badges) {
			next.push({ kind: 'badge', data: badge });
		}
		for (const achievement of payload.achievements) {
			next.push({ kind: 'achievement', data: achievement });
		}
		for (const decoration of payload.decorations) {
			next.push({ kind: 'decoration', data: decoration });
		}

		if (next.length > 0) {
			this.queue = [...this.queue, ...next];
		}
	}

	/**
	 * Fetches unseen cron-awarded items on authenticated app boot and queues them.
	 */
	async loadUnseen() {
		try {
			const response = await api.gamification.unseen.get();
			const awards = unwrapApi(response).data as UnseenGamificationAwards;
			const next: RewardModalItem[] = [
				...awards.badges.map((data) => ({
					kind: 'badge' as const,
					data,
					fromUnseen: true,
				})),
				...awards.achievements.map((data) => ({
					kind: 'achievement' as const,
					data,
					fromUnseen: true,
				})),
				...awards.decorations.map((data) => ({
					kind: 'decoration' as const,
					data,
					fromUnseen: true,
				})),
			];

			if (next.length > 0) {
				this.#unseenPendingAck = true;
				this.queue = [...this.queue, ...next];
			}
		} catch {
			// Best-effort boot check; ignore transient network errors.
		}
	}

	/**
	 * Dismisses the active reward modal and acknowledges unseen awards once all are cleared.
	 */
	async dismissCurrent() {
		this.queue = this.queue.slice(1);
		const hasRemainingUnseen = this.queue.some(
			(item) => 'fromUnseen' in item && item.fromUnseen,
		);
		if (this.#unseenPendingAck && !hasRemainingUnseen) {
			this.#unseenPendingAck = false;
			try {
				await api.gamification.unseen.ack.post();
			} catch {
				// Leave silent; will retry next boot if ack failed.
			}
		}
	}
}

export type RewardModalItem =
	| { kind: 'badge'; data: GamificationBadgeUnlock; fromUnseen?: boolean }
	| {
			kind: 'achievement';
			data: GamificationAchievementUnlock;
			fromUnseen?: boolean;
	  }
	| {
			kind: 'decoration';
			data: GamificationDecorationUnlock;
			fromUnseen?: boolean;
	  }
	| { kind: 'quest'; data: GamificationQuestUpdate };
