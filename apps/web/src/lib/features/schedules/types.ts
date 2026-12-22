export type DayOfWeek =
	| 'monday'
	| 'tuesday'
	| 'wednesday'
	| 'thursday'
	| 'friday'
	| 'saturday'
	| 'sunday';

export interface ScheduleSlot {
	id: string;
	day: DayOfWeek;
	slotType: 'lesson' | 'break' | 'activity';
	periodNumber: number | null;
	label: string;
	startTime: string;
	endTime: string;
	note: string | null;
	sortOrder: number;
}

export interface ScheduleLesson {
	id: string;
	day: DayOfWeek;
	startPeriod: number;
	endPeriod: number;
	subject: string;
	teacherName: string | null;
	room: string | null;
	startTime: string | null;
	endTime: string | null;
	slots: Omit<ScheduleSlot, 'day'>[];
}

export interface ScheduleDutyItem {
	id: string;
	day: DayOfWeek;
	userId: string;
	user: {
		id: string;
		username: string;
		displayName: string;
		avatarUrl: string | null;
	} | null;
	notes: string | null;
}

export interface SimpleMemberOption {
	id: string;
	username: string;
	displayName: string;
	avatarUrl: string | null;
}
