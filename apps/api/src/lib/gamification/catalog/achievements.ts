import {
	ACHIEVEMENTS_META,
	type AchievementSlug,
} from '@xirpl/shared/gamification';
import type { AchievementDef } from '#lib/gamification/types';

type AchievementRule = Pick<AchievementDef, 'triggers' | 'progress'>;

const ACHIEVEMENT_RULES: Record<AchievementSlug, AchievementRule> = {
	'penjaga-pagi-bronze': {
		triggers: ['checkin.submitted'],
		progress(_ctx, nextStats) {
			return nextStats.onTimeCheckins;
		},
	},
	'penjaga-pagi-silver': {
		triggers: ['checkin.submitted'],
		progress(_ctx, nextStats) {
			return nextStats.onTimeCheckins;
		},
	},
	'penjaga-pagi-gold': {
		triggers: ['checkin.submitted'],
		progress(_ctx, nextStats) {
			return nextStats.onTimeCheckins;
		},
	},
	'unstoppable-bronze': {
		triggers: ['checkin.submitted'],
		progress(ctx) {
			return ctx.user.streakCount;
		},
	},
	'unstoppable-silver': {
		triggers: ['checkin.submitted'],
		progress(ctx) {
			return ctx.user.streakCount;
		},
	},
	'unstoppable-gold': {
		triggers: ['checkin.submitted'],
		progress(ctx) {
			return ctx.user.streakCount;
		},
	},
	'comeback-kid-bronze': {
		triggers: ['checkin.submitted'],
		progress(_ctx, nextStats) {
			return nextStats.freezeUsedCount;
		},
	},
	'maraton-kebiasaan-bronze': {
		triggers: ['journal.updated'],
		progress(_ctx, nextStats) {
			return nextStats.totalJournalPoints;
		},
	},
	'maraton-kebiasaan-silver': {
		triggers: ['journal.updated'],
		progress(_ctx, nextStats) {
			return nextStats.totalJournalPoints;
		},
	},
	'maraton-kebiasaan-gold': {
		triggers: ['journal.updated'],
		progress(_ctx, nextStats) {
			return nextStats.totalJournalPoints;
		},
	},
	'hari-sempurna-bronze': {
		triggers: ['journal.updated'],
		progress(_ctx, nextStats) {
			return nextStats.perfectJournalDays;
		},
	},
	'hari-sempurna-silver': {
		triggers: ['journal.updated'],
		progress(_ctx, nextStats) {
			return nextStats.perfectJournalDays;
		},
	},
	'hari-sempurna-gold': {
		triggers: ['journal.updated'],
		progress(_ctx, nextStats) {
			return nextStats.perfectJournalDays;
		},
	},
	'ahli-ibadah-bronze': {
		triggers: ['journal.updated'],
		progress(_ctx, nextStats) {
			return nextStats.fullCoreWorshipDays;
		},
	},
	'ahli-ibadah-silver': {
		triggers: ['journal.updated'],
		progress(_ctx, nextStats) {
			return nextStats.fullCoreWorshipDays;
		},
	},
	'ahli-ibadah-gold': {
		triggers: ['journal.updated'],
		progress(_ctx, nextStats) {
			return nextStats.fullCoreWorshipDays;
		},
	},
	'extra-mile-silver': {
		triggers: ['journal.updated'],
		progress(_ctx, nextStats) {
			return nextStats.extraSunnahCount;
		},
	},
	'atlet-rpl-bronze': {
		triggers: ['journal.updated'],
		progress(_ctx, nextStats) {
			return nextStats.verifiedWorkouts;
		},
	},
	'atlet-rpl-silver': {
		triggers: ['journal.updated'],
		progress(_ctx, nextStats) {
			return nextStats.verifiedWorkouts;
		},
	},
	'atlet-rpl-gold': {
		triggers: ['journal.updated'],
		progress(_ctx, nextStats) {
			return nextStats.verifiedWorkouts;
		},
	},
	'kutu-buku-bronze': {
		triggers: ['journal.updated'],
		progress(_ctx, nextStats) {
			return Math.floor(nextStats.totalStudyMinutes / 60);
		},
	},
	'kutu-buku-silver': {
		triggers: ['journal.updated'],
		progress(_ctx, nextStats) {
			return Math.floor(nextStats.totalStudyMinutes / 60);
		},
	},
	'kutu-buku-gold': {
		triggers: ['journal.updated'],
		progress(_ctx, nextStats) {
			return Math.floor(nextStats.totalStudyMinutes / 60);
		},
	},
	'penakluk-tugas-bronze': {
		triggers: ['assignment.completed'],
		progress(_ctx, nextStats) {
			return nextStats.completedAssignments;
		},
	},
	'penakluk-tugas-silver': {
		triggers: ['assignment.completed'],
		progress(_ctx, nextStats) {
			return nextStats.completedAssignments;
		},
	},
	'penakluk-tugas-gold': {
		triggers: ['assignment.completed'],
		progress(_ctx, nextStats) {
			return nextStats.completedAssignments;
		},
	},
	'proaktif-bronze': {
		triggers: ['assignment.completed'],
		progress(_ctx, nextStats) {
			return nextStats.earlyAssignments;
		},
	},
	'proaktif-silver': {
		triggers: ['assignment.completed'],
		progress(_ctx, nextStats) {
			return nextStats.earlyAssignments;
		},
	},
	'warga-taat-kas-bronze': {
		triggers: ['treasury.due_paid'],
		progress(_ctx, nextStats) {
			return nextStats.onTimeDuesCount;
		},
	},
	'warga-taat-kas-silver': {
		triggers: ['treasury.due_paid'],
		progress(_ctx, nextStats) {
			return nextStats.onTimeDuesCount;
		},
	},
	'warga-taat-kas-gold': {
		triggers: ['treasury.due_paid'],
		progress(_ctx, nextStats) {
			return nextStats.onTimeDuesCount;
		},
	},
	'pemburu-misi-bronze': {
		triggers: [],
		progress(_ctx, nextStats) {
			return nextStats.completedQuestsCount;
		},
	},
	'pemburu-misi-silver': {
		triggers: [],
		progress(_ctx, nextStats) {
			return nextStats.completedQuestsCount;
		},
	},
	'pemburu-misi-gold': {
		triggers: [],
		progress(_ctx, nextStats) {
			return nextStats.completedQuestsCount;
		},
	},
	'rasa-punya-identitas-bronze': {
		triggers: ['profile.updated'],
		progress(ctx) {
			return (
				(ctx.user.avatarUrl ? 1 : 0) +
				(ctx.user.bio ? 1 : 0) +
				(ctx.user.profileColor ? 1 : 0) +
				(ctx.equippedCount > 0 ? 1 : 0)
			);
		},
	},
};

export const ACHIEVEMENTS_CATALOG: readonly AchievementDef[] =
	ACHIEVEMENTS_META.map((meta) => ({
		...meta,
		...ACHIEVEMENT_RULES[meta.slug],
	}));
