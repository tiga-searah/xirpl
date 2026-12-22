import { createContext } from 'svelte';
import { api } from '#lib/api/client.js';
import { unwrapApi } from '#lib/api/envelope.js';
import type { NotificationItem } from '#lib/api/types.js';

export class NotificationsState {
	items = $state.raw<NotificationItem[]>([]);
	unreadCount = $state(0);
	loading = $state(false);

	async refresh(): Promise<void> {
		this.loading = true;
		try {
			const response = await api.notifications.get({
				query: { page: 1, limit: 8 },
			});
			const result = unwrapApi(response).data as {
				items: NotificationItem[];
				unreadCount: number;
			};
			this.items = result.items;
			this.unreadCount = result.unreadCount;
		} catch {
			// Leave previous unread state intact on transient error.
		} finally {
			this.loading = false;
		}
	}

	async markRead(id: string): Promise<void> {
		try {
			await api.notifications({ id }).read.patch();
			this.items = this.items.map((item) =>
				item.id === id ? { ...item, readAt: new Date().toISOString() } : item,
			);
			this.unreadCount = Math.max(0, this.unreadCount - 1);
		} catch {
			// Ignore silently; popover stays consistent on next refresh.
		}
	}

	async markAllRead(): Promise<void> {
		try {
			await api.notifications['read-all'].post();
			const now = new Date().toISOString();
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

export const [getNotificationsContext, setNotificationsContext] =
	createContext<NotificationsState>();
