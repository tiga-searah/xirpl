import { Elysia } from 'elysia';
import { authGuard } from '#/plugins/auth';
import { evaluatePermission } from '#lib/utils/permissions';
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
					'Updates editable profile fields (username, avatarUrl, bannerUrl, bio, profileColor, featuredAchievements, featuredBadges, profileVisibility). displayName, nis, role, gender, rfidUid, and deletedAt cannot be edited via this endpoint.',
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

	// GET /api/users/me/settings - Get current user notification preferences
	.get(
		'/me/settings',
		{
			auth: true,
			response: {
				200: UsersModel.settingsResponse,
				401: UsersModel.errorResponse,
			},
			detail: {
				summary: 'Get current user settings',
				description:
					'Returns notification delivery preferences for the authenticated user (defaults when unset).',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Users.getSettings(context.authUser.id),
		}),
	)

	// PATCH /api/users/me/settings - Update current user notification preferences
	.patch(
		'/me/settings',
		{
			auth: true,
			body: UsersModel.updateSettingsBody,
			response: {
				200: UsersModel.settingsResponse,
				401: UsersModel.errorResponse,
				422: UsersModel.errorResponse,
			},
			detail: {
				summary: 'Update current user settings',
				description:
					'Partially updates push and email notification preferences for the authenticated user. Muted channels still keep in-app notifications inbox rows.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Users.updateSettings(context.authUser.id, context.body),
		}),
	)

	// GET /api/users/structure - Get nested class structure tree
	.get(
		'/structure',
		{
			optionalAuth: true,
			response: {
				200: UsersModel.structureResponse,
			},
			detail: {
				summary: 'Get class structure tree',
				description:
					'Returns the nested class organization hierarchy (Walikelas, Ketua Kelas, Bendahara, etc.) with assigned member summaries. Omits `nis` for unauthenticated callers.',
			},
		},
		async (context) => {
			context.set.headers['cache-control'] = context.authUser
				? 'private, max-age=60, stale-while-revalidate=300'
				: 'public, max-age=60, stale-while-revalidate=300';
			return {
				success: true as const,
				data: await Users.getStructure({
					includeNis: Boolean(context.authUser),
				}),
			};
		},
	)

	// POST /api/users/structure - Create a class structure node
	.post(
		'/structure',
		{
			permission: 'users.structure.manage',
			body: UsersModel.createPositionBody,
			response: {
				201: UsersModel.positionResponse,
				400: UsersModel.errorResponse,
				401: UsersModel.errorResponse,
				403: UsersModel.errorResponse,
				404: UsersModel.errorResponse,
				422: UsersModel.errorResponse,
			},
			detail: {
				summary: 'Create class position',
				description:
					'Creates a new node in the class organization tree with optional assigned member and parent position.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => {
			const created = await Users.createPosition(context.body);
			context.set.status = 201;
			return { success: true as const, data: created };
		},
	)

	// PATCH /api/users/structure/:id - Update a class structure node
	.patch(
		'/structure/:id',
		{
			permission: 'users.structure.manage',
			params: UsersModel.userIdParams,
			body: UsersModel.updatePositionBody,
			response: {
				200: UsersModel.positionResponse,
				400: UsersModel.errorResponse,
				401: UsersModel.errorResponse,
				403: UsersModel.errorResponse,
				404: UsersModel.errorResponse,
				422: UsersModel.errorResponse,
			},
			detail: {
				summary: 'Update class position',
				description:
					'Updates title, assigned user, parent position (cycle-checked), or sort order for a class structure node.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Users.updatePosition(context.params.id, context.body),
		}),
	)

	// DELETE /api/users/structure/:id - Delete a class structure node
	.delete(
		'/structure/:id',
		{
			permission: 'users.structure.manage',
			params: UsersModel.userIdParams,
			response: {
				200: UsersModel.deletePositionResponse,
				401: UsersModel.errorResponse,
				403: UsersModel.errorResponse,
				404: UsersModel.errorResponse,
				422: UsersModel.errorResponse,
			},
			detail: {
				summary: 'Delete class position',
				description:
					'Deletes a class structure node. Direct child nodes remain with `parentId: null`.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Users.deletePosition(context.params.id),
		}),
	)

	// GET /api/users/:id - Get public profile for an active user
	.get(
		'/:id',
		{
			permission: 'users.view',
			params: UsersModel.userTargetParams,
			response: {
				200: UsersModel.publicProfileResponse,
				401: UsersModel.errorResponse,
				403: UsersModel.errorResponse,
				404: UsersModel.errorResponse,
			},
			detail: {
				summary: 'Get public user profile',
				description:
					'Returns public profile details (including `nis`) and equipped decorations for an active user by `me`, UUID, or username.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Users.getByTarget(context.params.id, context.authUser.id),
		}),
	)

	// GET /api/users - Permission-tiered Members/Users list
	.get(
		'/',
		{
			optionalAuth: true,
			query: UsersModel.listQuery,
			response: {
				200: UsersModel.listResponse,
				422: UsersModel.errorResponse,
			},
			detail: {
				summary: 'List members or users',
				description:
					'Permission-tiered list: unauthenticated guests receive public directory fields (without `nis`); authenticated users receive `nis`; `users.list` adds private/admin fields and `includeDeleted`.',
			},
		},
		async (context) => ({
			success: true as const,
			...(await Users.list(
				context.query,
				context.authUser
					? evaluatePermission(
							context.authUser.role,
							context.authPermissions,
							'users.list',
						)
					: false,
				Boolean(context.authUser),
			)),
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
			permission: 'users.update',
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
					'Updates user profile, nis, role, gender, password, rfidUid, or deletedAt.',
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
			permission: 'users.permissions.update',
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
			permission: 'users.permissions.update',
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
					'Creates or updates a per-user override for an exact scope or <prefix>.* wildcard and returns the recomputed effective permissions.',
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
			permission: 'users.permissions.update',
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
	)

	// GET /users/:id/sessions - List active sessions for a target user
	.get(
		'/:id/sessions',
		{
			permission: 'users.sessions.manage',
			params: UsersModel.userIdParams,
			response: {
				200: UsersModel.userSessionsResponse,
				401: UsersModel.errorResponse,
				403: UsersModel.errorResponse,
				404: UsersModel.errorResponse,
				422: UsersModel.errorResponse,
			},
			detail: {
				summary: 'List user active sessions',
				description:
					'Returns all active, non-revoked sessions for the target user.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Users.listUserSessions(
				context.params.id,
				context.authSession.id,
			),
		}),
	)

	// DELETE /users/:id/sessions/:sessionId - Revoke one session for a target user
	.delete(
		'/:id/sessions/:sessionId',
		{
			permission: 'users.sessions.manage',
			params: UsersModel.userSessionParams,
			response: {
				200: UsersModel.revokeUserSessionResponse,
				401: UsersModel.errorResponse,
				403: UsersModel.errorResponse,
				404: UsersModel.errorResponse,
				422: UsersModel.errorResponse,
			},
			detail: {
				summary: 'Revoke a user session',
				description: 'Revokes a specific active session for the target user.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Users.revokeUserSession(
				context.params.id,
				context.params.sessionId,
			),
		}),
	)

	// DELETE /users/:id/sessions - Revoke all active sessions for a target user
	.delete(
		'/:id/sessions',
		{
			permission: 'users.sessions.manage',
			params: UsersModel.userIdParams,
			response: {
				200: UsersModel.revokeAllUserSessionsResponse,
				401: UsersModel.errorResponse,
				403: UsersModel.errorResponse,
				404: UsersModel.errorResponse,
				422: UsersModel.errorResponse,
			},
			detail: {
				summary: 'Revoke all user sessions',
				description: 'Revokes every active session for the target user.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Users.revokeAllUserSessions(context.params.id),
		}),
	);
