import { Elysia } from 'elysia';
import { authGuard } from '#/plugins/auth';
import { authorizeScopedRead } from '#lib/utils/user-scope';
import { WorksModel } from './model';
import { Works } from './service';

export const works = new Elysia({ tags: ['Works'] })
	.use(authGuard())

	.group('/works', (app) =>
		app
			// GET /api/works - List internal DB works (assignments, questions, materials)
			.get(
				'/',
				{
					permission: 'works.view',
					query: WorksModel.listQuery,
					response: {
						200: WorksModel.listResponse,
						401: WorksModel.errorResponse,
						403: WorksModel.errorResponse,
						422: WorksModel.errorResponse,
					},
					detail: {
						summary: 'List works',
						description:
							'Lists internal DB works (assignments, questions, materials) with the caller submission state.',
						security: [{ bearerAuth: [] }, { cookieAuth: [] }],
					},
				},
				async (context) => {
					const result = await Works.list(
						context.authUser.id,
						context.query,
						context.authUser.role,
					);
					return {
						success: true as const,
						data: {
							items: result.items,
						},
						meta: result.meta,
					};
				},
			)

			// GET /api/works/link-preview - Fetch cached OpenGraph image preview
			.get(
				'/link-preview',
				{
					permission: 'works.view',
					query: WorksModel.linkPreviewQuery,
					response: {
						200: WorksModel.linkPreviewResponse,
						400: WorksModel.errorResponse,
						401: WorksModel.errorResponse,
						403: WorksModel.errorResponse,
					},
					detail: {
						summary: 'Get attachment link preview',
						description:
							'Fetches OpenGraph/Twitter image preview metadata for an external attachment URL with redirect handling and caching.',
						security: [{ bearerAuth: [] }, { cookieAuth: [] }],
					},
				},
				async (context) => ({
					success: true as const,
					data: await Works.getLinkPreview(context.query.url),
				}),
			)

			// GET /api/works/classroom - Read-only Google Classroom feed
			.get(
				'/classroom',
				{
					permission: 'works.view',
					query: WorksModel.classroomQuery,
					response: {
						200: WorksModel.classroomResponse,
						401: WorksModel.errorResponse,
						403: WorksModel.errorResponse,
					},
					detail: {
						summary: 'List Google Classroom works (read-only)',
						description:
							'Fetches published Google Classroom assignments, questions, and materials using the caller Google OAuth token (cached briefly per user). Students receive their own submission status (with XP reconciled in xp_logs); teachers/admins receive class completion counts.',
						security: [{ bearerAuth: [] }, { cookieAuth: [] }],
					},
				},
				async (context) => ({
					success: true as const,
					data: await Works.getClassroomFeed(
						context.authUser.id,
						context.authUser.role,
						{ force: context.query.refresh === true },
					),
				}),
			)

			// GET /api/works/classroom/:id - Single Classroom work by base64url(courseId:itemId)
			.get(
				'/classroom/:id',
				{
					permission: 'works.view',
					params: WorksModel.classroomItemParams,
					response: {
						200: WorksModel.classroomItemResponse,
						400: WorksModel.errorResponse,
						401: WorksModel.errorResponse,
						403: WorksModel.errorResponse,
						404: WorksModel.errorResponse,
					},
					detail: {
						summary: 'Get Google Classroom work details (read-only)',
						description:
							'Resolves a single Google Classroom item from the caller cached Classroom feed using a base64url-encoded `courseId:itemId` key.',
						security: [{ bearerAuth: [] }, { cookieAuth: [] }],
					},
				},
				async (context) => ({
					success: true as const,
					data: await Works.getClassroomItem(
						context.authUser.id,
						context.authUser.role,
						context.params.id,
					),
				}),
			)

			// GET /api/works/summary - Get class-wide work completion summary
			.get(
				'/summary',
				{
					permission: 'works.class.view',
					response: {
						200: WorksModel.classSummaryResponse,
						401: WorksModel.errorResponse,
						403: WorksModel.errorResponse,
					},
					detail: {
						summary: 'Get class works summary',
						description:
							'Returns total submittable works, active student count, overall completion rate, and per-work completion counts.',
						security: [{ bearerAuth: [] }, { cookieAuth: [] }],
					},
				},
				async () => ({
					success: true as const,
					data: await Works.getClassSummary(),
				}),
			)

			// GET /api/works/:id/submissions - List per-student completion roster
			.get(
				'/:id/submissions',
				{
					permission: 'works.class.view',
					params: WorksModel.idParams,
					response: {
						200: WorksModel.rosterResponse,
						401: WorksModel.errorResponse,
						403: WorksModel.errorResponse,
						404: WorksModel.errorResponse,
						422: WorksModel.errorResponse,
					},
					detail: {
						summary: 'Get work submission roster',
						description:
							'Returns every active student alongside their submission status, completion timestamp, and XP earned for the given work.',
						security: [{ bearerAuth: [] }, { cookieAuth: [] }],
					},
				},
				async (context) => ({
					success: true as const,
					data: await Works.getSubmissionsRoster(context.params.id),
				}),
			)

			// GET /api/works/:id - Get single work details
			.get(
				'/:id',
				{
					permission: 'works.view',
					params: WorksModel.idParams,
					response: {
						200: WorksModel.itemResponse,
						401: WorksModel.errorResponse,
						403: WorksModel.errorResponse,
						404: WorksModel.errorResponse,
						422: WorksModel.errorResponse,
					},
					detail: {
						summary: 'Get work details',
						description:
							'Returns a single work item along with the authenticated user submission status.',
						security: [{ bearerAuth: [] }, { cookieAuth: [] }],
					},
				},
				async (context) => ({
					success: true as const,
					data: await Works.getById(
						context.authUser.id,
						context.params.id,
						context.authUser.role,
					),
				}),
			)

			// POST /api/works - Create work
			.post(
				'/',
				{
					permission: 'works.create',
					body: WorksModel.createBody,
					response: {
						201: WorksModel.itemResponse,
						400: WorksModel.errorResponse,
						401: WorksModel.errorResponse,
						403: WorksModel.errorResponse,
						422: WorksModel.errorResponse,
					},
					detail: {
						summary: 'Create work',
						description:
							'Creates a new internal class work (assignment, question, or material).',
						security: [{ bearerAuth: [] }, { cookieAuth: [] }],
					},
				},
				async (context) => {
					context.set.status = 201;
					return {
						success: true as const,
						data: await Works.create(context.authUser.id, context.body),
					};
				},
			)

			// PATCH /api/works/:id - Update a work
			.patch(
				'/:id',
				{
					permission: 'works.update',
					params: WorksModel.idParams,
					body: WorksModel.updateBody,
					response: {
						200: WorksModel.itemResponse,
						400: WorksModel.errorResponse,
						401: WorksModel.errorResponse,
						403: WorksModel.errorResponse,
						404: WorksModel.errorResponse,
						422: WorksModel.errorResponse,
					},
					detail: {
						summary: 'Update work',
						description:
							'Updates mutable fields on an existing work item (type, title, description, topic, maxPoints, deadline, recipients, or attachments).',
						security: [{ bearerAuth: [] }, { cookieAuth: [] }],
					},
				},
				async (context) => ({
					success: true as const,
					data: await Works.update(
						context.authUser.id,
						context.params.id,
						context.body,
					),
				}),
			)

			// DELETE /api/works/:id - Delete a work
			.delete(
				'/:id',
				{
					permission: 'works.delete',
					params: WorksModel.idParams,
					response: {
						200: WorksModel.deleteResponse,
						401: WorksModel.errorResponse,
						403: WorksModel.errorResponse,
						404: WorksModel.errorResponse,
						422: WorksModel.errorResponse,
					},
					detail: {
						summary: 'Delete work',
						description:
							'Permanently deletes a work item and cascades its submission records.',
						security: [{ bearerAuth: [] }, { cookieAuth: [] }],
					},
				},
				async (context) => ({
					success: true as const,
					data: await Works.remove(context.params.id),
				}),
			)

			// POST /api/works/:id/done - Mark an assignment/question as done
			.post(
				'/:id/done',
				{
					permission: 'works.submit',
					params: WorksModel.idParams,
					response: {
						200: WorksModel.submissionResponse,
						400: WorksModel.errorResponse,
						401: WorksModel.errorResponse,
						403: WorksModel.errorResponse,
						404: WorksModel.errorResponse,
						422: WorksModel.errorResponse,
					},
					detail: {
						summary: 'Mark work as done',
						description:
							'Marks an assignment or question as done and awards XP. Materials cannot be marked done.',
						security: [{ bearerAuth: [] }, { cookieAuth: [] }],
					},
				},
				async (context) => {
					const result = await Works.markDone(
						context.authUser.id,
						context.params.id,
					);
					return {
						success: true as const,
						data: result.data,
						...(result.gamification
							? { gamification: result.gamification }
							: {}),
					};
				},
			)

			// DELETE /api/works/:id/done - Undo mark-as-done
			.delete(
				'/:id/done',
				{
					permission: 'works.submit',
					params: WorksModel.idParams,
					response: {
						200: WorksModel.submissionResponse,
						400: WorksModel.errorResponse,
						401: WorksModel.errorResponse,
						403: WorksModel.errorResponse,
						404: WorksModel.errorResponse,
						422: WorksModel.errorResponse,
					},
					detail: {
						summary: 'Undo work completion',
						description:
							'Reverts a work submission to pending and logs a negative XP reversal in xp_logs.',
						security: [{ bearerAuth: [] }, { cookieAuth: [] }],
					},
				},
				async (context) => ({
					success: true as const,
					data: await Works.undoDone(context.authUser.id, context.params.id),
				}),
			),
	)

	.group('/users/:id/works', (app) =>
		app
			// GET /api/users/:id/works - Self or teacher works list
			.get(
				'/',
				{
					auth: true,
					params: WorksModel.userTargetParams,
					query: WorksModel.listQuery,
					response: {
						200: WorksModel.listResponse,
						401: WorksModel.errorResponse,
						403: WorksModel.errorResponse,
						404: WorksModel.errorResponse,
					},
					detail: {
						summary: 'Get user works',
						description:
							'Returns internal works with the target user submission statuses.',
						security: [{ bearerAuth: [] }, { cookieAuth: [] }],
					},
				},
				async (context) => {
					const resolved = await authorizeScopedRead({
						authUser: context.authUser,
						authPermissions: context.authPermissions,
						target: context.params.id,
						selfScope: 'works.view',
						othersScope: 'works.others.view',
					});
					const result = await Works.list(resolved.userId, context.query);
					return {
						success: true as const,
						data: {
							items: result.items,
						},
						meta: result.meta,
					};
				},
			)

			// GET /api/users/:id/works/summary - Self or teacher works summary
			.get(
				'/summary',
				{
					auth: true,
					params: WorksModel.userTargetParams,
					response: {
						200: WorksModel.userSummaryResponse,
						401: WorksModel.errorResponse,
						403: WorksModel.errorResponse,
						404: WorksModel.errorResponse,
					},
					detail: {
						summary: 'Get user works summary',
						description:
							'Returns total, done, pending, overdue counts and completionRate for self (`works.summary`) or another user (`works.others.view`).',
						security: [{ bearerAuth: [] }, { cookieAuth: [] }],
					},
				},
				async (context) => {
					const resolved = await authorizeScopedRead({
						authUser: context.authUser,
						authPermissions: context.authPermissions,
						target: context.params.id,
						selfScope: 'works.summary',
						othersScope: 'works.others.view',
					});
					return {
						success: true as const,
						data: await Works.getUserSummary(resolved.userId),
					};
				},
			),
	);
