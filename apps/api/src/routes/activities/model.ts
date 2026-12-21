import { t, type UnwrapSchema } from 'elysia';
import { GamificationModel } from '../gamification/model';

const enums = {
	status: t.Union([t.Literal('active'), t.Literal('archived')]),
};

export const ActivitiesModel = {
	enums,
	slugParam: t.Object({
		slug: t.String({
			minLength: 1,
			maxLength: 100,
			pattern: '^[a-z0-9-]+$',
		}),
	}),
	orderIdParam: t.Object({
		id: t.String({ format: 'uuid' }),
	}),
	listActivitiesQuery: t.Object({
		status: t.Optional(enums.status),
	}),
	listBazaarOrdersQuery: t.Object({
		page: t.Optional(t.Numeric({ minimum: 1 })),
		limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100 })),
		done: t.Optional(t.BooleanString()),
		search: t.Optional(t.String({ maxLength: 100 })),
		sortBy: t.Optional(
			t.Union([
				t.Literal('createdAt'),
				t.Literal('buyerName'),
				t.Literal('sellerName'),
				t.Literal('price'),
				t.Literal('done'),
			]),
		),
		sortDir: t.Optional(t.Union([t.Literal('asc'), t.Literal('desc')])),
	}),
	createActivityBody: t.Object({
		slug: t.String({
			minLength: 1,
			maxLength: 100,
			pattern: '^[a-z0-9-]+$',
		}),
		name: t.String({ minLength: 1, maxLength: 150 }),
		status: t.Optional(enums.status),
	}),
	updateActivityStatusBody: t.Object({
		status: enums.status,
	}),
	createBazaarOrderBody: t.Object({
		buyerName: t.String({ minLength: 1, maxLength: 150 }),
		sellerName: t.String({ minLength: 1, maxLength: 150 }),
		foodQty: t.Integer({ minimum: 0, maximum: 214_748 }),
		drinkQty: t.Integer({ minimum: 0, maximum: 214_748 }),
		foodFlavors: t.Optional(
			t.Array(t.String({ maxLength: 64 }), { maxItems: 1_024 }),
		),
		location: t.Optional(t.Nullable(t.String({ maxLength: 150 }))),
		notes: t.Optional(t.Nullable(t.String({ maxLength: 500 }))),
	}),
	updateBazaarOrderBody: t.Object({
		buyerName: t.Optional(t.String({ minLength: 1, maxLength: 150 })),
		sellerName: t.Optional(t.String({ minLength: 1, maxLength: 150 })),
		foodQty: t.Optional(t.Integer({ minimum: 0, maximum: 214_748 })),
		drinkQty: t.Optional(t.Integer({ minimum: 0, maximum: 214_748 })),
		foodFlavors: t.Optional(
			t.Array(t.String({ maxLength: 64 }), { maxItems: 1_024 }),
		),
		location: t.Optional(t.Nullable(t.String({ maxLength: 150 }))),
		notes: t.Optional(t.Nullable(t.String({ maxLength: 500 }))),
	}),
	toggleBazaarDoneBody: t.Object({
		done: t.Boolean(),
	}),
	activitiesListResponse: t.Object({
		success: t.Literal(true),
		data: t.Array(
			t.Object({
				id: t.String({ format: 'uuid' }),
				slug: t.String(),
				name: t.String(),
				status: enums.status,
				orderCount: t.Integer(),
				createdBy: t.Nullable(t.String({ format: 'uuid' })),
				createdAt: t.Date(),
			}),
		),
	}),
	activityResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			id: t.String({ format: 'uuid' }),
			slug: t.String(),
			name: t.String(),
			status: enums.status,
			orderCount: t.Integer(),
			createdBy: t.Nullable(t.String({ format: 'uuid' })),
			createdAt: t.Date(),
		}),
	}),
	bazaarOrdersListResponse: t.Object({
		success: t.Literal(true),
		data: t.Array(
			t.Object({
				id: t.String({ format: 'uuid' }),
				activityId: t.String({ format: 'uuid' }),
				buyerName: t.String(),
				sellerName: t.String(),
				foodQty: t.Integer(),
				drinkQty: t.Integer(),
				foodFlavors: t.Array(t.String()),
				price: t.Integer(),
				location: t.Nullable(t.String()),
				notes: t.Nullable(t.String()),
				done: t.Boolean(),
				recordedBy: t.Nullable(t.String({ format: 'uuid' })),
				recorder: t.Nullable(
					t.Object({
						id: t.String({ format: 'uuid' }),
						username: t.String(),
						displayName: t.String(),
						avatarUrl: t.Nullable(t.String()),
					}),
				),
				createdAt: t.Date(),
				updatedAt: t.Date(),
			}),
		),
		meta: t.Object({
			page: t.Integer(),
			limit: t.Integer(),
			total: t.Integer(),
			totalPages: t.Integer(),
			totalRevenue: t.Integer(),
		}),
	}),
	bazaarSummaryResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			unitPrice: t.Integer(),
			totals: t.Object({
				orders: t.Integer(),
				doneOrders: t.Integer(),
				pendingOrders: t.Integer(),
				revenue: t.Integer(),
				foodQty: t.Integer(),
				drinkQty: t.Integer(),
			}),
			byItem: t.Array(
				t.Object({
					key: t.String(),
					kind: t.Union([t.Literal('food'), t.Literal('drink')]),
					qty: t.Integer(),
				}),
			),
			bySeller: t.Array(
				t.Object({
					sellerName: t.String(),
					orders: t.Integer(),
					doneOrders: t.Integer(),
					revenue: t.Integer(),
					foodQty: t.Integer(),
					drinkQty: t.Integer(),
				}),
			),
		}),
	}),
	bazaarOrderResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			id: t.String({ format: 'uuid' }),
			activityId: t.String({ format: 'uuid' }),
			buyerName: t.String(),
			sellerName: t.String(),
			foodQty: t.Integer(),
			drinkQty: t.Integer(),
			foodFlavors: t.Array(t.String()),
			price: t.Integer(),
			location: t.Nullable(t.String()),
			notes: t.Nullable(t.String()),
			done: t.Boolean(),
			recordedBy: t.Nullable(t.String({ format: 'uuid' })),
			recorder: t.Nullable(
				t.Object({
					id: t.String({ format: 'uuid' }),
					username: t.String(),
					displayName: t.String(),
					avatarUrl: t.Nullable(t.String()),
				}),
			),
			createdAt: t.Date(),
			updatedAt: t.Date(),
		}),
		gamification: t.Optional(GamificationModel.payloadSchema),
	}),
	deleteBazaarOrderResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			id: t.String({ format: 'uuid' }),
			deleted: t.Literal(true),
		}),
	}),
	errorResponse: t.Object({
		success: t.Literal(false),
		error: t.Object({
			code: t.String(),
			message: t.String(),
			details: t.Unknown(),
		}),
	}),
};

export type ListActivitiesQuery = UnwrapSchema<
	typeof ActivitiesModel.listActivitiesQuery
>;
export type CreateActivityInput = UnwrapSchema<
	typeof ActivitiesModel.createActivityBody
>;
export type UpdateActivityStatusInput = UnwrapSchema<
	typeof ActivitiesModel.updateActivityStatusBody
>;
export type ListBazaarOrdersQuery = UnwrapSchema<
	typeof ActivitiesModel.listBazaarOrdersQuery
>;
export type CreateBazaarOrderInput = UnwrapSchema<
	typeof ActivitiesModel.createBazaarOrderBody
>;
export type UpdateBazaarOrderInput = UnwrapSchema<
	typeof ActivitiesModel.updateBazaarOrderBody
>;
