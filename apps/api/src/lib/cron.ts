import { Notifications } from '../routes/notifications/service';
import { Storage } from '../routes/storage/service';
import {
	ANNOUNCEMENT_REMINDER_WIB,
	CHECKIN_REMINDER_WEEKDAY_WIB,
	CHECKIN_REMINDER_WEEKEND_WIB,
	JOURNAL_REMINDER_WIB,
	MONTHLY_ARCHIVE_WIB,
	STORAGE_ORPHAN_SWEEP_WIB,
} from './constants';
import { archivePreviousMonthLeaderboards } from './gamification/engine';
import { scheduleBunCron, wibTimeToLocalCron } from './utils/cron';
import { toWibDateString } from './utils/time';

/**
 * Registers the four WIB-scheduled notification cron jobs using native `Bun.cron`.
 * Call only from the server entrypoint (`src/index.ts`) so tests stay timer-free.
 * @returns Handle whose `stop()` cancels all scheduled jobs.
 */
export function startCronJobs() {
	const jobs = [
		scheduleBunCron(
			wibTimeToLocalCron(
				CHECKIN_REMINDER_WEEKEND_WIB.hour,
				CHECKIN_REMINDER_WEEKEND_WIB.minute,
			),
			async () => {
				try {
					await Notifications.sendCheckinReminder('weekend_or_holiday');
				} catch (error) {
					console.error(
						'[cron] weekend/holiday check-in reminder failed:',
						error,
					);
				}
			},
		),
		scheduleBunCron(
			wibTimeToLocalCron(
				CHECKIN_REMINDER_WEEKDAY_WIB.hour,
				CHECKIN_REMINDER_WEEKDAY_WIB.minute,
			),
			async () => {
				try {
					await Notifications.sendCheckinReminder('weekday');
				} catch (error) {
					console.error('[cron] weekday check-in reminder failed:', error);
				}
			},
		),
		scheduleBunCron(
			wibTimeToLocalCron(
				ANNOUNCEMENT_REMINDER_WIB.hour,
				ANNOUNCEMENT_REMINDER_WIB.minute,
			),
			async () => {
				try {
					await Notifications.sendDueAnnouncementReminders();
				} catch (error) {
					console.error('[cron] announcement reminder failed:', error);
				}
			},
		),
		scheduleBunCron(
			wibTimeToLocalCron(
				JOURNAL_REMINDER_WIB.hour,
				JOURNAL_REMINDER_WIB.minute,
			),
			async () => {
				try {
					await Notifications.sendDailyJournalReminder();
				} catch (error) {
					console.error('[cron] daily journal reminder failed:', error);
				}
			},
		),
		scheduleBunCron(
			wibTimeToLocalCron(MONTHLY_ARCHIVE_WIB.hour, MONTHLY_ARCHIVE_WIB.minute),
			async () => {
				if (!toWibDateString().endsWith('-01')) {
					return;
				}
				try {
					await archivePreviousMonthLeaderboards();
				} catch (error) {
					console.error('[cron] monthly leaderboard archive failed:', error);
				}
			},
		),
		scheduleBunCron(
			wibTimeToLocalCron(
				STORAGE_ORPHAN_SWEEP_WIB.hour,
				STORAGE_ORPHAN_SWEEP_WIB.minute,
			),
			async () => {
				try {
					await Storage.sweepOrphans();
				} catch (error) {
					console.error('[cron] storage orphan sweep failed:', error);
				}
			},
		),
	];

	return {
		count: jobs.length,
		stop() {
			for (const job of jobs) {
				job.stop();
			}
		},
	};
}
