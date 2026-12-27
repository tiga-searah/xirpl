import {
	JOURNAL_CORE_WORSHIP,
	JOURNAL_EXERCISE_INTENSITY_POINTS,
	JOURNAL_EXERCISE_PROOF_POINTS,
	JOURNAL_EXTRA_WORSHIP_POINTS,
	JOURNAL_GRACE_HOUR_WIB,
	JOURNAL_PERFORMED_POINTS,
	JOURNAL_STUDY_MEDIA_POINTS,
	JOURNAL_STUDY_PROOF_POINTS,
	JOURNAL_STUDY_TOPIC_POINTS,
} from '#lib/constants';
import { getWibMinutes, shiftDateString, toWibDateString } from './time';

/**
 * Checks whether a habit journal date is editable at the given moment.
 * Today is always editable; yesterday stays editable strictly before 03:00 WIB.
 * @param dateStr Target journal date (`YYYY-MM-DD`).
 * @param now Current timestamp.
 * @returns True when edits are permitted.
 */
export function isEditableJournalDate(dateStr: string, now = new Date()) {
	const today = toWibDateString(now);
	if (dateStr === today) {
		return true;
	}

	return (
		dateStr === shiftDateString(today, -1) &&
		getWibMinutes(now) < JOURNAL_GRACE_HOUR_WIB * 60
	);
}

/**
 * Scores a single worship entry (core or extra).
 * @param entry Worship entry flags and name.
 * @returns Points awarded for the entry.
 */
export function scoreWorshipEntry(entry: WorshipScoreInput) {
	if (!entry.completed) {
		return 0;
	}

	if (!entry.isCore) {
		return JOURNAL_EXTRA_WORSHIP_POINTS;
	}

	const core = JOURNAL_CORE_WORSHIP.find((item) => item.name === entry.name);
	return core?.points ?? 0;
}

/**
 * Scores exercise duration minutes according to Habit Journal tiers.
 * @param minutes Duration in minutes, or null.
 * @returns Duration component points.
 */
export function scoreExerciseDuration(minutes: number | null | undefined) {
	if (!minutes || minutes <= 0) return 0;
	if (minutes < 10) return 2;
	if (minutes < 20) return 5;
	if (minutes < 40) return 7;
	if (minutes < 60) return 9;
	return 12;
}

/**
 * Computes total points for the Exercise module.
 * @param input Exercise module payload.
 * @returns Total exercise points.
 */
export function scoreExercise(input: ExerciseScoreInput) {
	if (!input.performed) {
		return (
			JOURNAL_PERFORMED_POINTS.no +
			(input.skipReason?.trim() ? JOURNAL_PERFORMED_POINTS.skipReason : 0)
		);
	}

	let points = JOURNAL_PERFORMED_POINTS.yes;
	if (input.intensity) {
		points += JOURNAL_EXERCISE_INTENSITY_POINTS[input.intensity];
	}
	points += scoreExerciseDuration(input.durationMinutes);
	if (input.proofUrl?.trim()) {
		points += JOURNAL_EXERCISE_PROOF_POINTS;
	}
	return points;
}

/**
 * Scores study duration minutes according to Habit Journal tiers.
 * @param minutes Duration in minutes, or null.
 * @returns Duration component points.
 */
export function scoreStudyDuration(minutes: number | null | undefined) {
	if (!minutes || minutes <= 0) return 0;
	if (minutes < 5) return 1;
	if (minutes < 30) return 2;
	if (minutes < 60) return 4;
	if (minutes < 90) return 6;
	return 8;
}

/**
 * Computes total points for the Study module.
 * @param input Study module payload.
 * @returns Total study points.
 */
export function scoreStudy(input: StudyScoreInput) {
	if (!input.performed) {
		return (
			JOURNAL_PERFORMED_POINTS.no +
			(input.skipReason?.trim() ? JOURNAL_PERFORMED_POINTS.skipReason : 0)
		);
	}

	let points = JOURNAL_PERFORMED_POINTS.yes;
	if (input.topic?.trim()) {
		points += JOURNAL_STUDY_TOPIC_POINTS;
	}
	if (input.media?.trim()) {
		points += JOURNAL_STUDY_MEDIA_POINTS;
	}
	points += scoreStudyDuration(input.durationMinutes);
	if (input.startProofUrl?.trim()) {
		points += JOURNAL_STUDY_PROOF_POINTS;
	}
	if (input.finishProofUrl?.trim()) {
		points += JOURNAL_STUDY_PROOF_POINTS;
	}
	return points;
}

/**
 * Converts total Habit Journal points into XP (`+1 XP` per `2` points).
 * @param totalPoints Total journal points across all four modules.
 * @returns Floored integer XP reward.
 */
export function computeJournalXp(totalPoints: number) {
	return Math.floor(Math.max(0, totalPoints) / 2);
}

interface WorshipScoreInput {
	isCore: boolean;
	name: string;
	completed: boolean;
}

interface ExerciseScoreInput {
	performed: boolean;
	skipReason?: string | null;
	intensity?: 'light' | 'medium' | 'heavy' | null;
	durationMinutes?: number | null;
	proofUrl?: string | null;
}

interface StudyScoreInput {
	performed: boolean;
	skipReason?: string | null;
	topic?: string | null;
	media?: string | null;
	durationMinutes?: number | null;
	startProofUrl?: string | null;
	finishProofUrl?: string | null;
}
