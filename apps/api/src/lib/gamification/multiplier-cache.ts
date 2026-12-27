import { and, gte, inArray, lte, ne } from 'drizzle-orm';
import { MULTIPLIER_CACHE_TTL_MS } from '#lib/constants';
import { db } from '#lib/db/index';
import { events } from '#lib/db/schema/gamification';
import { eventsOverlap, resolveMaxMultiplier } from '#lib/utils/gamification';

// ponytail: single-process 30s cache invalidated on Events writes; move to Redis if running multiple API replicas.
const multiplierCache = new Map<
	MultiplierModule,
	{ value: number; expiresAtMs: number }
>();

/**
 * Clears cached active event multipliers after any event mutation.
 */
export function invalidateMultiplierCache() {
	multiplierCache.clear();
}

/**
 * Returns the highest active event multiplier (`>= 1`) matching `targetModule` or `'all'`.
 * Uses a 30s in-memory cache invalidated on event create/update/delete.
 * @param targetModule Affected feature module (`journal`, `checkin`, or `assignment`).
 * @param now Reference timestamp (bypasses cache when overridden significantly in tests).
 */
export async function getActiveMultiplier(
	targetModule: MultiplierModule,
	now = new Date(),
) {
	const nowMs = now.getTime();
	const isRealTime = Math.abs(nowMs - Date.now()) < 5_000;

	if (isRealTime) {
		const cached = multiplierCache.get(targetModule);
		if (cached && cached.expiresAtMs > nowMs) {
			return cached.value;
		}
	}

	const activeEvents = await db
		.select({ multiplier: events.multiplier })
		.from(events)
		.where(
			and(
				lte(events.startsAt, now),
				gte(events.endsAt, now),
				inArray(events.targetModule, [targetModule, 'all']),
			),
		);

	const value = resolveMaxMultiplier(activeEvents);
	if (isRealTime) {
		multiplierCache.set(targetModule, {
			value,
			expiresAtMs: nowMs + MULTIPLIER_CACHE_TTL_MS,
		});
	}
	return value;
}

/**
 * Finds overlapping events on conflicting module scopes and returns human-readable warnings.
 * Never blocks creation or updates because runtime uses the highest active multiplier.
 * @param candidate Proposed event window, module scope, and optional excluded event ID.
 */
export async function findOverlappingEvents(candidate: {
	startsAt: Date;
	endsAt: Date;
	targetModule: string;
	excludeId?: string;
}) {
	const existing = await db
		.select({
			id: events.id,
			name: events.name,
			multiplier: events.multiplier,
			targetModule: events.targetModule,
			startsAt: events.startsAt,
			endsAt: events.endsAt,
		})
		.from(events)
		.where(
			candidate.excludeId
				? and(
						ne(events.id, candidate.excludeId),
						lte(events.startsAt, candidate.endsAt),
						gte(events.endsAt, candidate.startsAt),
					)
				: and(
						lte(events.startsAt, candidate.endsAt),
						gte(events.endsAt, candidate.startsAt),
					),
		);

	const warnings: string[] = [];
	for (const row of existing) {
		if (eventsOverlap(candidate, row)) {
			warnings.push(
				`Overlaps with "${row.name}" (${row.targetModule}, ${Number(row.multiplier)}x, ${row.startsAt.toISOString()} – ${row.endsAt.toISOString()}). Highest active multiplier will apply.`,
			);
		}
	}
	return warnings;
}

type MultiplierModule = 'journal' | 'checkin' | 'assignment';
