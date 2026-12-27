import type { DecorationType } from './constants';

export interface DecorationMeta {
	readonly slug: string;
	readonly name: string;
	readonly type: DecorationType;
	readonly description: string;
	readonly unlockHint: string;
}

export const DECORATIONS_META = [
	{
		slug: 'frame-dawn',
		name: 'Dawn Frame',
		type: 'frame',
		description: 'Bingkai pagi untuk check-in yang konsisten.',
		unlockHint: 'Reach Penjaga Pagi (Silver)',
	},
	{
		slug: 'frame-flame',
		name: 'Flame Frame',
		type: 'frame',
		description: 'Bingkai api untuk streak harian yang panjang.',
		unlockHint: 'Reach Unstoppable (Silver)',
	},
	{
		slug: 'frame-aurora',
		name: 'Aurora Frame',
		type: 'frame',
		description: 'Bingkai aurora untuk peraih poin jurnal tinggi.',
		unlockHint: 'Reach Maraton Kebiasaan (Gold)',
	},
	{
		slug: 'frame-obsidian',
		name: 'Obsidian Frame',
		type: 'frame',
		description: 'Bingkai gelap untuk penuntas tugas.',
		unlockHint: 'Reach Penakluk Tugas (Gold)',
	},
	{
		slug: 'banner-runner',
		name: 'Track Banner',
		type: 'banner',
		description: 'Banner lintasan untuk olahraga dengan bukti.',
		unlockHint: 'Reach Atlet RPL (Silver)',
	},
	{
		slug: 'banner-code',
		name: 'Terminal Banner',
		type: 'banner',
		description: 'Banner terminal untuk catatan jam belajar.',
		unlockHint: 'Reach Kutu Buku / Tukang Ngoding (Silver)',
	},
	{
		slug: 'banner-scholar',
		name: 'Scholar Banner',
		type: 'banner',
		description: 'Banner belajar untuk konsistensi ibadah.',
		unlockHint: 'Reach Ahli Ibadah (Gold)',
	},
	{
		slug: 'title-unstoppable',
		name: 'Unstoppable',
		type: 'title',
		description: 'Gelar profil untuk streak 30 hari.',
		unlockHint: 'Reach Unstoppable (Gold)',
	},
	{
		slug: 'title-perfect-day',
		name: 'Perfectionist',
		type: 'title',
		description: 'Gelar profil untuk hari dengan 100+ poin jurnal.',
		unlockHint: 'Reach Hari Sempurna (Silver)',
	},
	{
		slug: 'title-collector',
		name: 'Quest Hunter',
		type: 'title',
		description: 'Gelar profil untuk penyelesai misi adaptif.',
		unlockHint: 'Reach Pemburu Misi (Silver)',
	},
	{
		slug: 'title-morning-guard',
		name: 'Penjaga Pagi',
		type: 'title',
		description: 'Gelar profil untuk 100 check-in tepat waktu.',
		unlockHint: 'Reach Penjaga Pagi (Gold)',
	},
	{
		slug: 'title-comeback-kid',
		name: 'Comeback Kid',
		type: 'title',
		description: 'Gelar profil untuk pengguna freeze streak.',
		unlockHint: 'Reach Comeback Kid (Bronze)',
	},
	{
		slug: 'title-habit-marathon',
		name: 'Maraton Kebiasaan',
		type: 'title',
		description: 'Gelar profil untuk 1.500 poin jurnal harian.',
		unlockHint: 'Reach Maraton Kebiasaan (Silver)',
	},
	{
		slug: 'title-devout',
		name: 'Ahli Ibadah',
		type: 'title',
		description: 'Gelar profil untuk 21 hari ibadah sunnah inti penuh.',
		unlockHint: 'Reach Ahli Ibadah (Silver)',
	},
	{
		slug: 'title-extra-mile',
		name: 'Extra Mile',
		type: 'title',
		description: 'Gelar profil untuk 20 ibadah sunnah tambahan.',
		unlockHint: 'Reach Extra Mile (Silver)',
	},
	{
		slug: 'title-athlete',
		name: 'Atlet RPL',
		type: 'title',
		description: 'Gelar profil untuk 50 sesi olahraga dengan bukti.',
		unlockHint: 'Reach Atlet RPL (Gold)',
	},
	{
		slug: 'title-bookworm',
		name: 'Kutu Buku',
		type: 'title',
		description: 'Gelar profil untuk 50 jam belajar tercatat.',
		unlockHint: 'Reach Kutu Buku / Tukang Ngoding (Gold)',
	},
	{
		slug: 'title-task-conqueror',
		name: 'Penakluk Tugas',
		type: 'title',
		description: 'Gelar profil untuk 25 tugas terselesaikan.',
		unlockHint: 'Reach Penakluk Tugas (Silver)',
	},
	{
		slug: 'title-proactive',
		name: 'Proaktif',
		type: 'title',
		description: 'Gelar profil untuk 15 tugas dikumpulkan lebih awal.',
		unlockHint: 'Reach Proaktif (Silver)',
	},
	{
		slug: 'title-treasury-champion',
		name: 'Warga Taat Kas',
		type: 'title',
		description: 'Gelar profil untuk 12 kali bayar kas tepat waktu.',
		unlockHint: 'Reach Warga Taat Kas (Silver)',
	},
	{
		slug: 'title-identity',
		name: 'Punya Identitas',
		type: 'title',
		description: 'Gelar profil untuk melengkapi identitas profil.',
		unlockHint: 'Reach Rasa Punya Identitas (Bronze)',
	},
	{
		slug: 'title-mentor',
		name: 'Mentor Kelas',
		type: 'title',
		description: 'Gelar guru untuk pembuat tugas kelas.',
		unlockHint: 'Earn badge Perancang Tugas',
	},
	{
		slug: 'title-informer',
		name: 'Pembawa Kabar',
		type: 'title',
		description: 'Gelar guru untuk penerbit pengumuman kelas.',
		unlockHint: 'Earn badge Pembawa Kabar',
	},
	{
		slug: 'title-guardian',
		name: 'Pengawal Disiplin',
		type: 'title',
		description: 'Gelar guru untuk pengekspor rekap jurnal kelas.',
		unlockHint: 'Earn badge Pengawal Disiplin',
	},
	{
		slug: 'color-emerald',
		name: 'Emerald Accent',
		type: 'color',
		description: 'Aksen warna zamrud untuk profil.',
		unlockHint: 'Reach Penjaga Pagi (Bronze)',
	},
	{
		slug: 'color-amber',
		name: 'Amber Accent',
		type: 'color',
		description: 'Aksen warna kuning tua untuk profil.',
		unlockHint: 'Reach Warga Taat Kas (Bronze)',
	},
	{
		slug: 'color-rose',
		name: 'Rose Accent',
		type: 'color',
		description: 'Aksen warna mawar untuk profil.',
		unlockHint: 'Reach Proaktif (Bronze)',
	},
	{
		slug: 'color-gold',
		name: 'Gold Accent',
		type: 'color',
		description: 'Aksen warna emas untuk profil.',
		unlockHint: 'Reach Warga Taat Kas (Gold)',
	},
] as const satisfies readonly DecorationMeta[];

export type DecorationSlug = (typeof DECORATIONS_META)[number]['slug'];

export const DECORATIONS_BY_SLUG = new Map<string, DecorationMeta>(
	DECORATIONS_META.map((item) => [item.slug, item]),
);
