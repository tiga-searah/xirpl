import type { Treaty } from '@elysia/eden';
import type { api } from '#lib/api/client.js';

export type AssignmentsListData = Treaty.Data<
	typeof api.assignments.get
>['data'];

export type AssignmentItem = AssignmentsListData['items'][number];

export type AssignmentAttachment = AssignmentItem['attachments'][number];

export type AssignmentSubmission = NonNullable<AssignmentItem['mySubmission']>;

export type ClassroomFeedData = Treaty.Data<
	typeof api.assignments.classroom.get
>['data'];

export type ClassroomWorkItem = ClassroomFeedData['items'][number];

export type AssignmentRosterData = Treaty.Data<
	ReturnType<typeof api.assignments>['submissions']['get']
>['data'];

export type AssignmentRosterStudent = AssignmentRosterData['students'][number];
