import { and, asc, eq, gte, type SQL } from 'drizzle-orm';
import { db } from '../../lib/db';
import { events } from '../../lib/db/schema/gamification';
import {
	findOverlappingEvents,
	invalidateMultiplierCache,
} from '../../lib/gamification/multiplier-cache';
import { AppError } from '../../lib/utils/errors';
import type {
	CreateEventInput,
	ListEventsQuery,
	UpdateEventInput,
} from './model';

export const Events = {
	/**
	 * Lists active and upcoming multiplier events (or all when `includePast=true`).
	 * @param query Optional `includePast` and `targetModule` filters.
	 */
	async list(query: ListEventsQuery) {
		const now = new Date();
		const conditions: SQL[] = [];
		if (!query.includePast) {
			conditions.push(gte(events.endsAt, now));
		}
		if (query.targetModule) {
			conditions.push(eq(events.targetModule, query.targetModule));
		}

		const rows = await db
			.select()
			.from(events)
			.where(conditions.length > 0 ? and(...conditions) : undefined)
			.orderBy(asc(events.startsAt));

		return rows.map((row) => this.formatEvent(row, now));
	},

	/**
	 * Creates a time-bounded multiplier event and returns non-blocking overlap warnings.
	 * @param actorId Authenticated creator UUID.
	 * @param input Validated event payload.
	 */
	async create(actorId: string, input: CreateEventInput) {
		if (input.endsAt <= input.startsAt) {
			throw new AppError('BAD_REQUEST', 'endsAt must be after startsAt.');
		}

		const warnings = await findOverlappingEvents({
			startsAt: input.startsAt,
			endsAt: input.endsAt,
			targetModule: input.targetModule,
		});

		const [created] = await db
			.insert(events)
			.values({
				name: input.name.trim(),
				description: input.description?.trim() || null,
				multiplier: input.multiplier.toFixed(2),
				targetModule: input.targetModule,
				startsAt: input.startsAt,
				endsAt: input.endsAt,
				createdBy: actorId,
			})
			.returning();

		if (!created) {
			throw new AppError('INTERNAL_SERVER_ERROR', 'Failed to create event.');
		}

		invalidateMultiplierCache();
		return {
			event: this.formatEvent(created, new Date()),
			warnings,
		};
	},

	/**
	 * Updates an existing multiplier event and returns non-blocking overlap warnings.
	 * @param id Event UUID.
	 * @param input Partial validated event payload.
	 */
	async update(id: string, input: UpdateEventInput) {
		const [existing] = await db
			.select()
			.from(events)
			.where(eq(events.id, id))
			.limit(1);

		if (!existing) {
			throw new AppError('NOT_FOUND', 'Event not found.');
		}

		const nextStartsAt = input.startsAt ?? existing.startsAt;
		const nextEndsAt = input.endsAt ?? existing.endsAt;
		const nextTargetModule = input.targetModule ?? existing.targetModule;

		if (nextEndsAt <= nextStartsAt) {
			throw new AppError('BAD_REQUEST', 'endsAt must be after startsAt.');
		}

		const warnings = await findOverlappingEvents({
			startsAt: nextStartsAt,
			endsAt: nextEndsAt,
			targetModule: nextTargetModule,
			excludeId: id,
		});

		const [updated] = await db
			.update(events)
			.set({
				...(input.name !== undefined ? { name: input.name.trim() } : {}),
				...(input.description !== undefined
					? { description: input.description?.trim() || null }
					: {}),
				...(input.multiplier !== undefined
					? { multiplier: input.multiplier.toFixed(2) }
					: {}),
				...(input.targetModule !== undefined
					? { targetModule: input.targetModule }
					: {}),
				startsAt: nextStartsAt,
				endsAt: nextEndsAt,
			})
			.where(eq(events.id, id))
			.returning();

		if (!updated) {
			throw new AppError('NOT_FOUND', 'Event not found.');
		}

		invalidateMultiplierCache();
		return {
			event: this.formatEvent(updated, new Date()),
			warnings,
		};
	},

	/**
	 * Deletes a multiplier event by ID.
	 * @param id Event UUID.
	 */
	async remove(id: string) {
		const [deleted] = await db
			.delete(events)
			.where(eq(events.id, id))
			.returning({ id: events.id });

		if (!deleted) {
			throw new AppError('NOT_FOUND', 'Event not found.');
		}

		invalidateMultiplierCache();
		return {
			id: deleted.id,
			deleted: true as const,
		};
	},

	/**
	 * Serializes a DB event row with numeric multiplier and live `isActive` flag.
	 * @param row Persisted event row.
	 * @param now Reference timestamp.
	 */
	formatEvent(row: typeof events.$inferSelect, now: Date) {
		return {
			id: row.id,
			name: row.name,
			description: row.description,
			multiplier: Number(row.multiplier),
			targetModule: row.targetModule,
			startsAt: row.startsAt,
			endsAt: row.endsAt,
			isActive: row.startsAt <= now && row.endsAt >= now,
			createdBy: row.createdBy,
			createdAt: row.createdAt,
		};
	},
};
