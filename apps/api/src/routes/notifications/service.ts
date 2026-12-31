import {
	and,
	count,
	desc,
	eq,
	gte,
	inArray,
	isNotNull,
	isNull,
	lte,
} from 'drizzle-orm';
import {
	FCM_SCOPE,
	FCM_TOKEN_REFRESH_BUFFER_MS,
	GOOGLE_OAUTH_TOKEN_URL,
	RESEND_BATCH_EMAIL_URL,
	RESEND_BATCH_LIMIT,
} from '#lib/constants';
import { db } from '#lib/db/index';
import { announcements } from '#lib/db/schema/announcements';
import { userSettings } from '#lib/db/schema/auth';
import { holidays } from '#lib/db/schema/checkins';
import { notifications, pushTokens } from '#lib/db/schema/notifications';
import { getWibDayUtcBounds, isJournalEmptyForReminder } from '#lib/utils/cron';
import { AppError } from '#lib/utils/errors';
import { resolveWebUrl } from '#lib/utils/http';
import {
	buildAnnouncementEmailHtml,
	chunkItems,
	signGoogleServiceAccountJwt,
} from '#lib/utils/notifications';
import {
	isWeekendDate,
	shiftDateString,
	toWibDateString,
} from '#lib/utils/time';
import type { NotificationsInboxQuery, RegisterPushTokenInput } from './model';

const webUrl = resolveWebUrl();

// ponytail: single-process FCM OAuth token cache; re-fetched automatically on expiry or restart.
let cachedFcmToken: { token: string; expiresAtMs: number } | null = null;

export const Notifications = {
	/**
	 * Registers or reassigns an FCM push token for the authenticated user.
	 * @param userId Authenticated user UUID.
	 * @param input Validated token string and mobile platform.
	 */
	async registerToken(userId: string, input: RegisterPushTokenInput) {
		const token = input.token.trim();
		const now = new Date();

		const [saved] = await db
			.insert(pushTokens)
			.values({
				userId,
				token,
				platform: input.platform,
				updatedAt: now,
			})
			.onConflictDoUpdate({
				target: pushTokens.token,
				set: {
					userId,
					platform: input.platform,
					updatedAt: now,
				},
			})
			.returning();

		if (!saved) {
			throw new AppError(
				'INTERNAL_SERVER_ERROR',
				'Failed to register push token.',
			);
		}

		return saved;
	},

	/**
	 * Removes a registered push token owned by the authenticated user (idempotent).
	 * @param userId Authenticated user UUID.
	 * @param rawToken Push token string to delete.
	 */
	async removeToken(userId: string, rawToken: string) {
		const token = rawToken.trim();
		const [deleted] = await db
			.delete(pushTokens)
			.where(and(eq(pushTokens.token, token), eq(pushTokens.userId, userId)))
			.returning({ id: pushTokens.id });

		return {
			token,
			deleted: Boolean(deleted),
		};
	},

	/**
	 * Lists paginated inbox notifications and total unread count for the authenticated user.
	 * @param userId Authenticated user UUID.
	 * @param query Pagination and optional `unreadOnly` filter.
	 */
	async listInbox(userId: string, query: NotificationsInboxQuery) {
		const page = query.page ?? 1;
		const limit = query.limit ?? 20;
		const offset = (page - 1) * limit;
		const whereSql = query.unreadOnly
			? and(eq(notifications.userId, userId), isNull(notifications.readAt))
			: eq(notifications.userId, userId);

		const [[totalRow], [unreadRow], items] = await Promise.all([
			db.select({ total: count() }).from(notifications).where(whereSql),
			db
				.select({ total: count() })
				.from(notifications)
				.where(
					and(eq(notifications.userId, userId), isNull(notifications.readAt)),
				),
			db
				.select({
					id: notifications.id,
					type: notifications.type,
					title: notifications.title,
					body: notifications.body,
					data: notifications.data,
					readAt: notifications.readAt,
					createdAt: notifications.createdAt,
				})
				.from(notifications)
				.where(whereSql)
				.orderBy(desc(notifications.createdAt))
				.limit(limit)
				.offset(offset),
		]);

		const total = totalRow?.total ?? 0;
		return {
			data: {
				items,
				unreadCount: unreadRow?.total ?? 0,
			},
			meta: {
				page,
				limit,
				total,
				totalPages: Math.max(1, Math.ceil(total / limit)),
			},
		};
	},

	/**
	 * Marks a single notification owned by the user as read (idempotent).
	 * @param userId Authenticated user UUID.
	 * @param notificationId Notification UUID.
	 */
	async markRead(userId: string, notificationId: string) {
		const now = new Date();
		const [existing] = await db
			.select({ id: notifications.id, readAt: notifications.readAt })
			.from(notifications)
			.where(
				and(
					eq(notifications.id, notificationId),
					eq(notifications.userId, userId),
				),
			)
			.limit(1);

		if (!existing) {
			throw new AppError('NOT_FOUND', 'Notification not found.');
		}

		if (existing.readAt) {
			return { id: existing.id, readAt: existing.readAt };
		}

		const [updated] = await db
			.update(notifications)
			.set({ readAt: now })
			.where(eq(notifications.id, existing.id))
			.returning({ id: notifications.id, readAt: notifications.readAt });

		return { id: existing.id, readAt: updated?.readAt ?? now };
	},

	/**
	 * Marks all unread notifications for the authenticated user as read.
	 * @param userId Authenticated user UUID.
	 */
	async markAllRead(userId: string) {
		const updated = await db
			.update(notifications)
			.set({ readAt: new Date() })
			.where(
				and(eq(notifications.userId, userId), isNull(notifications.readAt)),
			)
			.returning({ id: notifications.id });

		return { updatedCount: updated.length };
	},

	/**
	 * Best-effort batch insert into the persistent `notifications` inbox. Never throws.
	 * @param entries Inbox rows to insert.
	 */
	async createInboxEntries(entries: InboxEntryInput[]) {
		if (entries.length === 0) {
			return;
		}
		try {
			await db.insert(notifications).values(
				entries.map((entry) => ({
					userId: entry.userId,
					type: entry.type,
					title: entry.title,
					body: entry.body,
					data: entry.data ?? {},
				})),
			);
		} catch (error) {
			console.warn(
				'[notifications] failed to persist inbox entries:',
				error instanceof Error ? error.message : 'Unknown error',
			);
		}
	},

	/**
	 * Persists `badge_awarded` inbox entries and sends mobile push notifications
	 * for newly granted out-of-request badges (e.g., monthly leaderboard cron).
	 * @param awards Newly inserted badge awards to notify.
	 */
	async createAndPushBadgeAwards(
		awards: Array<{
			userId: string;
			badgeSlug: string;
			badgeName: string;
			description: string;
			periodMonth: string;
		}>,
	) {
		if (awards.length === 0) {
			return;
		}

		await this.createInboxEntries(
			awards.map((award) => ({
				userId: award.userId,
				type: 'badge_awarded' as const,
				title: `Badge Unlocked: ${award.badgeName}`,
				body: award.description,
				data: {
					badgeSlug: award.badgeSlug,
					periodMonth: award.periodMonth,
				},
			})),
		);

		const userIds = [...new Set(awards.map((award) => award.userId))];
		const [tokenRows, settingsRows] = await Promise.all([
			db
				.select({ userId: pushTokens.userId, token: pushTokens.token })
				.from(pushTokens)
				.where(inArray(pushTokens.userId, userIds)),
			db
				.select({
					userId: userSettings.userId,
					pushAwards: userSettings.pushAwards,
				})
				.from(userSettings)
				.where(inArray(userSettings.userId, userIds)),
		]);

		const mutedAwardsUsers = new Set(
			settingsRows.filter((row) => !row.pushAwards).map((row) => row.userId),
		);
		const tokensByUser = new Map<string, string[]>();
		for (const row of tokenRows) {
			if (mutedAwardsUsers.has(row.userId)) continue;
			const list = tokensByUser.get(row.userId) ?? [];
			list.push(row.token);
			tokensByUser.set(row.userId, list);
		}

		for (const award of awards) {
			const tokens = tokensByUser.get(award.userId) ?? [];
			if (tokens.length === 0) continue;
			await this.sendPushToTokens(
				tokens,
				`Badge Unlocked: ${award.badgeName}`,
				award.description,
				{
					type: 'badge_awarded',
					badgeSlug: award.badgeSlug,
					periodMonth: award.periodMonth,
				},
			);
		}
	},

	/**
	 * Dispatches best-effort email (Resend) and mobile push (FCM HTTP v1) notifications
	 * for an announcement (initial publish or scheduled reminder) to all active students.
	 * @param announcement Announcement metadata to send.
	 * @param options Optional subject/title/type overrides for scheduled reminders.
	 */
	async dispatchAnnouncement(
		announcement: AnnouncementNotificationPayload,
		options?: AnnouncementDispatchOptions,
	) {
		const students = await db.query.users.findMany({
			where: {
				role: 'student',
				deletedAt: { isNull: true },
			},
			columns: {
				id: true,
				email: true,
			},
			with: {
				pushTokens: {
					columns: { token: true },
				},
				settings: {
					columns: {
						pushAnnouncements: true,
						emailAnnouncements: true,
					},
				},
			},
		});

		const emailRecipients = students.filter(
			(student) => student.settings?.emailAnnouncements ?? true,
		);
		const tokens = [
			...new Set(
				students
					.filter((student) => student.settings?.pushAnnouncements ?? true)
					.flatMap((student) => student.pushTokens.map((entry) => entry.token)),
			),
		];
		const titlePrefix = options?.titlePrefix ?? '';
		const subjectPrefix = options?.subjectPrefix ?? '[XI RPL] ';
		const notificationType = options?.notificationType ?? 'announcement';
		const announcementUrl = `${webUrl.replace(/\/$/, '')}/announcements/${announcement.id}`;
		const html = buildAnnouncementEmailHtml(
			`${titlePrefix}${announcement.title}`,
			announcement.content,
			announcementUrl,
		);
		const text = `${titlePrefix}${announcement.title}\n\n${announcement.content}\n\n${announcementUrl}`;

		await this.createInboxEntries(
			students.map((student) => ({
				userId: student.id,
				type: notificationType,
				title: `${titlePrefix}${announcement.title}`,
				body: announcement.content,
				data: {
					announcementId: announcement.id,
				},
			})),
		);

		const [email, push] = await Promise.all([
			this.sendEmails(
				emailRecipients,
				`${subjectPrefix}${announcement.title}`,
				html,
				text,
			),
			this.sendPushToTokens(
				tokens,
				`${titlePrefix}${announcement.title}`,
				announcement.content,
				{
					type: notificationType,
					announcementId: announcement.id,
				},
			),
		]);

		return { email, push };
	},

	/**
	 * Sends push check-in reminders 15 minutes before the WIB late cutoff
	 * when the current calendar day matches the target schedule kind.
	 * @param targetKind Whether to run for weekend/holiday (`05:45`) or weekday (`06:45`).
	 * @param now Optional clock override for deterministic tests.
	 */
	async sendCheckinReminder(
		targetKind: 'weekend_or_holiday' | 'weekday',
		now = new Date(),
	) {
		const todayWib = toWibDateString(now);
		const [holiday] = await db
			.select({ id: holidays.id })
			.from(holidays)
			.where(eq(holidays.date, todayWib))
			.limit(1);
		const isOffDay = isWeekendDate(todayWib) || Boolean(holiday);

		if (
			(targetKind === 'weekend_or_holiday' && !isOffDay) ||
			(targetKind === 'weekday' && isOffDay)
		) {
			return {
				status: 'skipped_not_applicable' as const,
				date: todayWib,
				recipients: 0,
				push: null,
			};
		}

		const students = await db.query.users.findMany({
			where: {
				role: 'student',
				deletedAt: { isNull: true },
			},
			columns: { id: true },
			with: {
				pushTokens: { columns: { token: true } },
				settings: { columns: { pushCheckinReminder: true } },
				checkins: {
					where: { date: todayWib },
					columns: { id: true },
					limit: 1,
				},
			},
		});

		const pendingStudents = students.filter(
			(student) => student.checkins.length === 0,
		);
		const tokens = [
			...new Set(
				pendingStudents
					.filter((student) => student.settings?.pushCheckinReminder ?? true)
					.flatMap((student) => student.pushTokens.map((entry) => entry.token)),
			),
		];
		const isEarlyWake = targetKind === 'weekend_or_holiday';
		const title = isEarlyWake
			? 'Waktunya Check-in Bangun Pagi!'
			: 'Waktunya Check-in Kehadiran!';
		const body = isEarlyWake
			? '15 menit lagi batas waktu check-in (06:00 WIB). Yuk check-in sekarang.'
			: '15 menit lagi batas waktu check-in (07:00 WIB). Jangan sampai terlambat!';
		const mode = isEarlyWake ? 'early_wake' : 'attendance';

		await this.createInboxEntries(
			pendingStudents.map((student) => ({
				userId: student.id,
				type: 'checkin_reminder' as const,
				title,
				body,
				data: { mode, date: todayWib },
			})),
		);

		const push = await this.sendPushToTokens(tokens, title, body, {
			type: 'checkin_reminder',
			mode,
			date: todayWib,
		});

		return {
			status: 'executed' as const,
			date: todayWib,
			recipients: pendingStudents.length,
			push,
		};
	},

	/**
	 * Sends push reminders to active students whose habit journal for today is still empty.
	 * @param now Optional clock override for deterministic tests.
	 */
	async sendDailyJournalReminder(now = new Date()) {
		const todayWib = toWibDateString(now);
		const students = await db.query.users.findMany({
			where: {
				role: 'student',
				deletedAt: { isNull: true },
			},
			columns: { id: true },
			with: {
				pushTokens: { columns: { token: true } },
				settings: { columns: { pushJournalReminder: true } },
				journals: {
					where: { date: todayWib, type: 'habit' },
					columns: { id: true },
					limit: 1,
					with: {
						worshipEntries: { columns: { id: true }, limit: 1 },
						exerciseEntry: { columns: { journalId: true } },
						studyEntry: { columns: { journalId: true } },
					},
				},
			},
		});

		const pendingStudents = students.filter((student) =>
			isJournalEmptyForReminder(student.journals[0]),
		);
		const tokens = [
			...new Set(
				pendingStudents
					.filter((student) => student.settings?.pushJournalReminder ?? true)
					.flatMap((student) => student.pushTokens.map((entry) => entry.token)),
			),
		];
		const title = 'Jangan Lupa Jurnal Harian!';
		const body =
			'Jurnal harianmu hari ini masih kosong. Yuk isi sebelum batas waktu 03:00 WIB.';

		await this.createInboxEntries(
			pendingStudents.map((student) => ({
				userId: student.id,
				type: 'journal_reminder' as const,
				title,
				body,
				data: { date: todayWib },
			})),
		);

		const push = await this.sendPushToTokens(tokens, title, body, {
			type: 'journal_reminder',
			date: todayWib,
		});

		return {
			status: 'executed' as const,
			date: todayWib,
			recipients: pendingStudents.length,
			push,
		};
	},

	/**
	 * Dispatches email and push reminders for announcements whose `reminder_at` falls on
	 * tomorrow's WIB calendar day, claiming `reminded_at` atomically to avoid duplicates.
	 * @param now Optional clock override for deterministic tests.
	 */
	async sendDueAnnouncementReminders(now = new Date()) {
		const tomorrowWib = shiftDateString(toWibDateString(now), 1);
		const bounds = getWibDayUtcBounds(tomorrowWib);
		const dueRows = await db
			.select({
				id: announcements.id,
				title: announcements.title,
				content: announcements.content,
			})
			.from(announcements)
			.where(
				and(
					isNotNull(announcements.reminderAt),
					isNull(announcements.remindedAt),
					gte(announcements.reminderAt, bounds.start),
					lte(announcements.reminderAt, bounds.end),
				),
			);

		const dispatched: Array<{
			id: string;
			email: EmailDeliverySummary;
			push: PushDeliverySummary;
		}> = [];

		for (const row of dueRows) {
			const [claimed] = await db
				.update(announcements)
				.set({ remindedAt: now })
				.where(
					and(eq(announcements.id, row.id), isNull(announcements.remindedAt)),
				)
				.returning({ id: announcements.id });
			if (!claimed) {
				continue;
			}

			const summary = await this.dispatchAnnouncement(row, {
				titlePrefix: 'Pengingat: ',
				subjectPrefix: '[XI RPL] Pengingat: ',
				notificationType: 'announcement_reminder',
			});
			dispatched.push({ id: row.id, ...summary });
		}

		return {
			date: tomorrowWib,
			processed: dispatched.length,
			dispatched,
		};
	},

	/**
	 * Sends batched emails through the Resend HTTP API. Never throws.
	 * @param recipients Recipient objects containing email addresses.
	 * @param subject Email subject line.
	 * @param html Pre-escaped HTML email body.
	 * @param text Plain-text fallback body.
	 */
	async sendEmails(
		recipients: Array<{ email: string }>,
		subject: string,
		html: string,
		text: string,
	): Promise<EmailDeliverySummary> {
		const apiKey = process.env.RESEND_API_KEY;
		const from = process.env.EMAIL_FROM;
		if (!apiKey || !from) {
			return { status: 'skipped_unconfigured', sent: 0, failed: 0 };
		}

		const uniqueEmails = [
			...new Set(
				recipients.map((r) => r.email.trim().toLowerCase()).filter(Boolean),
			),
		];
		if (uniqueEmails.length === 0) {
			return { status: 'skipped_no_recipients', sent: 0, failed: 0 };
		}

		const overrideTo =
			process.env.NODE_ENV !== 'production'
				? process.env.EMAIL_OVERRIDE_TO?.trim().toLowerCase()
				: '';
		const targetEmails = overrideTo ? [overrideTo] : uniqueEmails;
		const finalSubject = overrideTo ? `[DEV] ${subject}` : subject;

		let sent = 0;
		let failed = 0;

		for (const chunk of chunkItems(targetEmails, RESEND_BATCH_LIMIT)) {
			try {
				const response = await fetch(RESEND_BATCH_EMAIL_URL, {
					method: 'POST',
					headers: {
						Authorization: `Bearer ${apiKey}`,
						'Content-Type': 'application/json',
					},
					body: JSON.stringify(
						chunk.map((to) => ({
							from,
							to: [to],
							subject: finalSubject,
							html,
							text,
						})),
					),
				});

				if (!response.ok) {
					failed += chunk.length;
					continue;
				}
				sent += chunk.length;
			} catch (error) {
				console.warn(
					'[notifications] Resend batch send failed:',
					error instanceof Error ? error.message : 'Unknown error',
				);
				failed += chunk.length;
			}
		}

		return {
			status: failed === 0 ? 'sent' : sent > 0 ? 'partial' : 'failed',
			sent,
			failed,
		};
	},

	/**
	 * Sends mobile push notifications via FCM HTTP v1 and prunes unregistered tokens.
	 * Never throws.
	 * @param tokens Unique FCM device registration tokens.
	 * @param title Notification title.
	 * @param body Notification body text.
	 * @param data Optional string key/value metadata payload.
	 */
	async sendPushToTokens(
		tokens: string[],
		title: string,
		body: string,
		data?: Record<string, string>,
	): Promise<PushDeliverySummary> {
		const projectId = process.env.FCM_PROJECT_ID;
		const clientEmail = process.env.FCM_CLIENT_EMAIL;
		const privateKey = process.env.FCM_PRIVATE_KEY;

		if (!projectId || !clientEmail || !privateKey) {
			return { status: 'skipped_unconfigured', sent: 0, failed: 0, pruned: 0 };
		}

		if (tokens.length === 0) {
			return {
				status: 'skipped_no_recipients',
				sent: 0,
				failed: 0,
				pruned: 0,
			};
		}

		let accessToken: string;
		try {
			accessToken = await this.resolveFcmAccessToken(clientEmail, privateKey);
		} catch (error) {
			console.warn(
				'[notifications] FCM auth failed:',
				error instanceof Error ? error.message : 'Unknown error',
			);
			return { status: 'failed', sent: 0, failed: tokens.length, pruned: 0 };
		}

		const endpoint = `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/messages:send`;
		const truncatedBody = body.length > 200 ? `${body.slice(0, 197)}...` : body;
		const staleTokens: string[] = [];

		const results = await Promise.allSettled(
			tokens.map(async (token) => {
				const response = await fetch(endpoint, {
					method: 'POST',
					headers: {
						Authorization: `Bearer ${accessToken}`,
						'Content-Type': 'application/json',
					},
					body: JSON.stringify({
						message: {
							token,
							notification: {
								title,
								body: truncatedBody,
							},
							...(data ? { data } : {}),
						},
					}),
				});

				if (response.ok) {
					return true;
				}

				const errorText = await response.text().catch(() => '');
				if (response.status === 404 || errorText.includes('UNREGISTERED')) {
					staleTokens.push(token);
				}
				return false;
			}),
		);

		let sent = 0;
		let failed = 0;
		for (const result of results) {
			if (result.status === 'fulfilled' && result.value) {
				sent += 1;
			} else {
				failed += 1;
			}
		}

		if (staleTokens.length > 0) {
			await db.delete(pushTokens).where(inArray(pushTokens.token, staleTokens));
		}

		return {
			status: failed === 0 ? 'sent' : sent > 0 ? 'partial' : 'failed',
			sent,
			failed,
			pruned: staleTokens.length,
		};
	},

	/**
	 * Exchanges a signed service-account JWT for an FCM OAuth2 access token with caching.
	 * @param clientEmail Firebase service account email.
	 * @param privateKeyPem Firebase service account PEM private key.
	 */
	async resolveFcmAccessToken(clientEmail: string, privateKeyPem: string) {
		const nowMs = Date.now();
		if (
			cachedFcmToken &&
			cachedFcmToken.expiresAtMs - nowMs > FCM_TOKEN_REFRESH_BUFFER_MS
		) {
			return cachedFcmToken.token;
		}

		const assertion = signGoogleServiceAccountJwt(
			clientEmail,
			privateKeyPem,
			FCM_SCOPE,
			Math.floor(nowMs / 1000),
		);

		const response = await fetch(GOOGLE_OAUTH_TOKEN_URL, {
			method: 'POST',
			headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
			body: new URLSearchParams({
				grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
				assertion,
			}),
		});

		if (!response.ok) {
			throw new Error(
				`Google OAuth token exchange failed (${response.status})`,
			);
		}

		const payload = (await response.json()) as {
			access_token?: string;
			expires_in?: number;
		};
		if (!payload.access_token) {
			throw new Error('Google OAuth response missing access_token.');
		}

		cachedFcmToken = {
			token: payload.access_token,
			expiresAtMs: nowMs + (payload.expires_in ?? 3_600) * 1000,
		};
		return payload.access_token;
	},

	/**
	 * Clears the cached FCM access token (used when credentials change or in tests).
	 */
	clearFcmTokenCache() {
		cachedFcmToken = null;
	},
};

interface InboxEntryInput {
	userId: string;
	type:
		| 'announcement'
		| 'announcement_reminder'
		| 'checkin_reminder'
		| 'journal_reminder'
		| 'badge_awarded';
	title: string;
	body: string;
	data?: Record<string, unknown>;
}

interface AnnouncementNotificationPayload {
	id: string;
	title: string;
	content: string;
}

interface AnnouncementDispatchOptions {
	titlePrefix?: string;
	subjectPrefix?: string;
	notificationType?: 'announcement' | 'announcement_reminder';
}

interface EmailDeliverySummary {
	status:
		| 'sent'
		| 'partial'
		| 'failed'
		| 'skipped_unconfigured'
		| 'skipped_no_recipients';
	sent: number;
	failed: number;
}

interface PushDeliverySummary extends EmailDeliverySummary {
	pruned: number;
}
