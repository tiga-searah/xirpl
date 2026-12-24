import { createContext } from 'svelte';
import { api } from '#lib/api/client.js';
import { unwrapApi } from '#lib/api/envelope.js';
import type { NotificationItem } from '#lib/api/types.js';

export const [getNotificationsContext, setNotificationsContext] =
	createContext<NotificationsState>();

export class NotificationsState {
	items = $state.raw<NotificationItem[]>([]);
	unreadCount = $state(0);
	loading = $state(false);

	async refresh() {
		this.loading = true;
		try {
			const response = await api.notifications.get({
				query: { page: 1, limit: 8 },
			});
			const result = unwrapApi(response).data;
			this.items = result.items;
			this.unreadCount = result.unreadCount;
		} catch {
			// Leave previous unread state intact on transient error.
		} finally {
			this.loading = false;
		}
	}

	async markRead(id: string) {
		try {
			await api.notifications({ id }).read.patch();
			this.items = this.items.map((item) =>
				item.id === id ? { ...item, readAt: new Date() } : item,
			);
			this.unreadCount = Math.max(0, this.unreadCount - 1);
		} catch {
			// Ignore silently; popover stays consistent on next refresh.
		}
	}

	async markAllRead() {
		try {
			await api.notifications['read-all'].post();
			const now = new Date();
			this.items = this.items.map((item) => ({
				...item,
				readAt: item.readAt ?? now,
			}));
			this.unreadCount = 0;
		} catch {
			// Ignore silently.
		}
	}
}
