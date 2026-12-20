import { Elysia } from 'elysia';
import { authGuard } from '../../plugins/auth';
import { AssignmentsModel } from './model';
import { Assignments } from './service';

export const assignments = new Elysia({
	prefix: '/assignments',
	tags: ['Assignments'],
})
	.use(authGuard())

	// GET /api/assignments - List assignments and unimported Classroom items
	.get(
		'/',
		{
			permission: 'assignments.view',
			query: AssignmentsModel.listQuery,
			response: {
				200: AssignmentsModel.listResponse,
				401: AssignmentsModel.errorResponse,
				403: AssignmentsModel.errorResponse,
				422: AssignmentsModel.errorResponse,
			},
			detail: {
				summary: 'List assignments',
				description:
					'Lists DB assignments with the caller submission state, triggers best-effort one-way Google Classroom sync (1-minute per-user cooldown), and returns unimported Classroom coursework under externalClassroom.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => {
			const result = await Assignments.list(context.authUser.id, context.query);
			return {
				success: true as const,
				data: {
					items: result.items,
					externalClassroom: result.externalClassroom,
					sync: result.sync,
				},
				meta: result.meta,
			};
		},
	)

	// POST /api/assignments/sync-classroom - Trigger manual Google Classroom sync
	.post(
		'/sync-classroom',
		{
			permission: 'assignments.view',
			response: {
				200: AssignmentsModel.syncResponse,
				400: AssignmentsModel.errorResponse,
				401: AssignmentsModel.errorResponse,
				403: AssignmentsModel.errorResponse,
				429: AssignmentsModel.errorResponse,
			},
			detail: {
				summary: 'Sync Google Classroom',
				description:
					'Manually triggers one-way, read-only Google Classroom sync for the current user. Respects the 1-minute per-user cooldown (429 if called too soon) and updates completion status/XP for imported Classroom assignments.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Assignments.syncClassroom(context.authUser.id, {
				strict: true,
			}),
		}),
	)

	// GET /api/assignments/:id - Get single assignment details
	.get(
		'/:id',
		{
			permission: 'assignments.view',
			params: AssignmentsModel.idParams,
			response: {
				200: AssignmentsModel.itemResponse,
				401: AssignmentsModel.errorResponse,
				403: AssignmentsModel.errorResponse,
				404: AssignmentsModel.errorResponse,
				422: AssignmentsModel.errorResponse,
			},
			detail: {
				summary: 'Get assignment details',
				description:
					'Returns a single assignment along with the authenticated user submission status.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Assignments.getById(context.authUser.id, context.params.id),
		}),
	)

	// POST /api/assignments - Create internal assignment or import Classroom work
	.post(
		'/',
		{
			permission: 'assignments.create',
			body: AssignmentsModel.createBody,
			response: {
				201: AssignmentsModel.itemResponse,
				400: AssignmentsModel.errorResponse,
				401: AssignmentsModel.errorResponse,
				403: AssignmentsModel.errorResponse,
				409: AssignmentsModel.errorResponse,
				422: AssignmentsModel.errorResponse,
			},
			detail: {
				summary: 'Create assignment',
				description:
					'Creates an internal assignment or imports an external Google Classroom coursework item (requires classroomCourseId, classroomItemId, and classroomUrl when source is "classroom").',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => {
			context.set.status = 201;
			return {
				success: true as const,
				data: await Assignments.create(context.authUser.id, context.body),
			};
		},
	)

	// PATCH /api/assignments/:id - Update an assignment
	.patch(
		'/:id',
		{
			permission: 'assignments.edit',
			params: AssignmentsModel.idParams,
			body: AssignmentsModel.updateBody,
			response: {
				200: AssignmentsModel.itemResponse,
				400: AssignmentsModel.errorResponse,
				401: AssignmentsModel.errorResponse,
				403: AssignmentsModel.errorResponse,
				404: AssignmentsModel.errorResponse,
				422: AssignmentsModel.errorResponse,
			},
			detail: {
				summary: 'Update assignment',
				description:
					'Updates mutable fields on an existing assignment (title, description, deadline, attachments, or classroomUrl).',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Assignments.update(
				context.authUser.id,
				context.params.id,
				context.body,
			),
		}),
	)

	// DELETE /api/assignments/:id - Delete an assignment
	.delete(
		'/:id',
		{
			permission: 'assignments.delete',
			params: AssignmentsModel.idParams,
			response: {
				200: AssignmentsModel.deleteResponse,
				401: AssignmentsModel.errorResponse,
				403: AssignmentsModel.errorResponse,
				404: AssignmentsModel.errorResponse,
				422: AssignmentsModel.errorResponse,
			},
			detail: {
				summary: 'Delete assignment',
				description:
					'Permanently deletes an assignment and cascades its submission records.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Assignments.remove(context.params.id),
		}),
	)

	// POST /api/assignments/:id/done - Mark an internal assignment as done
	.post(
		'/:id/done',
		{
			permission: 'assignments.submit',
			params: AssignmentsModel.idParams,
			response: {
				200: AssignmentsModel.submissionResponse,
				400: AssignmentsModel.errorResponse,
				401: AssignmentsModel.errorResponse,
				403: AssignmentsModel.errorResponse,
				404: AssignmentsModel.errorResponse,
				422: AssignmentsModel.errorResponse,
			},
			detail: {
				summary: 'Mark assignment as done',
				description:
					'Marks an internal assignment as done and awards +25 XP (+10 XP bonus if completed at least 24h before deadline). Classroom assignments cannot be marked done locally and return 400.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => {
			const result = await Assignments.markDone(
				context.authUser.id,
				context.params.id,
			);
			return {
				success: true as const,
				data: result.data,
				...(result.gamification ? { gamification: result.gamification } : {}),
			};
		},
	)

	// DELETE /api/assignments/:id/done - Undo mark-as-done on an internal assignment
	.delete(
		'/:id/done',
		{
			permission: 'assignments.submit',
			params: AssignmentsModel.idParams,
			response: {
				200: AssignmentsModel.submissionResponse,
				400: AssignmentsModel.errorResponse,
				401: AssignmentsModel.errorResponse,
				403: AssignmentsModel.errorResponse,
				404: AssignmentsModel.errorResponse,
				422: AssignmentsModel.errorResponse,
			},
			detail: {
				summary: 'Undo assignment completion',
				description:
					'Reverts an internal assignment submission to pending and logs a negative XP reversal in xp_logs. Classroom assignments return 400.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Assignments.undoDone(context.authUser.id, context.params.id),
		}),
	);
