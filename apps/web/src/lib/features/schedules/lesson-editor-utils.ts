import type { DayOfWeek, ScheduleLesson } from './types.js';

export interface DraftLesson {
	uid: string;
	day: DayOfWeek;
	startPeriod: number;
	endPeriod: number;
	subject: string;
	color: string | null;
	teacherId: string | null;
	teacherName: string;
	room: string;
}

export interface DayMeta {
	key: DayOfWeek;
	label: string;
	shortLabel: string;
}

export const EDITOR_DAYS: DayMeta[] = [
	{ key: 'monday', label: 'Senin', shortLabel: 'Sen' },
	{ key: 'tuesday', label: 'Selasa', shortLabel: 'Sel' },
	{ key: 'wednesday', label: 'Rabu', shortLabel: 'Rab' },
	{ key: 'thursday', label: 'Kamis', shortLabel: 'Kam' },
	{ key: 'friday', label: 'Jumat', shortLabel: 'Jum' },
];

export function createEmptyDraftMap(): Record<DayOfWeek, DraftLesson[]> {
	return {
		monday: [],
		tuesday: [],
		wednesday: [],
		thursday: [],
		friday: [],
		saturday: [],
		sunday: [],
	};
}

export function buildDraftMap(
	source: ScheduleLesson[],
	nextUid: () => string,
): Record<DayOfWeek, DraftLesson[]> {
	const map = createEmptyDraftMap();
	for (const day of EDITOR_DAYS) {
		map[day.key] = source
			.filter((item) => item.day === day.key)
			.toSorted((a, b) => a.startPeriod - b.startPeriod)
			.map((item) => ({
				uid: nextUid(),
				day: day.key,
				startPeriod: item.startPeriod,
				endPeriod: item.endPeriod,
				subject: item.subject,
				color: item.color ?? null,
				teacherId: item.teacherId ?? null,
				teacherName: item.teacher?.displayName ?? '',
				room: item.room ?? '',
			}));
	}
	return map;
}

export function cloneDayItems(items: DraftLesson[]): DraftLesson[] {
	return items.map((item) => ({ ...item }));
}

export function serializeDay(items: DraftLesson[]): string {
	const normalized = items
		.toSorted(
			(a, b) =>
				a.startPeriod - b.startPeriod ||
				a.endPeriod - b.endPeriod ||
				a.subject.localeCompare(b.subject),
		)
		.map((item) => ({
			startPeriod: Number(item.startPeriod),
			endPeriod: Number(item.endPeriod),
			subject: item.subject.trim(),
			color: item.color?.trim() || null,
			teacherId: item.teacherId ?? null,
			room: item.room.trim() || null,
		}));
	return JSON.stringify(normalized);
}

export function formatPeriodLabel(start: number, end: number): string {
	return start === end ? `Jam ${start}` : `Jam ${start}–${end}`;
}
