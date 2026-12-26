import { ACHIEVEMENT_XP_BY_TIER } from '../../constants';
import type { AchievementDef } from '../types';

export const ACHIEVEMENTS_CATALOG: readonly AchievementDef[] = [
	{
		slug: 'penjaga-pagi-bronze',
		family: 'penjaga-pagi',
		name: 'Penjaga Pagi (Bronze)',
		description: 'Check-in tepat waktu sebanyak 10 kali.',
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
		description: 'Check-in tepat waktu sebanyak 30 kali.',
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
		description: 'Check-in tepat waktu sebanyak 100 kali.',
		tier: 'gold',
		target: 100,
		xpReward: ACHIEVEMENT_XP_BY_TIER.gold,
		decorationSlug: 'title-morning-guard',
		triggers: ['checkin.submitted'],
		progress(_ctx, nextStats) {
			return nextStats.onTimeCheckins;
		},
	},
	{
		slug: 'unstoppable-bronze',
		family: 'unstoppable',
		name: 'Unstoppable (Bronze)',
		description: 'Pertahankan streak check-in selama 7 hari.',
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
		description: 'Pertahankan streak check-in selama 14 hari.',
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
		description: 'Pertahankan streak check-in selama 30 hari.',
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
		description: 'Pakai freeze untuk menyelamatkan streak sebanyak 3 kali.',
		tier: 'bronze',
		target: 3,
		xpReward: ACHIEVEMENT_XP_BY_TIER.bronze,
		decorationSlug: 'title-comeback-kid',
		triggers: ['checkin.submitted'],
		progress(_ctx, nextStats) {
			return nextStats.freezeUsedCount;
		},
	},
	{
		slug: 'maraton-kebiasaan-bronze',
		family: 'maraton-kebiasaan',
		name: 'Maraton Kebiasaan (Bronze)',
		description: 'Kumpulkan 500 poin jurnal harian.',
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
		description: 'Kumpulkan 1.500 poin jurnal harian.',
		tier: 'silver',
		target: 1_500,
		xpReward: ACHIEVEMENT_XP_BY_TIER.silver,
		decorationSlug: 'title-habit-marathon',
		triggers: ['journal.updated'],
		progress(_ctx, nextStats) {
			return nextStats.totalJournalPoints;
		},
	},
	{
		slug: 'maraton-kebiasaan-gold',
		family: 'maraton-kebiasaan',
		name: 'Maraton Kebiasaan (Gold)',
		description: 'Kumpulkan 3.000 poin jurnal harian.',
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
		description: 'Capai 100 poin jurnal selama 5 hari.',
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
		description: 'Capai 100 poin jurnal selama 15 hari.',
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
		description: 'Capai 100 poin jurnal selama 30 hari.',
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
		description: 'Lengkapi 4 ibadah sunnah inti selama 7 hari.',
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
		description: 'Lengkapi 4 ibadah sunnah inti selama 21 hari.',
		tier: 'silver',
		target: 21,
		xpReward: ACHIEVEMENT_XP_BY_TIER.silver,
		decorationSlug: 'title-devout',
		triggers: ['journal.updated'],
		progress(_ctx, nextStats) {
			return nextStats.fullCoreWorshipDays;
		},
	},
	{
		slug: 'ahli-ibadah-gold',
		family: 'ahli-ibadah',
		name: 'Ahli Ibadah (Gold)',
		description: 'Lengkapi 4 ibadah sunnah inti selama 30 hari.',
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
		description: 'Catat 20 ibadah sunnah tambahan.',
		tier: 'silver',
		target: 20,
		xpReward: ACHIEVEMENT_XP_BY_TIER.silver,
		decorationSlug: 'title-extra-mile',
		triggers: ['journal.updated'],
		progress(_ctx, nextStats) {
			return nextStats.extraSunnahCount;
		},
	},
	{
		slug: 'atlet-rpl-bronze',
		family: 'atlet-rpl',
		name: 'Atlet RPL (Bronze)',
		description: 'Catat 10 sesi olahraga dengan bukti.',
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
		description: 'Catat 25 sesi olahraga dengan bukti.',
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
		description: 'Catat 50 sesi olahraga dengan bukti.',
		tier: 'gold',
		target: 50,
		xpReward: ACHIEVEMENT_XP_BY_TIER.gold,
		decorationSlug: 'title-athlete',
		triggers: ['journal.updated'],
		progress(_ctx, nextStats) {
			return nextStats.verifiedWorkouts;
		},
	},
	{
		slug: 'kutu-buku-bronze',
		family: 'kutu-buku',
		name: 'Kutu Buku / Tukang Ngoding (Bronze)',
		description: 'Catat total 10 jam belajar.',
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
		description: 'Catat total 25 jam belajar.',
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
		description: 'Catat total 50 jam belajar.',
		tier: 'gold',
		target: 50,
		xpReward: ACHIEVEMENT_XP_BY_TIER.gold,
		decorationSlug: 'title-bookworm',
		triggers: ['journal.updated'],
		progress(_ctx, nextStats) {
			return Math.floor(nextStats.totalStudyMinutes / 60);
		},
	},
	{
		slug: 'penakluk-tugas-bronze',
		family: 'penakluk-tugas',
		name: 'Penakluk Tugas (Bronze)',
		description: 'Selesaikan 10 tugas.',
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
		description: 'Selesaikan 25 tugas.',
		tier: 'silver',
		target: 25,
		xpReward: ACHIEVEMENT_XP_BY_TIER.silver,
		decorationSlug: 'title-task-conqueror',
		triggers: ['assignment.completed'],
		progress(_ctx, nextStats) {
			return nextStats.completedAssignments;
		},
	},
	{
		slug: 'penakluk-tugas-gold',
		family: 'penakluk-tugas',
		name: 'Penakluk Tugas (Gold)',
		description: 'Selesaikan 50 tugas.',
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
		description: 'Kumpulkan 5 tugas minimal 24 jam lebih awal.',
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
		description: 'Kumpulkan 15 tugas minimal 24 jam lebih awal.',
		tier: 'silver',
		target: 15,
		xpReward: ACHIEVEMENT_XP_BY_TIER.silver,
		decorationSlug: 'title-proactive',
		triggers: ['assignment.completed'],
		progress(_ctx, nextStats) {
			return nextStats.earlyAssignments;
		},
	},
	{
		slug: 'warga-taat-kas-bronze',
		family: 'warga-taat-kas',
		name: 'Warga Taat Kas (Bronze)',
		description: 'Bayar kas mingguan tepat waktu sebanyak 4 kali.',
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
		description: 'Bayar kas mingguan tepat waktu sebanyak 12 kali.',
		tier: 'silver',
		target: 12,
		xpReward: ACHIEVEMENT_XP_BY_TIER.silver,
		decorationSlug: 'title-treasury-champion',
		triggers: ['treasury.due_paid'],
		progress(_ctx, nextStats) {
			return nextStats.onTimeDuesCount;
		},
	},
	{
		slug: 'warga-taat-kas-gold',
		family: 'warga-taat-kas',
		name: 'Warga Taat Kas (Gold)',
		description: 'Bayar kas mingguan tepat waktu sebanyak 24 kali.',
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
		description: 'Selesaikan 10 misi adaptif.',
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
		description: 'Selesaikan 30 misi adaptif.',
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
		description: 'Selesaikan 75 misi adaptif.',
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
		description: 'Atur foto, bio, warna profil, dan pasang 1 dekorasi.',
		tier: 'bronze',
		target: 4,
		xpReward: ACHIEVEMENT_XP_BY_TIER.bronze,
		decorationSlug: 'title-identity',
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
