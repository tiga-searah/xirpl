import type { Treaty } from '@elysia/eden';
import type { api } from '#lib/api/client.js';

export type AssignmentsListData = Treaty.Data<typeof api.works.get>['data'];

export type AssignmentItem = AssignmentsListData['items'][number];

export type WorkType = AssignmentItem['type'];

export type AssignmentAttachment = AssignmentItem['attachments'][number];

export type AssignmentSubmission = NonNullable<AssignmentItem['mySubmission']>;

export type ClassroomFeedData = Treaty.Data<
	typeof api.works.classroom.get
>['data'];

export type ClassroomWorkItem = ClassroomFeedData['items'][number];

export type ClassroomWorkDetailData = Treaty.Data<
	ReturnType<typeof api.works.classroom>['get']
>['data'];

export type AssignmentRosterData = Treaty.Data<
	ReturnType<typeof api.works>['submissions']['get']
>['data'];

export type AssignmentRosterStudent = AssignmentRosterData['students'][number];

export const WORK_TYPE_LABELS: Record<WorkType, string> = {
	assignment: 'Tugas',
	question: 'Pertanyaan',
	material: 'Materi',
};

/**
 * Encodes a Classroom `courseId:itemId` pair into a URL-safe base64url segment.
 */
export function encodeClassroomKey(courseId: string, itemId: string): string {
	const raw = `${courseId}:${itemId}`;
	const bytes = new TextEncoder().encode(raw);
	let binary = '';
	for (const byte of bytes) {
		binary += String.fromCharCode(byte);
	}
	return btoa(binary)
		.replaceAll('+', '-')
		.replaceAll('/', '_')
		.replace(/=+$/, '');
}
