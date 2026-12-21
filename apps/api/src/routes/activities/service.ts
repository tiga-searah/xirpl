import {
	and,
	count,
	desc,
	eq,
	ilike,
	inArray,
	or,
	type SQL,
	sql,
} from 'drizzle-orm';
import { BAZAAR_ACTIVITY_SLUG, BAZAAR_UNIT_PRICE } from '../../lib/constants';
import { db } from '../../lib/db';
import { activities, bazaarOrders } from '../../lib/db/schema/activities';
import { evaluateGamification } from '../../lib/gamification/engine';
import {
	computeBazaarOrderPrice,
	normalizeBazaarFlavors,
} from '../../lib/utils/activities';
import { AppError, isUniqueViolation } from '../../lib/utils/errors';
import type {
	CreateActivityInput,
	CreateBazaarOrderInput,
	ListActivitiesQuery,
	ListBazaarOrdersQuery,
	UpdateBazaarOrderInput,
} from './model';

export const Activities = {
	/**
	 * Lists active and archived class activities with associated bazaar order counts.
	 * @param query Optional activity status filter.
	 */
	async list(query: ListActivitiesQuery) {
		const rows = query.status
			? await db
					.select()
					.from(activities)
					.where(eq(activities.status, query.status))
					.orderBy(desc(activities.createdAt))
			: await db.select().from(activities).orderBy(desc(activities.createdAt));

		const countByActivity = new Map<string, number>();
		if (rows.length > 0) {
			const counts = await db
				.select({
					activityId: bazaarOrders.activityId,
					orderCount: count(),
				})
				.from(bazaarOrders)
				.where(
					inArray(
						bazaarOrders.activityId,
						rows.map((row) => row.id),
					),
				)
				.groupBy(bazaarOrders.activityId);
			for (const entry of counts) {
				countByActivity.set(entry.activityId, entry.orderCount);
			}
		}

		return rows.map((row) => ({
			id: row.id,
			slug: row.slug,
			name: row.name,
			status: row.status,
			orderCount: countByActivity.get(row.id) ?? 0,
			createdBy: row.createdBy,
			createdAt: row.createdAt,
		}));
	},

	/**
	 * Creates a new class activity record.
	 * @param userId Authenticated creator UUID.
	 * @param input Validated activity payload.
	 */
	async create(userId: string, input: CreateActivityInput) {
		const name = input.name.trim();
		if (name.length === 0) {
			throw new AppError('BAD_REQUEST', 'Activity name cannot be empty.');
		}

		try {
			const [created] = await db
				.insert(activities)
				.values({
					slug: input.slug,
					name,
					status: input.status ?? 'active',
					createdBy: userId,
				})
				.returning();

			if (!created) {
				throw new AppError(
					'INTERNAL_SERVER_ERROR',
					'Failed to create activity.',
				);
			}

			return {
				id: created.id,
				slug: created.slug,
				name: created.name,
				status: created.status,
				orderCount: 0,
				createdBy: created.createdBy,
				createdAt: created.createdAt,
			};
		} catch (error) {
			if (isUniqueViolation(error)) {
				throw new AppError('CONFLICT', 'Activity slug already exists.');
			}
			throw error;
		}
	},

	/**
	 * Updates an activity's lifecycle status (`active` or `archived`) by slug.
	 * @param slug Activity slug identifier.
	 * @param status Target lifecycle status.
	 */
	async updateStatus(slug: string, status: 'active' | 'archived') {
		const [updated] = await db
			.update(activities)
			.set({ status })
			.where(eq(activities.slug, slug))
			.returning();

		if (!updated) {
			throw new AppError('NOT_FOUND', 'Activity not found.');
		}

		const [countRow] = await db
			.select({ orderCount: count() })
			.from(bazaarOrders)
			.where(eq(bazaarOrders.activityId, updated.id));

		return {
			id: updated.id,
			slug: updated.slug,
			name: updated.name,
			status: updated.status,
			orderCount: countRow?.orderCount ?? 0,
			createdBy: updated.createdBy,
			createdAt: updated.createdAt,
		};
	},

	/**
	 * Computes backend-aggregated bazaar totals, item/flavor breakdown, and per-seller stats.
	 */
	async getBazaarSummary() {
		const rows = await db
			.select({
				sellerName: bazaarOrders.sellerName,
				foodQty: bazaarOrders.foodQty,
				drinkQty: bazaarOrders.drinkQty,
				foodFlavors: bazaarOrders.foodFlavors,
				price: bazaarOrders.price,
				done: bazaarOrders.done,
			})
			.from(bazaarOrders);

		let doneOrders = 0;
		let revenue = 0;
		let foodQty = 0;
		let drinkQty = 0;
		const flavorCounts = new Map<string, number>();
		const sellerMap = new Map<
			string,
			{
				sellerName: string;
				orders: number;
				doneOrders: number;
				revenue: number;
				foodQty: number;
				drinkQty: number;
			}
		>();

		for (const row of rows) {
			if (row.done) {
				doneOrders += 1;
			}
			revenue += row.price;
			foodQty += row.foodQty;
			drinkQty += row.drinkQty;

			for (const flavor of row.foodFlavors) {
				const key = flavor.trim().toLowerCase() || 'original';
				flavorCounts.set(key, (flavorCounts.get(key) ?? 0) + 1);
			}

			const sellerKey = row.sellerName.trim().toLowerCase();
			const existing = sellerMap.get(sellerKey) ?? {
				sellerName: row.sellerName.trim(),
				orders: 0,
				doneOrders: 0,
				revenue: 0,
				foodQty: 0,
				drinkQty: 0,
			};
			existing.orders += 1;
			if (row.done) {
				existing.doneOrders += 1;
			}
			existing.revenue += row.price;
			existing.foodQty += row.foodQty;
			existing.drinkQty += row.drinkQty;
			sellerMap.set(sellerKey, existing);
		}

		const byItem = [
			...[...flavorCounts.entries()]
				.sort(([a], [b]) => a.localeCompare(b))
				.map(([key, qty]) => ({ key, kind: 'food' as const, qty })),
			...(drinkQty > 0
				? [{ key: 'drink', kind: 'drink' as const, qty: drinkQty }]
				: []),
		];

		const bySeller = [...sellerMap.values()].sort(
			(a, b) =>
				b.revenue - a.revenue || a.sellerName.localeCompare(b.sellerName),
		);

		return {
			unitPrice: BAZAAR_UNIT_PRICE,
			totals: {
				orders: rows.length,
				doneOrders,
				pendingOrders: rows.length - doneOrders,
				revenue,
				foodQty,
				drinkQty,
			},
			byItem,
			bySeller,
		};
	},

	/**
	 * Ensures the `bazaar` activity exists and is currently `active` before allowing mutations.
	 */
	async requireActiveBazaar() {
		const [bazaar] = await db
			.select()
			.from(activities)
			.where(eq(activities.slug, BAZAAR_ACTIVITY_SLUG))
			.limit(1);

		if (!bazaar) {
			throw new AppError(
				'NOT_FOUND',
				'Bazaar activity has not been initialized.',
			);
		}

		if (bazaar.status !== 'active') {
			throw new AppError(
				'BAD_REQUEST',
				'Bazaar activity is archived and read-only.',
			);
		}

		return bazaar;
	},

	/**
	 * Lists paginated bazaar orders with optional `done` and `search` filters plus total revenue.
	 * @param query Pagination and filter parameters.
	 */
	async listBazaarOrders(query: ListBazaarOrdersQuery) {
		const page = query.page ?? 1;
		const limit = query.limit ?? 20;
		const offset = (page - 1) * limit;

		const doneFilter = typeof query.done === 'boolean' ? query.done : undefined;
		const conditions: SQL[] = [];
		if (doneFilter !== undefined) {
			conditions.push(eq(bazaarOrders.done, doneFilter));
		}

		const trimmedSearch = query.search?.trim();
		if (trimmedSearch) {
			const pattern = `%${trimmedSearch}%`;
			const searchCond = or(
				ilike(bazaarOrders.buyerName, pattern),
				ilike(bazaarOrders.sellerName, pattern),
				ilike(bazaarOrders.location, pattern),
			);
			if (searchCond) {
				conditions.push(searchCond);
			}
		}

		const whereSql = conditions.length > 0 ? and(...conditions) : undefined;

		const [aggRows, rows] = await Promise.all([
			db
				.select({
					total: count(),
					totalRevenue: sql<number>`coalesce(sum(${bazaarOrders.price}), 0)::int`,
				})
				.from(bazaarOrders)
				.where(whereSql),
			db.query.bazaarOrders.findMany({
				...(doneFilter !== undefined || trimmedSearch
					? {
							where: {
								...(doneFilter !== undefined ? { done: doneFilter } : {}),
								...(trimmedSearch
									? {
											OR: [
												{ buyerName: { ilike: `%${trimmedSearch}%` } },
												{ sellerName: { ilike: `%${trimmedSearch}%` } },
												{ location: { ilike: `%${trimmedSearch}%` } },
											],
										}
									: {}),
							},
						}
					: {}),
				limit,
				offset,
				orderBy: {
					[query.sortBy ?? 'createdAt']: query.sortDir ?? 'desc',
				},
				with: {
					recorder: {
						columns: {
							id: true,
							username: true,
							displayName: true,
							avatarUrl: true,
						},
					},
				},
			}),
		]);

		const total = aggRows[0]?.total ?? 0;
		const totalRevenue = aggRows[0]?.totalRevenue ?? 0;

		return {
			items: rows.map((row) => ({
				id: row.id,
				activityId: row.activityId,
				buyerName: row.buyerName,
				sellerName: row.sellerName,
				foodQty: row.foodQty,
				drinkQty: row.drinkQty,
				foodFlavors: row.foodFlavors,
				price: row.price,
				location: row.location,
				notes: row.notes,
				done: row.done,
				recordedBy: row.recordedBy,
				recorder: row.recorder,
				createdAt: row.createdAt,
				updatedAt: row.updatedAt,
			})),
			meta: {
				page,
				limit,
				total,
				totalPages: Math.max(1, Math.ceil(total / limit)),
				totalRevenue,
			},
		};
	},

	/**
	 * Fetches a single bazaar order by UUID with recorder summary.
	 * @param id Bazaar order UUID.
	 */
	async getBazaarOrder(id: string) {
		const row = await db.query.bazaarOrders.findFirst({
			where: { id },
			with: {
				recorder: {
					columns: {
						id: true,
						username: true,
						displayName: true,
						avatarUrl: true,
					},
				},
			},
		});

		if (!row) {
			throw new AppError('NOT_FOUND', 'Bazaar order not found.');
		}

		return {
			id: row.id,
			activityId: row.activityId,
			buyerName: row.buyerName,
			sellerName: row.sellerName,
			foodQty: row.foodQty,
			drinkQty: row.drinkQty,
			foodFlavors: row.foodFlavors,
			price: row.price,
			location: row.location,
			notes: row.notes,
			done: row.done,
			recordedBy: row.recordedBy,
			recorder: row.recorder,
			createdAt: row.createdAt,
			updatedAt: row.updatedAt,
		};
	},

	/**
	 * Records a new bazaar order while the `bazaar` activity is active and awards `pejuang-bazar` if eligible.
	 * @param userId Authenticated recorder UUID.
	 * @param input Validated bazaar order payload.
	 */
	async createBazaarOrder(userId: string, input: CreateBazaarOrderInput) {
		const bazaar = await this.requireActiveBazaar();
		const buyerName = input.buyerName.trim();
		const sellerName = input.sellerName.trim();
		if (buyerName.length === 0 || sellerName.length === 0) {
			throw new AppError(
				'BAD_REQUEST',
				'Buyer name and seller name cannot be empty.',
			);
		}

		if (input.foodQty + input.drinkQty === 0) {
			throw new AppError(
				'BAD_REQUEST',
				'Bazaar order needs at least one item.',
			);
		}

		const [inserted] = await db
			.insert(bazaarOrders)
			.values({
				activityId: bazaar.id,
				buyerName,
				sellerName,
				foodQty: input.foodQty,
				drinkQty: input.drinkQty,
				foodFlavors: normalizeBazaarFlavors(input.foodFlavors),
				price: computeBazaarOrderPrice(input.foodQty, input.drinkQty),
				location: input.location?.trim() || null,
				notes: input.notes?.trim() || null,
				recordedBy: userId,
			})
			.returning({ id: bazaarOrders.id });

		if (!inserted) {
			throw new AppError(
				'INTERNAL_SERVER_ERROR',
				'Failed to create bazaar order.',
			);
		}

		const data = await this.getBazaarOrder(inserted.id);
		const gamification = await evaluateGamification({
			type: 'bazaar.order_recorded',
			userId,
			now: new Date(),
			orderId: data.id,
		});

		return { data, gamification };
	},

	/**
	 * Updates an existing bazaar order while the `bazaar` activity is active.
	 * Recomputes `price` and normalizes `foodFlavors`.
	 * @param id Bazaar order UUID.
	 * @param input Partial update payload.
	 */
	async updateBazaarOrder(id: string, input: UpdateBazaarOrderInput) {
		await this.requireActiveBazaar();
		const [existing] = await db
			.select()
			.from(bazaarOrders)
			.where(eq(bazaarOrders.id, id))
			.limit(1);

		if (!existing) {
			throw new AppError('NOT_FOUND', 'Bazaar order not found.');
		}

		const nextFoodQty = input.foodQty ?? existing.foodQty;
		const nextDrinkQty = input.drinkQty ?? existing.drinkQty;
		if (nextFoodQty + nextDrinkQty === 0) {
			throw new AppError(
				'BAD_REQUEST',
				'Bazaar order needs at least one item.',
			);
		}

		const updates: {
			buyerName?: string;
			sellerName?: string;
			foodQty: number;
			drinkQty: number;
			foodFlavors?: string[];
			price: number;
			location?: string | null;
			notes?: string | null;
			updatedAt: Date;
		} = {
			foodQty: nextFoodQty,
			drinkQty: nextDrinkQty,
			price: computeBazaarOrderPrice(nextFoodQty, nextDrinkQty),
			updatedAt: new Date(),
		};

		if (input.buyerName !== undefined) {
			const trimmed = input.buyerName.trim();
			if (trimmed.length === 0) {
				throw new AppError('BAD_REQUEST', 'Buyer name cannot be empty.');
			}
			updates.buyerName = trimmed;
		}

		if (input.sellerName !== undefined) {
			const trimmed = input.sellerName.trim();
			if (trimmed.length === 0) {
				throw new AppError('BAD_REQUEST', 'Seller name cannot be empty.');
			}
			updates.sellerName = trimmed;
		}

		if (input.foodFlavors !== undefined) {
			updates.foodFlavors = normalizeBazaarFlavors(input.foodFlavors);
		}

		if (input.location !== undefined) {
			updates.location = input.location?.trim() || null;
		}

		if (input.notes !== undefined) {
			updates.notes = input.notes?.trim() || null;
		}

		await db.update(bazaarOrders).set(updates).where(eq(bazaarOrders.id, id));
		return this.getBazaarOrder(id);
	},

	/**
	 * Marks a bazaar order as completed or pending while the `bazaar` activity is active.
	 * @param id Bazaar order UUID.
	 * @param done Completion flag.
	 */
	async setBazaarOrderDone(id: string, done: boolean) {
		await this.requireActiveBazaar();
		const [updated] = await db
			.update(bazaarOrders)
			.set({ done, updatedAt: new Date() })
			.where(eq(bazaarOrders.id, id))
			.returning({ id: bazaarOrders.id });

		if (!updated) {
			throw new AppError('NOT_FOUND', 'Bazaar order not found.');
		}

		return this.getBazaarOrder(updated.id);
	},

	/**
	 * Deletes a bazaar order while the `bazaar` activity is active.
	 * @param id Bazaar order UUID.
	 */
	async deleteBazaarOrder(id: string) {
		await this.requireActiveBazaar();
		const [deleted] = await db
			.delete(bazaarOrders)
			.where(eq(bazaarOrders.id, id))
			.returning({ id: bazaarOrders.id });

		if (!deleted) {
			throw new AppError('NOT_FOUND', 'Bazaar order not found.');
		}

		return {
			id: deleted.id,
			deleted: true as const,
		};
	},
};
