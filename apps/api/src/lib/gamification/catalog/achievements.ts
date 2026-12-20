import { ACHIEVEMENT_XP_BY_TIER } from '../../constants';
import type { AchievementDef } from '../types';

export const ACHIEVEMENTS_CATALOG: readonly AchievementDef[] = [
	{
		slug: 'penjaga-pagi-bronze',
		family: 'penjaga-pagi',
		name: 'Penjaga Pagi (Bronze)',
		description: 'Complete 10 on-time check-ins.',
		tier: 'bronze',
		target: 10,
		xpReward: ACHIEVEMENT_XP_BY_TIER.bronze,
		decorationSlug: 'color-emerald',
		triggers: ['checkin.submitted'],
		progress(_ctx, nextStats) {
			return nextStats.onTimeCheckins;
		},
	},
	{
		slug: 'penjaga-pagi-silver',
		family: 'penjaga-pagi',
		name: 'Penjaga Pagi (Silver)',
		description: 'Complete 30 on-time check-ins.',
		tier: 'silver',
		target: 30,
		xpReward: ACHIEVEMENT_XP_BY_TIER.silver,
		decorationSlug: 'frame-dawn',
		triggers: ['checkin.submitted'],
		progress(_ctx, nextStats) {
			return nextStats.onTimeCheckins;
		},
	},
	{
		slug: 'penjaga-pagi-gold',
		family: 'penjaga-pagi',
		name: 'Penjaga Pagi (Gold)',
		description: 'Complete 100 on-time check-ins.',
		tier: 'gold',
		target: 100,
		xpReward: ACHIEVEMENT_XP_BY_TIER.gold,
		decorationSlug: null,
		triggers: ['checkin.submitted'],
		progress(_ctx, nextStats) {
			return nextStats.onTimeCheckins;
		},
	},
	{
		slug: 'unstoppable-bronze',
		family: 'unstoppable',
		name: 'Unstoppable (Bronze)',
		description: 'Reach a 7-day check-in streak.',
		tier: 'bronze',
		target: 7,
		xpReward: ACHIEVEMENT_XP_BY_TIER.bronze,
		decorationSlug: null,
		triggers: ['checkin.submitted'],
		progress(ctx) {
			return ctx.user.streakCount;
		},
	},
	{
		slug: 'unstoppable-silver',
		family: 'unstoppable',
		name: 'Unstoppable (Silver)',
		description: 'Reach a 14-day check-in streak.',
		tier: 'silver',
		target: 14,
		xpReward: ACHIEVEMENT_XP_BY_TIER.silver,
		decorationSlug: 'frame-flame',
		triggers: ['checkin.submitted'],
		progress(ctx) {
			return ctx.user.streakCount;
		},
	},
	{
		slug: 'unstoppable-gold',
		family: 'unstoppable',
		name: 'Unstoppable (Gold)',
		description: 'Reach a 30-day check-in streak.',
		tier: 'gold',
		target: 30,
		xpReward: ACHIEVEMENT_XP_BY_TIER.gold,
		decorationSlug: 'title-unstoppable',
		triggers: ['checkin.submitted'],
		progress(ctx) {
			return ctx.user.streakCount;
		},
	},
	{
		slug: 'comeback-kid-bronze',
		family: 'comeback-kid',
		name: 'Comeback Kid (Bronze)',
		description: 'Save your streak with a Streak Freeze 3 times.',
		tier: 'bronze',
		target: 3,
		xpReward: ACHIEVEMENT_XP_BY_TIER.bronze,
		decorationSlug: null,
		triggers: ['checkin.submitted'],
		progress(_ctx, nextStats) {
			return nextStats.freezeUsedCount;
		},
	},
	{
		slug: 'maraton-kebiasaan-bronze',
		family: 'maraton-kebiasaan',
		name: 'Maraton Kebiasaan (Bronze)',
		description: 'Accumulate 500 total Habit Journal points.',
		tier: 'bronze',
		target: 500,
		xpReward: ACHIEVEMENT_XP_BY_TIER.bronze,
		decorationSlug: null,
		triggers: ['journal.updated'],
		progress(_ctx, nextStats) {
			return nextStats.totalJournalPoints;
		},
	},
	{
		slug: 'maraton-kebiasaan-silver',
		family: 'maraton-kebiasaan',
		name: 'Maraton Kebiasaan (Silver)',
		description: 'Accumulate 1,500 total Habit Journal points.',
		tier: 'silver',
		target: 1_500,
		xpReward: ACHIEVEMENT_XP_BY_TIER.silver,
		decorationSlug: null,
		triggers: ['journal.updated'],
		progress(_ctx, nextStats) {
			return nextStats.totalJournalPoints;
		},
	},
	{
		slug: 'maraton-kebiasaan-gold',
		family: 'maraton-kebiasaan',
		name: 'Maraton Kebiasaan (Gold)',
		description: 'Accumulate 3,000 total Habit Journal points.',
		tier: 'gold',
		target: 3_000,
		xpReward: ACHIEVEMENT_XP_BY_TIER.gold,
		decorationSlug: 'frame-aurora',
		triggers: ['journal.updated'],
		progress(_ctx, nextStats) {
			return nextStats.totalJournalPoints;
		},
	},
	{
		slug: 'hari-sempurna-bronze',
		family: 'hari-sempurna',
		name: 'Hari Sempurna (Bronze)',
		description: 'Score 100+ journal points on 5 days.',
		tier: 'bronze',
		target: 5,
		xpReward: ACHIEVEMENT_XP_BY_TIER.bronze,
		decorationSlug: null,
		triggers: ['journal.updated'],
		progress(_ctx, nextStats) {
			return nextStats.perfectJournalDays;
		},
	},
	{
		slug: 'hari-sempurna-silver',
		family: 'hari-sempurna',
		name: 'Hari Sempurna (Silver)',
		description: 'Score 100+ journal points on 15 days.',
		tier: 'silver',
		target: 15,
		xpReward: ACHIEVEMENT_XP_BY_TIER.silver,
		decorationSlug: 'title-perfect-day',
		triggers: ['journal.updated'],
		progress(_ctx, nextStats) {
			return nextStats.perfectJournalDays;
		},
	},
	{
		slug: 'hari-sempurna-gold',
		family: 'hari-sempurna',
		name: 'Hari Sempurna (Gold)',
		description: 'Score 100+ journal points on 30 days.',
		tier: 'gold',
		target: 30,
		xpReward: ACHIEVEMENT_XP_BY_TIER.gold,
		decorationSlug: null,
		triggers: ['journal.updated'],
		progress(_ctx, nextStats) {
			return nextStats.perfectJournalDays;
		},
	},
	{
		slug: 'ahli-ibadah-bronze',
		family: 'ahli-ibadah',
		name: 'Ahli Ibadah (Bronze)',
		description: 'Complete all 4 core sunnah prayers on 7 days.',
		tier: 'bronze',
		target: 7,
		xpReward: ACHIEVEMENT_XP_BY_TIER.bronze,
		decorationSlug: null,
		triggers: ['journal.updated'],
		progress(_ctx, nextStats) {
			return nextStats.fullCoreWorshipDays;
		},
	},
	{
		slug: 'ahli-ibadah-silver',
		family: 'ahli-ibadah',
		name: 'Ahli Ibadah (Silver)',
		description: 'Complete all 4 core sunnah prayers on 21 days.',
		tier: 'silver',
		target: 21,
		xpReward: ACHIEVEMENT_XP_BY_TIER.silver,
		decorationSlug: null,
		triggers: ['journal.updated'],
		progress(_ctx, nextStats) {
			return nextStats.fullCoreWorshipDays;
		},
	},
	{
		slug: 'ahli-ibadah-gold',
		family: 'ahli-ibadah',
		name: 'Ahli Ibadah (Gold)',
		description: 'Complete all 4 core sunnah prayers on 30 days.',
		tier: 'gold',
		target: 30,
		xpReward: ACHIEVEMENT_XP_BY_TIER.gold,
		decorationSlug: 'banner-scholar',
		triggers: ['journal.updated'],
		progress(_ctx, nextStats) {
			return nextStats.fullCoreWorshipDays;
		},
	},
	{
		slug: 'extra-mile-silver',
		family: 'extra-mile',
		name: 'Extra Mile (Silver)',
		description: 'Log 20 extra sunnah worship entries.',
		tier: 'silver',
		target: 20,
		xpReward: ACHIEVEMENT_XP_BY_TIER.silver,
		decorationSlug: null,
		triggers: ['journal.updated'],
		progress(_ctx, nextStats) {
			return nextStats.extraSunnahCount;
		},
	},
	{
		slug: 'atlet-rpl-bronze',
		family: 'atlet-rpl',
		name: 'Atlet RPL (Bronze)',
		description: 'Complete 10 verified workout sessions.',
		tier: 'bronze',
		target: 10,
		xpReward: ACHIEVEMENT_XP_BY_TIER.bronze,
		decorationSlug: null,
		triggers: ['journal.updated'],
		progress(_ctx, nextStats) {
			return nextStats.verifiedWorkouts;
		},
	},
	{
		slug: 'atlet-rpl-silver',
		family: 'atlet-rpl',
		name: 'Atlet RPL (Silver)',
		description: 'Complete 25 verified workout sessions.',
		tier: 'silver',
		target: 25,
		xpReward: ACHIEVEMENT_XP_BY_TIER.silver,
		decorationSlug: 'banner-runner',
		triggers: ['journal.updated'],
		progress(_ctx, nextStats) {
			return nextStats.verifiedWorkouts;
		},
	},
	{
		slug: 'atlet-rpl-gold',
		family: 'atlet-rpl',
		name: 'Atlet RPL (Gold)',
		description: 'Complete 50 verified workout sessions.',
		tier: 'gold',
		target: 50,
		xpReward: ACHIEVEMENT_XP_BY_TIER.gold,
		decorationSlug: null,
		triggers: ['journal.updated'],
		progress(_ctx, nextStats) {
			return nextStats.verifiedWorkouts;
		},
	},
	{
		slug: 'kutu-buku-bronze',
		family: 'kutu-buku',
		name: 'Kutu Buku / Tukang Ngoding (Bronze)',
		description: 'Log 10 total study hours.',
		tier: 'bronze',
		target: 10,
		xpReward: ACHIEVEMENT_XP_BY_TIER.bronze,
		decorationSlug: null,
		triggers: ['journal.updated'],
		progress(_ctx, nextStats) {
			return Math.floor(nextStats.totalStudyMinutes / 60);
		},
	},
	{
		slug: 'kutu-buku-silver',
		family: 'kutu-buku',
		name: 'Kutu Buku / Tukang Ngoding (Silver)',
		description: 'Log 25 total study hours.',
		tier: 'silver',
		target: 25,
		xpReward: ACHIEVEMENT_XP_BY_TIER.silver,
		decorationSlug: 'banner-code',
		triggers: ['journal.updated'],
		progress(_ctx, nextStats) {
			return Math.floor(nextStats.totalStudyMinutes / 60);
		},
	},
	{
		slug: 'kutu-buku-gold',
		family: 'kutu-buku',
		name: 'Kutu Buku / Tukang Ngoding (Gold)',
		description: 'Log 50 total study hours.',
		tier: 'gold',
		target: 50,
		xpReward: ACHIEVEMENT_XP_BY_TIER.gold,
		decorationSlug: null,
		triggers: ['journal.updated'],
		progress(_ctx, nextStats) {
			return Math.floor(nextStats.totalStudyMinutes / 60);
		},
	},
	{
		slug: 'penakluk-tugas-bronze',
		family: 'penakluk-tugas',
		name: 'Penakluk Tugas (Bronze)',
		description: 'Complete 10 assignments.',
		tier: 'bronze',
		target: 10,
		xpReward: ACHIEVEMENT_XP_BY_TIER.bronze,
		decorationSlug: null,
		triggers: ['assignment.completed'],
		progress(_ctx, nextStats) {
			return nextStats.completedAssignments;
		},
	},
	{
		slug: 'penakluk-tugas-silver',
		family: 'penakluk-tugas',
		name: 'Penakluk Tugas (Silver)',
		description: 'Complete 25 assignments.',
		tier: 'silver',
		target: 25,
		xpReward: ACHIEVEMENT_XP_BY_TIER.silver,
		decorationSlug: null,
		triggers: ['assignment.completed'],
		progress(_ctx, nextStats) {
			return nextStats.completedAssignments;
		},
	},
	{
		slug: 'penakluk-tugas-gold',
		family: 'penakluk-tugas',
		name: 'Penakluk Tugas (Gold)',
		description: 'Complete 50 assignments.',
		tier: 'gold',
		target: 50,
		xpReward: ACHIEVEMENT_XP_BY_TIER.gold,
		decorationSlug: 'frame-obsidian',
		triggers: ['assignment.completed'],
		progress(_ctx, nextStats) {
			return nextStats.completedAssignments;
		},
	},
	{
		slug: 'proaktif-bronze',
		family: 'proaktif',
		name: 'Proaktif (Bronze)',
		description: 'Complete 5 assignments at least 24 hours early.',
		tier: 'bronze',
		target: 5,
		xpReward: ACHIEVEMENT_XP_BY_TIER.bronze,
		decorationSlug: 'color-rose',
		triggers: ['assignment.completed'],
		progress(_ctx, nextStats) {
			return nextStats.earlyAssignments;
		},
	},
	{
		slug: 'proaktif-silver',
		family: 'proaktif',
		name: 'Proaktif (Silver)',
		description: 'Complete 15 assignments at least 24 hours early.',
		tier: 'silver',
		target: 15,
		xpReward: ACHIEVEMENT_XP_BY_TIER.silver,
		decorationSlug: null,
		triggers: ['assignment.completed'],
		progress(_ctx, nextStats) {
			return nextStats.earlyAssignments;
		},
	},
	{
		slug: 'warga-taat-kas-bronze',
		family: 'warga-taat-kas',
		name: 'Warga Taat Kas (Bronze)',
		description: 'Pay weekly treasury dues on time 4 times.',
		tier: 'bronze',
		target: 4,
		xpReward: ACHIEVEMENT_XP_BY_TIER.bronze,
		decorationSlug: 'color-amber',
		triggers: ['treasury.due_paid'],
		progress(_ctx, nextStats) {
			return nextStats.onTimeDuesCount;
		},
	},
	{
		slug: 'warga-taat-kas-silver',
		family: 'warga-taat-kas',
		name: 'Warga Taat Kas (Silver)',
		description: 'Pay weekly treasury dues on time 12 times.',
		tier: 'silver',
		target: 12,
		xpReward: ACHIEVEMENT_XP_BY_TIER.silver,
		decorationSlug: null,
		triggers: ['treasury.due_paid'],
		progress(_ctx, nextStats) {
			return nextStats.onTimeDuesCount;
		},
	},
	{
		slug: 'warga-taat-kas-gold',
		family: 'warga-taat-kas',
		name: 'Warga Taat Kas (Gold)',
		description: 'Pay weekly treasury dues on time 24 times.',
		tier: 'gold',
		target: 24,
		xpReward: ACHIEVEMENT_XP_BY_TIER.gold,
		decorationSlug: 'color-gold',
		triggers: ['treasury.due_paid'],
		progress(_ctx, nextStats) {
			return nextStats.onTimeDuesCount;
		},
	},
	{
		slug: 'pemburu-misi-bronze',
		family: 'pemburu-misi',
		name: 'Pemburu Misi (Bronze)',
		description: 'Complete 10 adaptive quests.',
		tier: 'bronze',
		target: 10,
		xpReward: ACHIEVEMENT_XP_BY_TIER.bronze,
		decorationSlug: null,
		triggers: [],
		progress(_ctx, nextStats) {
			return nextStats.completedQuestsCount;
		},
	},
	{
		slug: 'pemburu-misi-silver',
		family: 'pemburu-misi',
		name: 'Pemburu Misi (Silver)',
		description: 'Complete 30 adaptive quests.',
		tier: 'silver',
		target: 30,
		xpReward: ACHIEVEMENT_XP_BY_TIER.silver,
		decorationSlug: 'title-collector',
		triggers: [],
		progress(_ctx, nextStats) {
			return nextStats.completedQuestsCount;
		},
	},
	{
		slug: 'pemburu-misi-gold',
		family: 'pemburu-misi',
		name: 'Pemburu Misi (Gold)',
		description: 'Complete 75 adaptive quests.',
		tier: 'gold',
		target: 75,
		xpReward: ACHIEVEMENT_XP_BY_TIER.gold,
		decorationSlug: null,
		triggers: [],
		progress(_ctx, nextStats) {
			return nextStats.completedQuestsCount;
		},
	},
	{
		slug: 'rasa-punya-identitas-bronze',
		family: 'rasa-punya-identitas',
		name: 'Rasa Punya Identitas (Bronze)',
		description: 'Set your avatar, bio, profile color, and equip a decoration.',
		tier: 'bronze',
		target: 4,
		xpReward: ACHIEVEMENT_XP_BY_TIER.bronze,
		decorationSlug: null,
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
];
