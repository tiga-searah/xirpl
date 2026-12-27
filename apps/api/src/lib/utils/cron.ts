import { WIB_OFFSET_MINUTES } from '#lib/constants';

/**
 * Converts a fixed WIB (`UTC+7`) clock time into a daily 5-field cron expression
 * evaluated in the process local timezone.
 * @param wibHour Hour in WIB (`0..23`).
 * @param wibMinute Minute in WIB (`0..59`).
 * @returns Daily cron expression (`M H * * *`) for `Bun.cron`.
 */
export function wibTimeToLocalCron(wibHour: number, wibMinute: number) {
	const utcRef = new Date(
		Date.UTC(2026, 0, 15, wibHour, wibMinute) - WIB_OFFSET_MINUTES * 60_000,
	);
	return `${utcRef.getMinutes()} ${utcRef.getHours()} * * *`;
}

/**
 * Computes inclusive UTC start/end Date bounds for a WIB (`UTC+7`) calendar day.
 * @param wibDateStr Calendar date string in `YYYY-MM-DD` format.
 * @returns Inclusive start and end timestamps in UTC.
 */
export function getWibDayUtcBounds(wibDateStr: string) {
	return {
		start: new Date(`${wibDateStr}T00:00:00.000+07:00`),
		end: new Date(`${wibDateStr}T23:59:59.999+07:00`),
	};
}

/**
 * Checks whether a student's daily journal has no saved module entries yet.
 * @param journal Hydrated habit journal row for the day, or undefined when none exists.
 * @returns True when no journal row exists or all three modules are empty.
 */
export function isJournalEmptyForReminder(
	journal: JournalReminderCandidate | undefined,
) {
	if (!journal) {
		return true;
	}
	return (
		journal.worshipEntries.length === 0 &&
		journal.exerciseEntry === null &&
		journal.studyEntry === null
	);
}

/**
 * Typed access to Bun 1.5.0 native `Bun.cron` without shadowing `@types/bun`.
 * @param expression 5-field cron expression in the process local timezone.
 * @param handler Callback executed on each scheduled tick.
 */
export function scheduleBunCron(expression: string, handler: () => unknown) {
	if (!('cron' in Bun) || typeof Bun.cron !== 'function') {
		throw new Error('Bun.cron is unavailable in this runtime.');
	}
	// @types/bun 1.5.0 does not yet declare Bun.cron.
	const registerCron = Bun.cron as BunCronFn;
	return registerCron(expression, handler);
}

interface BunCronJob {
	readonly cron: string;
	ref(): void;
	unref(): void;
	stop(): void;
}

interface BunCronFn {
	(expression: string, handler: () => unknown): BunCronJob;
	parse(expression: string, from?: Date | number): Date | null;
	remove(title: string): Promise<void>;
}

interface JournalReminderCandidate {
	worshipEntries: unknown[];
	exerciseEntry: unknown | null;
	studyEntry: unknown | null;
}
