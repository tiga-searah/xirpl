import {
	QUEST_XP_DAILY,
	QUEST_XP_WEEKLY,
	type QuestKind,
} from './constants';

export interface QuestMeta {
	readonly slug: string;
	readonly name: string;
	readonly description: string;
	readonly kind: QuestKind;
	readonly target: number;
	readonly xpReward: number;
}

export const QUESTS_META = [
	{
		slug: 'kejar-deadline',
		name: 'Kejar Deadline',
		description: 'Selesaikan tugas yang tenggatnya kurang dari 24 jam.',
		kind: 'daily',
		target: 1,
		xpReward: QUEST_XP_DAILY,
	},
	{
		slug: 'cicil-lebih-awal',
		name: 'Cicil Lebih Awal',
		description: 'Selesaikan tugas maksimal 48 jam sejak dibuat.',
		kind: 'weekly',
		target: 1,
		xpReward: QUEST_XP_WEEKLY,
	},
	{
		slug: 'anti-ketinggalan',
		name: 'Anti Ketinggalan',
		description: 'Centang satu daftar tugas pengumuman sebelum hari H.',
		kind: 'weekly',
		target: 1,
		xpReward: QUEST_XP_WEEKLY,
	},
	{
		slug: 'bangkit-lagi',
		name: 'Bangkit Lagi',
		description:
			'Jurnal kemarin kosong. Isi ibadah, olahraga, dan belajar hari ini.',
		kind: 'daily',
		target: 3,
		xpReward: QUEST_XP_DAILY,
	},
	{
		slug: 'balas-dendam-pagi',
		name: 'Balas Dendam Pagi',
		description: 'Kemarin terlambat check-in. Check-in tepat waktu hari ini.',
		kind: 'daily',
		target: 1,
		xpReward: QUEST_XP_DAILY,
	},
	{
		slug: 'jangan-rebahan-terus',
		name: 'Jangan Rebahan Terus',
		description:
			'Belum olahraga 3 hari terakhir. Catat minimal 15 menit hari ini.',
		kind: 'daily',
		target: 1,
		xpReward: QUEST_XP_DAILY,
	},
	{
		slug: 'pemanasan-poin',
		name: 'Pemanasan Poin',
		description:
			'Rata-rata jurnal mingguanmu di bawah kelas. Kumpulkan 100 poin hari ini.',
		kind: 'daily',
		target: 100,
		xpReward: QUEST_XP_DAILY,
	},
	{
		slug: 'eksplorasi-sunnah',
		name: 'Eksplorasi Sunnah',
		description: 'Catat minimal 1 ibadah sunnah tambahan hari ini.',
		kind: 'daily',
		target: 1,
		xpReward: QUEST_XP_DAILY,
	},
	{
		slug: 'lunasi-kas',
		name: 'Lunasi Kas',
		description: 'Bayar kas mingguan pekan ini sebelum hari Minggu berakhir.',
		kind: 'weekly',
		target: 1,
		xpReward: QUEST_XP_WEEKLY,
	},
	{
		slug: 'kejar-bonus-event',
		name: 'Kejar Bonus Event',
		description:
			'Pengali event sedang aktif. Kumpulkan 100 poin jurnal hari ini.',
		kind: 'daily',
		target: 100,
		xpReward: QUEST_XP_DAILY,
	},
] as const satisfies readonly QuestMeta[];

export type QuestSlug = (typeof QUESTS_META)[number]['slug'];

export const QUESTS_BY_SLUG = new Map<string, QuestMeta>(
	QUESTS_META.map((item) => [item.slug, item]),
);
