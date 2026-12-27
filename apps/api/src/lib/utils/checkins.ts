import {
	CHECKIN_MAX_POINTS,
	CHECKIN_WINDOWS,
	CHECKIN_XP_LATE,
	CHECKIN_XP_ON_TIME,
} from '#lib/constants';
import { diffDays } from './time';

/**
 * Selects the check-in mode and window for the given day type.
 * @param isHolidayOrWeekend True when today is a weekend or configured holiday.
 * @returns Check-in window metadata (`attendance` or `early_wake`).
 */
export function resolveCheckinWindow(isHolidayOrWeekend: boolean) {
	return isHolidayOrWeekend
		? CHECKIN_WINDOWS.early_wake
		: CHECKIN_WINDOWS.attendance;
}

/**
 * Evaluates whether a check-in window is open and computes lateness, points, and XP.
 * @param window Active check-in window definition.
 * @param wibMinutes Elapsed minutes since WIB midnight.
 * @returns Window-closed flag or calculated check-in scoring details.
 */
export function evaluateCheckin(window: CheckinWindow, wibMinutes: number) {
	if (wibMinutes < window.openMinute) {
		return { open: false as const };
	}

	const minutesLate = wibMinutes - window.cutoffMinute;
	const isLate = minutesLate > 0;
	const hoursLate = isLate ? Math.ceil(minutesLate / 60) : 0;

	return {
		open: true as const,
		isLate,
		points: Math.max(0, CHECKIN_MAX_POINTS - hoursLate),
		xpEarned: isLate ? CHECKIN_XP_LATE : CHECKIN_XP_ON_TIME,
	};
}

/**
 * Computes the next streak count and freeze consumption for a check-in.
 * @param options Current streak state, check-in date, lateness, and prior check-in.
 * @returns Updated streak count, consumed freeze count, and freeze-used flag.
 */
export function computeStreakUpdate(options: StreakUpdateOptions) {
	if (options.isLate) {
		return {
			newStreak: 0,
			freezesConsumed: 0,
			freezeUsed: false,
		};
	}

	if (!options.lastCheckin) {
		return {
			newStreak: 1,
			freezesConsumed: 0,
			freezeUsed: false,
		};
	}

	const missedDays = diffDays(options.lastCheckin.date, options.today) - 1;
	if (missedDays <= 0) {
		return {
			newStreak: options.lastCheckin.isLate ? 1 : options.currentStreak + 1,
			freezesConsumed: 0,
			freezeUsed: false,
		};
	}

	if (
		!options.lastCheckin.isLate &&
		options.currentStreak > 0 &&
		options.streakFreezes >= missedDays
	) {
		return {
			newStreak: options.currentStreak + 1,
			freezesConsumed: missedDays,
			freezeUsed: true,
		};
	}

	return {
		newStreak: 1,
		freezesConsumed: 0,
		freezeUsed: false,
	};
}

type CheckinWindow = (typeof CHECKIN_WINDOWS)[keyof typeof CHECKIN_WINDOWS];

interface StreakUpdateOptions {
	today: string;
	isLate: boolean;
	currentStreak: number;
	streakFreezes: number;
	lastCheckin: {
		date: string;
		isLate: boolean;
	} | null;
}
