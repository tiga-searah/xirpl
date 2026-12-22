export interface AnnouncementTodo {
	id: string;
	label: string;
	sortOrder: number;
	checked: boolean;
	checkedAt: string | Date | null;
}

export interface AnnouncementCreator {
	id: string;
	username: string;
	displayName: string;
	avatarUrl: string | null;
}

export interface AnnouncementItem {
	id: string;
	title: string;
	content: string;
	reminderAt: string | Date | null;
	rsvpEnabled: boolean;
	createdBy: string | null;
	creator: AnnouncementCreator | null;
	createdAt: string | Date;
	updatedAt: string | Date;
	todos: AnnouncementTodo[];
	rsvpCount: number;
	myRsvp: boolean;
}

export interface AnnouncementAttendee {
	id: string;
	username: string;
	displayName: string;
	avatarUrl: string | null;
	rsvpedAt: string | Date;
}

export interface AnnouncementDetail extends AnnouncementItem {
	attendees: AnnouncementAttendee[];
}
