import { QUEST_XP_DAILY, QUEST_XP_WEEKLY } from '../../constants';
import { shiftDateString } from '../../utils/time';
import type { EvalContext, QuestDef } from '../types';

export const QUESTS_CATALOG: readonly QuestDef[] = [
	{
		slug: 'kejar-deadline',
		name: 'Kejar Deadline',
		description: 'Finish an assignment that is due within 24 hours.',
		kind: 'daily',
		target: 1,
		xpReward: QUEST_XP_DAILY,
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
	{
		slug: 'cicil-lebih-awal',
		name: 'Cicil Lebih Awal',
		description: 'Finish an assignment within 48 hours of being published.',
		kind: 'weekly',
		target: 1,
		xpReward: QUEST_XP_WEEKLY,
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
	{
		slug: 'anti-ketinggalan',
		name: 'Anti Ketinggalan',
		description: 'Complete an active announcement checklist item before H-0.',
		kind: 'weekly',
		target: 1,
		xpReward: QUEST_XP_WEEKLY,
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
	{
		slug: 'bangkit-lagi',
		name: 'Bangkit Lagi',
		description:
			"Yesterday's journal was empty — fill worship, exercise, and study today.",
		kind: 'daily',
		target: 3,
		xpReward: QUEST_XP_DAILY,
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
	{
		slug: 'balas-dendam-pagi',
		name: 'Balas Dendam Pagi',
		description: "Yesterday's check-in was late — check in on time today.",
		kind: 'daily',
		target: 1,
		xpReward: QUEST_XP_DAILY,
		triggers: ['checkin.submitted', 'quests.viewed'],
		shouldAssign(_event, ctx) {
			return ctx.yesterdayCheckinIsLate;
		},
		progress(event) {
			return event.type === 'checkin.submitted' && !event.isLate ? 1 : 0;
		},
	},
	{
		slug: 'jangan-rebahan-terus',
		name: 'Jangan Rebahan Terus',
		description:
			'No exercise in the last 3 days — log at least 15 minutes today.',
		kind: 'daily',
		target: 1,
		xpReward: QUEST_XP_DAILY,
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
	{
		slug: 'pemanasan-poin',
		name: 'Pemanasan Poin',
		description:
			'Your weekly journal average is below class average — hit 100 pts today.',
		kind: 'daily',
		target: 100,
		xpReward: QUEST_XP_DAILY,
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
	{
		slug: 'eksplorasi-sunnah',
		name: 'Eksplorasi Sunnah',
		description: 'Add at least 1 extra sunnah worship entry today.',
		kind: 'daily',
		target: 1,
		xpReward: QUEST_XP_DAILY,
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
	{
		slug: 'lunasi-kas',
		name: 'Lunasi Kas',
		description: "Pay this week's class treasury dues before Sunday ends.",
		kind: 'weekly',
		target: 1,
		xpReward: QUEST_XP_WEEKLY,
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
	{
		slug: 'kejar-bonus-event',
		name: 'Kejar Bonus Event',
		description:
			'An Event multiplier is active — earn 100+ Habit Journal points today.',
		kind: 'daily',
		target: 100,
		xpReward: QUEST_XP_DAILY,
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
];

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
