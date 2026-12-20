import { Elysia } from 'elysia';
import { authGuard } from '../../plugins/auth';
import { UsersModel } from './model';
import { Users } from './service';

export const users = new Elysia({ prefix: '/users', tags: ['Users'] })
	.use(authGuard())

	// GET /api/users/me - Get current user profile, decorations, and permissions
	.get(
		'/me',
		{
			auth: true,
			response: {
				200: UsersModel.meResponse,
				401: UsersModel.errorResponse,
				404: UsersModel.errorResponse,
			},
			detail: {
				summary: 'Get current user profile',
				description:
					'Returns the authenticated user profile, currently equipped decorations, and effective permission scopes.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Users.getMe(context.authUser.id),
		}),
	)

	// PATCH /api/users/me - Update editable profile fields for current user
	.patch(
		'/me',
		{
			auth: true,
			body: UsersModel.updateMeBody,
			response: {
				200: UsersModel.updateMeResponse,
				400: UsersModel.errorResponse,
				401: UsersModel.errorResponse,
				404: UsersModel.errorResponse,
				409: UsersModel.errorResponse,
				422: UsersModel.errorResponse,
			},
			detail: {
				summary: 'Update current user profile',
				description:
					'Updates editable profile fields (username, avatarUrl, bio, profileColor). displayName, role, rfidUid, and deletedAt cannot be edited via this endpoint.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => {
			const result = await Users.updateMe(context.authUser.id, context.body);
			return {
				success: true as const,
				data: result.data,
				...(result.gamification ? { gamification: result.gamification } : {}),
			};
		},
	)

	// GET /api/users/:username - Get public profile for an active user
	.get(
		'/:username',
		{
			permission: 'users.view',
			params: UsersModel.usernameParams,
			response: {
				200: UsersModel.publicProfileResponse,
				401: UsersModel.errorResponse,
				403: UsersModel.errorResponse,
				404: UsersModel.errorResponse,
			},
			detail: {
				summary: 'Get public user profile',
				description:
					'Returns public profile details and equipped decorations for an active user by username.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Users.getByUsername(context.params.username),
		}),
	)

	// GET /api/users - List users with pagination and filters
	.get(
		'/',
		{
			permission: 'users.list',
			query: UsersModel.listQuery,
			response: {
				200: UsersModel.listResponse,
				401: UsersModel.errorResponse,
				403: UsersModel.errorResponse,
				422: UsersModel.errorResponse,
			},
			detail: {
				summary: 'List users',
				description:
					'Returns a paginated list of users with optional search, role, and includeDeleted filters.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			...(await Users.list(context.query)),
		}),
	)

	// POST /api/users - Provision a new user account
	.post(
		'/',
		{
			permission: 'users.create',
			body: UsersModel.createUserBody,
			response: {
				201: UsersModel.userResponse,
				400: UsersModel.errorResponse,
				401: UsersModel.errorResponse,
				403: UsersModel.errorResponse,
				409: UsersModel.errorResponse,
				422: UsersModel.errorResponse,
			},
			detail: {
				summary: 'Provision a new user',
				description:
					'Creates a new user account. Password is optional for Google OAuth-only accounts.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => {
			const created = await Users.create(context.body);
			context.set.status = 201;
			return {
				success: true as const,
				data: created,
			};
		},
	)

	// PATCH /api/users/:id - Update user account fields or soft-delete status
	.patch(
		'/:id',
		{
			permission: 'users.edit',
			params: UsersModel.userIdParams,
			body: UsersModel.updateUserBody,
			response: {
				200: UsersModel.userResponse,
				400: UsersModel.errorResponse,
				401: UsersModel.errorResponse,
				403: UsersModel.errorResponse,
				404: UsersModel.errorResponse,
				409: UsersModel.errorResponse,
				422: UsersModel.errorResponse,
			},
			detail: {
				summary: 'Update a user',
				description:
					'Updates user profile, role, password, rfidUid, or deletedAt (set ISO timestamp to soft-deactivate and revoke sessions, or null to restore).',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Users.update(
				context.authUser.id,
				context.params.id,
				context.body,
			),
		}),
	)

	// DELETE /api/users/:id - Soft-delete or permanently delete a user
	.delete(
		'/:id',
		{
			permission: 'users.delete',
			params: UsersModel.userIdParams,
			query: UsersModel.deleteQuery,
			response: {
				200: UsersModel.deleteResponse,
				400: UsersModel.errorResponse,
				401: UsersModel.errorResponse,
				403: UsersModel.errorResponse,
				404: UsersModel.errorResponse,
				422: UsersModel.errorResponse,
			},
			detail: {
				summary: 'Deactivate or delete a user',
				description:
					'Soft-deletes the user by setting deletedAt and revoking active sessions. Pass ?hard=true to permanently delete the row (CASCADE).',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Users.remove(
				context.authUser.id,
				context.params.id,
				Boolean(context.query.hard),
			),
		}),
	)

	// GET /api/users/:id/permissions - List user role, overrides, and effective scopes
	.get(
		'/:id/permissions',
		{
			permission: 'users.permissions.edit',
			params: UsersModel.userIdParams,
			response: {
				200: UsersModel.permissionsResponse,
				401: UsersModel.errorResponse,
				403: UsersModel.errorResponse,
				404: UsersModel.errorResponse,
				422: UsersModel.errorResponse,
			},
			detail: {
				summary: 'Get user permissions',
				description:
					'Returns the user role, explicit permission overrides, and computed effective permission scopes.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Users.getPermissions(context.params.id),
		}),
	)

	// PUT /api/users/:id/permissions/:scope - Create or update a permission override
	.put(
		'/:id/permissions/:scope',
		{
			permission: 'users.permissions.edit',
			params: UsersModel.permissionParams,
			body: UsersModel.setPermissionBody,
			response: {
				200: UsersModel.setPermissionResponse,
				400: UsersModel.errorResponse,
				401: UsersModel.errorResponse,
				403: UsersModel.errorResponse,
				404: UsersModel.errorResponse,
				422: UsersModel.errorResponse,
			},
			detail: {
				summary: 'Set a user permission override',
				description:
					'Creates or updates a per-user override for an exact scope or <resource>.* wildcard and returns the recomputed effective permissions.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Users.setPermission(
				context.params.id,
				context.params.scope,
				context.body.allowed,
			),
		}),
	)

	// DELETE /api/users/:id/permissions/:scope - Reset a permission override
	.delete(
		'/:id/permissions/:scope',
		{
			permission: 'users.permissions.edit',
			params: UsersModel.permissionParams,
			response: {
				200: UsersModel.deletePermissionResponse,
				401: UsersModel.errorResponse,
				403: UsersModel.errorResponse,
				404: UsersModel.errorResponse,
				422: UsersModel.errorResponse,
			},
			detail: {
				summary: 'Reset a user permission override',
				description:
					'Deletes a per-user permission override so evaluation falls back to wildcard overrides or role defaults.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Users.deletePermission(
				context.params.id,
				context.params.scope,
			),
		}),
	);
