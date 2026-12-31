import {
	CHECKIN_MAX_POINTS,
	CHECKIN_WINDOWS,
	CHECKIN_XP_LATE,
	CHECKIN_XP_ON_TIME,
} from '#lib/constants';
import { diffDays, getWibMinutes, toWibDateString } from './time';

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
 * Evaluates idempotent daily streak freeze/reset settlement (run on app open or before check-in).
 * Updates only when freezes are consumed for unsettled missed/late days or when a streak is lost.
 */
export function evaluateDailyStreakSettlement(options: DailySettlementOptions) {
	const settledDate = options.streakUpdatedAt
		? toWibDateString(options.streakUpdatedAt)
		: null;
	const settledMinutes = options.streakUpdatedAt
		? getWibMinutes(options.streakUpdatedAt)
		: -1;
	const todayAlreadyFrozen =
		settledDate === options.today && settledMinutes > options.cutoffMinute;

	if (options.hasTodayCheckin) {
		return {
			changed: false,
			newStreak: options.currentStreak,
			newFreezes: options.streakFreezes,
			freezesConsumed: 0,
			freezeUsedToday: false,
			lostToday: false,
			kind: 'none' as const,
			previousStreak: options.currentStreak,
		};
	}

	if (options.currentStreak <= 0) {
		const lostToday = settledDate === options.today;
		return {
			changed: false,
			newStreak: 0,
			newFreezes: options.streakFreezes,
			freezesConsumed: 0,
			freezeUsedToday: false,
			lostToday,
			kind: lostToday ? ('lost' as const) : ('none' as const),
			previousStreak: 0,
		};
	}

	if (!options.lastCheckin) {
		return {
			changed: false,
			newStreak: options.currentStreak,
			newFreezes: options.streakFreezes,
			freezesConsumed: 0,
			freezeUsedToday: todayAlreadyFrozen,
			lostToday: false,
			kind: todayAlreadyFrozen ? ('frozen' as const) : ('none' as const),
			previousStreak: options.currentStreak,
		};
	}

	// Only count past missed days after the later of `lastCheckin.date` and the last settled day.
	let unsettledPastDays = 0;
	if (settledDate === options.today) {
		unsettledPastDays = 0;
	} else {
		const baseline =
			settledDate && settledDate > options.lastCheckin.date
				? settledDate
				: options.lastCheckin.date;
		unsettledPastDays = Math.max(0, diffDays(baseline, options.today) - 1);
	}

	const todayNeedsFreeze = options.nowIsPastCutoff && !todayAlreadyFrozen;
	const neededFreezes = unsettledPastDays + (todayNeedsFreeze ? 1 : 0);
	const previousDayWasFrozen =
		settledDate !== null &&
		settledDate < options.today &&
		settledDate > options.lastCheckin.date;

	if (neededFreezes <= 0) {
		const isFrozen = todayAlreadyFrozen || previousDayWasFrozen;
		return {
			changed: false,
			newStreak: options.currentStreak,
			newFreezes: options.streakFreezes,
			freezesConsumed: 0,
			freezeUsedToday: todayAlreadyFrozen,
			lostToday: false,
			kind: isFrozen ? ('frozen' as const) : ('none' as const),
			previousStreak: options.currentStreak,
		};
	}

	if (options.streakFreezes >= neededFreezes) {
		return {
			changed: true,
			newStreak: options.currentStreak,
			newFreezes: options.streakFreezes - neededFreezes,
			freezesConsumed: neededFreezes,
			freezeUsedToday: todayNeedsFreeze || todayAlreadyFrozen,
			lostToday: false,
			kind: 'frozen' as const,
			previousStreak: options.currentStreak,
		};
	}

	return {
		changed: true,
		newStreak: 0,
		newFreezes: 0,
		freezesConsumed: options.streakFreezes,
		freezeUsedToday: false,
		lostToday: true,
		kind: 'lost' as const,
		previousStreak: options.currentStreak,
	};
}

/**
 * Computes the next streak count and freeze consumption for a check-in.
 * Runs daily settlement first so late check-ins respect today's freeze or lost-today recovery.
 */
export function computeStreakUpdate(options: StreakUpdateOptions) {
	const cutoffMinute =
		options.cutoffMinute ?? CHECKIN_WINDOWS.attendance.cutoffMinute;
	const settlement = evaluateDailyStreakSettlement({
		today: options.today,
		cutoffMinute,
		nowIsPastCutoff: options.isLate,
		currentStreak: options.currentStreak,
		streakFreezes: options.streakFreezes,
		streakUpdatedAt: options.streakUpdatedAt ?? null,
		hasTodayCheckin: false,
		lastCheckin: options.lastCheckin,
	});

	if (options.isLate) {
		if (settlement.lostToday) {
			return {
				newStreak: 1,
				freezesConsumed: settlement.freezesConsumed,
				freezeUsed: false,
			};
		}
		return {
			newStreak: settlement.newStreak,
			freezesConsumed: settlement.freezesConsumed,
			freezeUsed: settlement.freezeUsedToday,
		};
	}

	// On-time check-in always advances streak by +1 from the settled base (0 -> 1, 2 -> 3, etc.).
	return {
		newStreak: settlement.newStreak + 1,
		freezesConsumed: settlement.freezesConsumed,
		freezeUsed: settlement.freezesConsumed > 0 || settlement.freezeUsedToday,
	};
}

type CheckinWindow = (typeof CHECKIN_WINDOWS)[keyof typeof CHECKIN_WINDOWS];

interface DailySettlementOptions {
	today: string;
	cutoffMinute: number;
	nowIsPastCutoff: boolean;
	currentStreak: number;
	streakFreezes: number;
	streakUpdatedAt: Date | null;
	hasTodayCheckin: boolean;
	lastCheckin: {
		date: string;
		isLate: boolean;
	} | null;
}

interface StreakUpdateOptions {
	today: string;
	isLate: boolean;
	cutoffMinute?: number;
	currentStreak: number;
	streakFreezes: number;
	streakUpdatedAt?: Date | null;
	lastCheckin: {
		date: string;
		isLate: boolean;
	} | null;
}
