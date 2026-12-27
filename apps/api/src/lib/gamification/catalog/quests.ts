import { QUESTS_META, type QuestSlug } from '@xirpl/shared/gamification';
import { shiftDateString } from '#lib/utils/time';
import type { EvalContext, QuestDef } from '#lib/gamification/types';

type QuestRule = Pick<QuestDef, 'triggers' | 'shouldAssign' | 'progress'>;

const QUEST_RULES: Record<QuestSlug, QuestRule> = {
	'kejar-deadline': {
		triggers: ['assignment.completed', 'quests.viewed'],
		shouldAssign(_event, ctx) {
			return ctx.hasDueWithin24h;
		},
		progress(event) {
			if (event.type !== 'assignment.completed' || !event.deadline) {
				return 0;
			}
			const msLeft = event.deadline.getTime() - event.completedAt.getTime();
			return msLeft <= 24 * 60 * 60 * 1000 ? 1 : 0;
		},
	},
	'cicil-lebih-awal': {
		triggers: ['assignment.completed', 'quests.viewed'],
		shouldAssign(_event, ctx) {
			return ctx.hasRecentAssignment;
		},
		progress(event) {
			if (event.type !== 'assignment.completed') {
				return 0;
			}
			const elapsed = event.completedAt.getTime() - event.createdAt.getTime();
			return elapsed <= 48 * 60 * 60 * 1000 ? 1 : 0;
		},
	},
	'anti-ketinggalan': {
		triggers: ['announcement.todo_checked', 'quests.viewed'],
		shouldAssign(_event, ctx) {
			return ctx.hasActiveAnnouncementTodos;
		},
		progress(event) {
			return event.type === 'announcement.todo_checked' && event.checkedBeforeH0
				? 1
				: 0;
		},
	},
	'bangkit-lagi': {
		triggers: ['journal.updated', 'quests.viewed'],
		shouldAssign(_event, ctx) {
			const yj = ctx.recentJournals.find((j) => j.date === ctx.yesterday);
			return (
				!yj ||
				(yj.worshipEntries.length === 0 && !yj.exerciseEntry && !yj.studyEntry)
			);
		},
		progress(event, ctx) {
			if (event.type === 'journal.updated' && event.date === ctx.today) {
				return (
					(event.worshipCount > 0 ? 1 : 0) +
					(event.hasExercise ? 1 : 0) +
					(event.hasStudy ? 1 : 0)
				);
			}
			const tj = ctx.recentJournals.find((j) => j.date === ctx.today);
			if (!tj) return 0;
			return (
				(tj.worshipEntries.length > 0 ? 1 : 0) +
				(tj.exerciseEntry ? 1 : 0) +
				(tj.studyEntry ? 1 : 0)
			);
		},
	},
	'balas-dendam-pagi': {
		triggers: ['checkin.submitted', 'quests.viewed'],
		shouldAssign(_event, ctx) {
			return ctx.yesterdayCheckinIsLate;
		},
		progress(event) {
			return event.type === 'checkin.submitted' && !event.isLate ? 1 : 0;
		},
	},
	'jangan-rebahan-terus': {
		triggers: ['journal.updated', 'quests.viewed'],
		shouldAssign(_event, ctx) {
			return !hasExerciseLast3Days(ctx);
		},
		progress(event, ctx) {
			if (event.type === 'journal.updated' && event.date === ctx.today) {
				return event.exercisePerformed && event.exerciseDurationMinutes >= 15
					? 1
					: 0;
			}
			const tj = ctx.recentJournals.find((j) => j.date === ctx.today);
			return tj?.exerciseEntry?.performed &&
				(tj.exerciseEntry.durationMinutes ?? 0) >= 15
				? 1
				: 0;
		},
	},
	'pemanasan-poin': {
		triggers: ['journal.updated', 'quests.viewed'],
		shouldAssign(_event, ctx) {
			return (
				ctx.classWeekAvgPoints > 0 &&
				ctx.recentJournals.reduce((sum, j) => sum + j.totalPoints, 0) <
					ctx.classWeekAvgPoints
			);
		},
		progress(event, ctx) {
			if (event.type === 'journal.updated' && event.date === ctx.today) {
				return event.totalPoints;
			}
			return (
				ctx.recentJournals.find((j) => j.date === ctx.today)?.totalPoints ?? 0
			);
		},
	},
	'eksplorasi-sunnah': {
		triggers: ['journal.updated', 'quests.viewed'],
		shouldAssign() {
			return true;
		},
		progress(event, ctx) {
			if (event.type === 'journal.updated' && event.date === ctx.today) {
				return event.hasExtraSunnah ? 1 : 0;
			}
			const tj = ctx.recentJournals.find((j) => j.date === ctx.today);
			return tj?.worshipEntries.some((w) => !w.isCore && w.completed) ? 1 : 0;
		},
	},
	'lunasi-kas': {
		triggers: ['treasury.due_paid', 'quests.viewed'],
		shouldAssign(_event, ctx) {
			return (
				!ctx.currentDuePaid &&
				ctx.today >= ctx.effectiveKasDate &&
				ctx.today <= ctx.dueDeadlineDate
			);
		},
		progress(event, ctx) {
			return event.type === 'treasury.due_paid' || ctx.currentDuePaid ? 1 : 0;
		},
	},
	'kejar-bonus-event': {
		triggers: ['journal.updated', 'quests.viewed'],
		shouldAssign(_event, ctx) {
			return ctx.journalEventMultiplier > 1;
		},
		progress(event, ctx) {
			if (event.type === 'journal.updated' && event.date === ctx.today) {
				return event.totalPoints;
			}
			return (
				ctx.recentJournals.find((j) => j.date === ctx.today)?.totalPoints ?? 0
			);
		},
	},
};

export const QUESTS_CATALOG: readonly QuestDef[] = QUESTS_META.map((meta) => ({
	...meta,
	...QUEST_RULES[meta.slug],
}));

/**
 * Checks whether the student logged performed exercise in the 3 days before today.
 * @param ctx Evaluation context containing recent journal snapshots.
 */
function hasExerciseLast3Days(ctx: EvalContext) {
	const threeDaysAgo = shiftDateString(ctx.today, -2);
	return ctx.recentJournals.some(
		(j) =>
			j.date >= threeDaysAgo &&
			j.date < ctx.today &&
			j.exerciseEntry?.performed === true,
	);
}
