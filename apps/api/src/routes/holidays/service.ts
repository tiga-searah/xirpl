import { and, asc, eq, gte, lte } from 'drizzle-orm';
import { holidaysCache } from '../../lib/cache';
import { HOLIDAYS_API_URL } from '../../lib/constants';
import { db } from '../../lib/db';
import { holidays } from '../../lib/db/schema/checkins';
import { AppError, isUniqueViolation } from '../../lib/utils/errors';
import { toWibDateString } from '../../lib/utils/time';
import type {
	CreateHolidayInput,
	ListHolidaysQuery,
	UpdateHolidayInput,
} from './model';

export const Holidays = {
	/**
	 * Lists configured holidays filtered by optional year and source.
	 * @param query Optional year and source filter parameters.
	 * @returns Holidays ordered by date ascending.
	 */
	async list(query: ListHolidaysQuery) {
		const cacheKey = `${query.year ?? 'all'}:${query.source ?? 'all'}`;
		const cached = holidaysCache.get(cacheKey) as
			| (typeof holidays.$inferSelect)[]
			| undefined;
		if (cached) {
			return cached;
		}

		const conditions = [];
		if (query.year) {
			conditions.push(gte(holidays.date, `${query.year}-01-01`));
			conditions.push(lte(holidays.date, `${query.year}-12-31`));
		}
		if (query.source) {
			conditions.push(eq(holidays.source, query.source));
		}

		const rows = await db
			.select()
			.from(holidays)
			.where(conditions.length > 0 ? and(...conditions) : undefined)
			.orderBy(asc(holidays.date));
		holidaysCache.set(cacheKey, rows);
		return rows;
	},

	/**
	 * Creates a manual holiday record for a unique date.
	 * @param actorId Authenticated user ID creating the holiday.
	 * @param input Validated holiday date and name.
	 * @returns Created holiday record.
	 */
	async create(actorId: string, input: CreateHolidayInput) {
		try {
			const [created] = await db
				.insert(holidays)
				.values({
					date: input.date,
					name: input.name.trim(),
					source: 'manual',
					createdBy: actorId,
				})
				.returning();

			if (!created) {
				throw new AppError(
					'INTERNAL_SERVER_ERROR',
					'Failed to create holiday.',
				);
			}

			holidaysCache.clear();
			return created;
		} catch (error) {
			if (isUniqueViolation(error)) {
				throw new AppError(
					'CONFLICT',
					'A holiday already exists for this date.',
				);
			}
			throw error;
		}
	},

	/**
	 * Updates an existing holiday's date or name.
	 * @param id Target holiday UUID.
	 * @param input Partial holiday update payload.
	 * @returns Updated holiday record.
	 */
	async update(id: string, input: UpdateHolidayInput) {
		const updates: {
			date?: string;
			name?: string;
		} = {};

		if (input.date !== undefined) updates.date = input.date;
		if (input.name !== undefined) updates.name = input.name.trim();

		if (Object.keys(updates).length === 0) {
			const [existing] = await db
				.select()
				.from(holidays)
				.where(eq(holidays.id, id))
				.limit(1);

			if (!existing) {
				throw new AppError('NOT_FOUND', 'Holiday not found.');
			}

			return existing;
		}

		try {
			const [updated] = await db
				.update(holidays)
				.set(updates)
				.where(eq(holidays.id, id))
				.returning();

			if (!updated) {
				throw new AppError('NOT_FOUND', 'Holiday not found.');
			}

			holidaysCache.clear();
			return updated;
		} catch (error) {
			if (isUniqueViolation(error)) {
				throw new AppError(
					'CONFLICT',
					'A holiday already exists for this date.',
				);
			}
			throw error;
		}
	},

	/**
	 * Deletes a holiday record by UUID.
	 * @param id Target holiday UUID.
	 * @returns Deleted holiday ID confirmation.
	 */
	async remove(id: string) {
		const [deleted] = await db
			.delete(holidays)
			.where(eq(holidays.id, id))
			.returning({ id: holidays.id });

		if (!deleted) {
			throw new AppError('NOT_FOUND', 'Holiday not found.');
		}

		holidaysCache.clear();
		return {
			id: deleted.id,
			deleted: true as const,
		};
	},

	/**
	 * Fetches Indonesian national holidays from the upstream API and merges them into the database.
	 * Inserts new dates, updates names on existing `api` rows, and preserves `manual` rows.
	 * @param requestedYear Optional 4-digit year; defaults to current WIB year.
	 * @returns Sync summary counts.
	 */
	async fetchFromApi(requestedYear?: string) {
		const year = requestedYear ?? toWibDateString().slice(0, 4);

		let response: Response;
		try {
			response = await fetch(
				`${HOLIDAYS_API_URL}?year=${encodeURIComponent(year)}`,
			);
		} catch {
			throw new AppError(
				'INTERNAL_SERVER_ERROR',
				'Failed to fetch holidays from upstream API.',
			);
		}

		if (!response.ok) {
			throw new AppError(
				'INTERNAL_SERVER_ERROR',
				'Failed to fetch holidays from upstream API.',
			);
		}

		const payload = (await response.json()) as {
			data?: { date?: unknown; description?: unknown }[];
		};

		const byDate = new Map<string, string>();
		for (const item of payload.data ?? []) {
			if (
				typeof item.date === 'string' &&
				/^\d{4}-\d{2}-\d{2}$/.test(item.date) &&
				typeof item.description === 'string' &&
				item.description.trim().length > 0
			) {
				byDate.set(item.date, item.description.trim());
			}
		}

		const existingRows = await db
			.select({
				id: holidays.id,
				date: holidays.date,
				name: holidays.name,
				source: holidays.source,
			})
			.from(holidays)
			.where(
				and(
					gte(holidays.date, `${year}-01-01`),
					lte(holidays.date, `${year}-12-31`),
				),
			);

		const existingByDate = new Map(existingRows.map((row) => [row.date, row]));
		let inserted = 0;
		let updated = 0;
		let skippedManual = 0;

		await db.transaction(async (tx) => {
			for (const [holidayDate, name] of byDate) {
				const existing = existingByDate.get(holidayDate);
				if (!existing) {
					await tx.insert(holidays).values({
						date: holidayDate,
						name,
						source: 'api',
						createdBy: null,
					});
					inserted++;
					continue;
				}

				if (existing.source === 'manual') {
					skippedManual++;
					continue;
				}

				if (existing.name !== name) {
					await tx
						.update(holidays)
						.set({ name })
						.where(eq(holidays.id, existing.id));
					updated++;
				}
			}
		});

		holidaysCache.clear();
		return {
			year,
			fetched: byDate.size,
			inserted,
			updated,
			skippedManual,
		};
	},
};
