import type { DAYS_OF_WEEK, SCHEDULE_SLOT_TYPES } from '#lib/constants';

const CLOCK_TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * Checks whether a string is a valid 24-hour `HH:mm` clock timestamp.
 * @param value Clock string to validate.
 * @returns True when formatted as `00:00`–`23:59`.
 */
export function isValidClockTime(value: string) {
	return CLOCK_TIME_PATTERN.test(value);
}

/**
 * Validates a batch of schedule slot templates before replacing DB rows.
 * @param items Candidate slot template rows.
 * @param scopeDay Optional single-day scope enforced across all items.
 * @returns Validation error message, or null when valid.
 */
export function validateScheduleSlots(
	items: SlotValidationInput[],
	scopeDay?: DayOfWeek,
) {
	const seenSortOrders = new Set<string>();
	const seenPeriods = new Set<string>();

	for (const item of items) {
		if (scopeDay && item.day !== scopeDay) {
			return `Slot day "${item.day}" does not match target day "${scopeDay}".`;
		}

		if (item.label.trim().length === 0) {
			return 'Slot label cannot be empty.';
		}

		if (!isValidClockTime(item.startTime) || !isValidClockTime(item.endTime)) {
			return 'Slot startTime and endTime must use HH:mm (24-hour) format.';
		}

		if (item.startTime >= item.endTime) {
			return `Slot "${item.label}" must end after it starts (${item.startTime}–${item.endTime}).`;
		}

		if (!Number.isInteger(item.sortOrder) || item.sortOrder < 0) {
			return `Slot "${item.label}" requires a non-negative integer sortOrder.`;
		}

		if (item.slotType === 'lesson') {
			if (
				item.periodNumber === null ||
				item.periodNumber === undefined ||
				!Number.isInteger(item.periodNumber) ||
				item.periodNumber < 0
			) {
				return `Lesson slot "${item.label}" requires a non-negative integer periodNumber.`;
			}

			const periodKey = `${item.day}:${item.periodNumber}`;
			if (seenPeriods.has(periodKey)) {
				return `Duplicate periodNumber ${item.periodNumber} on ${item.day}.`;
			}
			seenPeriods.add(periodKey);
		} else if (item.periodNumber !== null && item.periodNumber !== undefined) {
			return `Non-lesson slot "${item.label}" (${item.slotType}) cannot set periodNumber.`;
		}

		const sortKey = `${item.day}:${item.sortOrder}`;
		if (seenSortOrders.has(sortKey)) {
			return `Duplicate sortOrder ${item.sortOrder} on ${item.day}.`;
		}
		seenSortOrders.add(sortKey);
	}

	return null;
}

/**
 * Validates lesson-to-period mappings against existing lesson slots and checks for overlaps.
 * @param items Candidate lesson mapping rows.
 * @param lessonPeriodsByDay Map of day to valid `periodNumber` values from `schedule_slots`.
 * @param scopeDay Optional single-day scope enforced across all items.
 * @returns Validation error message, or null when valid.
 */
export function validateLessonMappings(
	items: LessonValidationInput[],
	lessonPeriodsByDay: Map<DayOfWeek, Set<number>>,
	scopeDay?: DayOfWeek,
) {
	const byDay = new Map<DayOfWeek, LessonValidationInput[]>();

	for (const item of items) {
		if (scopeDay && item.day !== scopeDay) {
			return `Lesson day "${item.day}" does not match target day "${scopeDay}".`;
		}

		if (item.subject.trim().length === 0) {
			return 'Lesson subject cannot be empty.';
		}

		if (
			!Number.isInteger(item.startPeriod) ||
			!Number.isInteger(item.endPeriod) ||
			item.startPeriod < 0 ||
			item.endPeriod < item.startPeriod
		) {
			return `Lesson "${item.subject}" requires 0 <= startPeriod <= endPeriod.`;
		}

		const validPeriods = lessonPeriodsByDay.get(item.day);
		for (let p = item.startPeriod; p <= item.endPeriod; p++) {
			if (!validPeriods?.has(p)) {
				return `Lesson "${item.subject}" references missing lesson period ${p} on ${item.day}.`;
			}
		}

		const list = byDay.get(item.day) ?? [];
		list.push(item);
		byDay.set(item.day, list);
	}

	for (const [day, dayLessons] of byDay) {
		dayLessons.sort((a, b) => a.startPeriod - b.startPeriod);
		for (let i = 1; i < dayLessons.length; i++) {
			const prev = dayLessons[i - 1];
			const curr = dayLessons[i];
			if (prev && curr && curr.startPeriod <= prev.endPeriod) {
				return `Overlapping lessons on ${day}: "${prev.subject}" (${prev.startPeriod}–${prev.endPeriod}) and "${curr.subject}" (${curr.startPeriod}–${curr.endPeriod}).`;
			}
		}
	}

	return null;
}

/**
 * Validates duty roster entries before replacing DB rows.
 * @param items Candidate duty roster rows.
 * @param scopeDay Optional single-day scope enforced across all items.
 * @returns Validation error message, or null when valid.
 */
export function validateDutyEntries(
	items: DutyValidationInput[],
	scopeDay?: DayOfWeek,
) {
	const seen = new Set<string>();

	for (const item of items) {
		if (scopeDay && item.day !== scopeDay) {
			return `Duty day "${item.day}" does not match target day "${scopeDay}".`;
		}

		const key = `${item.day}:${item.userId}`;
		if (seen.has(key)) {
			return `Duplicate duty assignment for user ${item.userId} on ${item.day}.`;
		}
		seen.add(key);
	}

	return null;
}

type DayOfWeek = (typeof DAYS_OF_WEEK)[number];
type SlotType = (typeof SCHEDULE_SLOT_TYPES)[number];

interface SlotValidationInput {
	day: DayOfWeek;
	slotType: SlotType;
	periodNumber?: number | null;
	label: string;
	startTime: string;
	endTime: string;
	sortOrder: number;
}

interface LessonValidationInput {
	day: DayOfWeek;
	startPeriod: number;
	endPeriod: number;
	subject: string;
}

interface DutyValidationInput {
	day: DayOfWeek;
	userId: string;
}
