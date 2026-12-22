export interface AssignmentAttachment {
	title: string;
	url: string;
	type?: 'link' | 'file' | 'drive' | 'youtube' | 'form';
}

export interface AssignmentSubmission {
	status: 'pending' | 'done';
	completedAt: string | Date | null;
	xpEarned: number;
}

export interface AssignmentItem {
	id: string;
	title: string;
	description: string | null;
	deadline: string | Date | null;
	source: 'internal' | 'classroom';
	classroomCourseId: string | null;
	classroomItemId: string | null;
	classroomUrl: string | null;
	attachments: AssignmentAttachment[];
	createdBy: string | null;
	createdAt: string | Date;
	updatedAt: string | Date;
	mySubmission: AssignmentSubmission | null;
}

export interface ExternalClassroomItem {
	classroomCourseId: string;
	courseName: string;
	classroomItemId: string;
	classroomUrl: string;
	title: string;
	description: string | null;
	deadline: string | Date | null;
	attachments: AssignmentAttachment[];
	myStatus: 'pending' | 'done';
	completedAt: string | Date | null;
}

export interface ClassroomSyncInfo {
	status:
		| 'synced'
		| 'skipped'
		| 'skipped_cooldown'
		| 'skipped_no_oauth'
		| 'failed';
	syncedAt: string | Date | null;
	retryAfterSeconds: number;
	updatedStatuses: number;
	externalCount: number;
	message: string | null;
}

export interface AssignmentsListData {
	items: AssignmentItem[];
	externalClassroom: ExternalClassroomItem[];
	sync: ClassroomSyncInfo;
}

export interface AssignmentRosterStudent {
	user: {
		id: string;
		username: string;
		displayName: string;
		nis: string | null;
		avatarUrl: string | null;
	};
	status: 'pending' | 'done';
	completedAt: string | Date | null;
	xpEarned: number;
}

export interface AssignmentRosterData {
	assignmentId: string;
	title: string;
	deadline: string | Date | null;
	totalStudents: number;
	doneCount: number;
	students: AssignmentRosterStudent[];
}
