import { diffDays, shiftDateString, toWibDateString } from './time';

/**
 * Resolves the highest active multiplier from a list of matching event rows (`>= 1`).
 * @param events Active event rows containing numeric or decimal string multipliers.
 */
export function resolveMaxMultiplier(
	events: Array<{ multiplier: string | number }>,
) {
	if (events.length === 0) {
		return 1;
	}
	let max = 1;
	for (const event of events) {
		const value = Number(event.multiplier);
		if (Number.isFinite(value) && value > max) {
			max = value;
		}
	}
	return max;
}

/**
 * Applies an event multiplier to a base XP reward using nearest integer rounding.
 * @param baseXp Unmodified XP reward.
 * @param multiplier Effective event multiplier (`>= 1`).
 */
export function applyEventMultiplier(baseXp: number, multiplier: number) {
	return Math.round(baseXp * multiplier);
}

/**
 * Checks whether two events overlap in both time window and affected module.
 * @param first First event window and target module.
 * @param second Second event window and target module.
 */
export function eventsOverlap(
	first: EventOverlapCandidate,
	second: EventOverlapCandidate,
) {
	const timeIntersects =
		first.startsAt.getTime() < second.endsAt.getTime() &&
		second.startsAt.getTime() < first.endsAt.getTime();
	if (!timeIntersects) {
		return false;
	}
	return (
		first.targetModule === second.targetModule ||
		first.targetModule === 'all' ||
		second.targetModule === 'all'
	);
}

/**
 * Sorts leaderboard entries by score DESC, tieBreakerTs ASC, displayName ASC and assigns ranks.
 * @param entries Raw student standings for a category and month.
 */
export function sortLeaderboardEntries(entries: LeaderboardCandidate[]) {
	const sorted = [...entries].sort((a, b) => {
		if (b.score !== a.score) {
			return b.score - a.score;
		}
		const tsDiff = a.tieBreakerTs.getTime() - b.tieBreakerTs.getTime();
		if (tsDiff !== 0) {
			return tsDiff;
		}
		return a.displayName.localeCompare(b.displayName);
	});

	return sorted.map((entry, idx) => ({
		...entry,
		nis: entry.nis ?? null,
		rank: idx + 1,
	}));
}

/**
 * Computes the previous WIB calendar month string (`YYYY-MM`) relative to `now`.
 * @param now Reference timestamp.
 */
export function getPreviousWibMonth(now = new Date()) {
	const todayWib = toWibDateString(now);
	const year = Number(todayWib.slice(0, 4));
	const month = Number(todayWib.slice(5, 7));
	if (month === 1) {
		return `${year - 1}-12`;
	}
	return `${year}-${String(month - 1).padStart(2, '0')}`;
}

/**
 * Returns inclusive date strings and UTC timestamps for a WIB calendar month (`YYYY-MM`).
 * @param month Target month string in `YYYY-MM` format.
 */
export function getWibMonthUtcBounds(month: string) {
	const year = Number(month.slice(0, 4));
	const monthIndex = Number(month.slice(5, 7)) - 1;
	const startDate = `${month}-01`;
	const nextMonthStart = new Date(Date.UTC(year, monthIndex + 1, 1))
		.toISOString()
		.slice(0, 10);
	const endDate = shiftDateString(nextMonthStart, -1);

	return {
		startDate,
		endDate,
		startUtc: new Date(`${startDate}T00:00:00.000+07:00`),
		endUtc: new Date(`${endDate}T23:59:59.999+07:00`),
	};
}

/**
 * Computes a read-only Duolingo-style streak alert (`none`, `frozen`, or `lost`)
 * for the user's first check-in screen load of the day.
 * @param options Today's WIB date, current streak/freeze state, and check-in history.
 */
export function computeStreakAlert(options: StreakAlertOptions) {
	if (options.todayCheckin) {
		if (options.todayCheckin.freezeUsed) {
			const freezesUsed = options.previousCheckin
				? Math.max(1, diffDays(options.previousCheckin.date, options.today) - 1)
				: 1;
			return {
				kind: 'frozen' as const,
				previousStreak: Math.max(0, options.streakCount - 1),
				freezesUsed,
				freezesRemaining: options.streakFreezes,
			};
		}
		return {
			kind: 'none' as const,
			previousStreak: options.streakCount,
			freezesUsed: 0,
			freezesRemaining: options.streakFreezes,
		};
	}

	if (
		!options.previousCheckin ||
		options.previousCheckin.isLate ||
		options.streakCount <= 0
	) {
		return {
			kind: 'none' as const,
			previousStreak: options.streakCount,
			freezesUsed: 0,
			freezesRemaining: options.streakFreezes,
		};
	}

	const missedDays = diffDays(options.previousCheckin.date, options.today) - 1;
	if (missedDays <= 0) {
		return {
			kind: 'none' as const,
			previousStreak: options.streakCount,
			freezesUsed: 0,
			freezesRemaining: options.streakFreezes,
		};
	}

	if (options.streakFreezes >= missedDays) {
		return {
			kind: 'frozen' as const,
			previousStreak: options.streakCount,
			freezesUsed: missedDays,
			freezesRemaining: options.streakFreezes - missedDays,
		};
	}

	return {
		kind: 'lost' as const,
		previousStreak: options.streakCount,
		freezesUsed: 0,
		freezesRemaining: options.streakFreezes,
	};
}

interface EventOverlapCandidate {
	startsAt: Date;
	endsAt: Date;
	targetModule: string;
}

interface LeaderboardCandidate {
	userId: string;
	username: string;
	displayName: string;
	nis?: string | null;
	avatarUrl: string | null;
	score: number;
	tieBreakerTs: Date;
}

interface StreakAlertOptions {
	today: string;
	streakCount: number;
	streakFreezes: number;
	todayCheckin: { freezeUsed: boolean } | null;
	previousCheckin: { date: string; isLate: boolean } | null;
}
