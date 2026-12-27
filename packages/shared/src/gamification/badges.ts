import type { BadgeCategory } from './constants';

export const BADGES_META = [
	{
		slug: 'detik-detik-terakhir',
		name: 'Detik-detik Terakhir',
		description: 'Kumpulkan tugas kurang dari 1 jam sebelum tenggat.',
		category: 'deadlines',
		audience: 'student',
	},
	{
		slug: 'clutch-player',
		name: 'Clutch Player',
		description: 'Kumpulkan tugas kurang dari 5 menit sebelum tenggat.',
		category: 'deadlines',
		audience: 'student',
	},
	{
		slug: 'jalur-langit',
		name: 'Jalur Langit',
		description: 'Check-in di menit terakhir sebelum batas terlambat.',
		category: 'deadlines',
		audience: 'student',
	},
	{
		slug: 'burung-hantu',
		name: 'Burung Hantu',
		description: 'Isi jurnal harian antara pukul 01.00 sampai 02.59 WIB.',
		category: 'habits',
		audience: 'student',
	},
	{
		slug: 'kalong-rpl',
		name: 'Kalong RPL',
		description: 'Isi jurnal lewat tengah malam selama 5 hari beruntun.',
		category: 'habits',
		audience: 'student',
	},
	{
		slug: 'early-bird',
		name: 'Early Bird',
		description: 'Check-in pukul 06.00–06.10 WIB selama 5 hari kerja beruntun.',
		category: 'habits',
		audience: 'student',
	},
	{
		slug: 'no-skip-day',
		name: 'No Skip Day',
		description: 'Isi jurnal tanpa alasan skip selama 7 hari beruntun.',
		category: 'habits',
		audience: 'student',
	},
	{
		slug: 'pemalas',
		name: 'Pemalas',
		description: 'Nol poin jurnal selama satu bulan penuh.',
		category: 'habits',
		audience: 'student',
	},
	{
		slug: 'atlet-rebahan',
		name: 'Atlet Rebahan',
		description: 'Catat tidak olahraga selama 7 hari beruntun.',
		category: 'habits',
		audience: 'student',
	},
	{
		slug: 'pelari-kalcer',
		name: 'Pelari Kalcer',
		description:
			'Catat olahraga jenis lari selama 60 menit atau lebih dalam satu hari.',
		category: 'habits',
		audience: 'student',
	},
	{
		slug: 'jos-gandos',
		name: 'Jos Gandos',
		description: 'Raih 5 hari jurnal harian sempurna tanpa celah.',
		category: 'social',
		audience: 'student',
	},
	{
		slug: 'wong-jago',
		name: 'Wong Jago',
		description: 'Peringkat 1 di papan XP bulanan.',
		category: 'social',
		audience: 'student',
	},
	{
		slug: 'sultan-kelas',
		name: 'Sultan Kelas',
		description: 'Bayar kas di muka untuk 24 minggu atau lebih.',
		category: 'social',
		audience: 'student',
	},
	{
		slug: 'bendahara-paling-sabar',
		name: 'Bendahara Paling Sabar',
		description: 'Catat 20 transaksi kas kelas atau lebih.',
		category: 'social',
		audience: 'student',
	},
	{
		slug: 'anti-ketinggalan',
		name: 'Anti Ketinggalan',
		description: 'Selesaikan 5 daftar tugas pengumuman sebelum hari H.',
		category: 'social',
		audience: 'student',
	},
	{
		slug: 'perancang-tugas',
		name: 'Perancang Tugas',
		description: 'Buat tugas pertama untuk kelas.',
		category: 'social',
		audience: 'teacher',
	},
	{
		slug: 'pembawa-kabar',
		name: 'Pembawa Kabar',
		description: 'Publikasikan pengumuman pertama untuk kelas.',
		category: 'social',
		audience: 'teacher',
	},
	{
		slug: 'pengawal-disiplin',
		name: 'Pengawal Disiplin',
		description: 'Ekspor rekap jurnal kelas untuk pertama kali.',
		category: 'social',
		audience: 'teacher',
	},
	{
		slug: 'pejuang-bazar',
		name: 'Pejuang Bazar',
		description: 'Catat satu pesanan bazaar kelas.',
		category: 'misc',
		audience: 'student',
	},
	{
		slug: 'collector',
		name: 'Collector',
		description: 'Kumpulkan 10 lencana.',
		category: 'misc',
		audience: 'all',
	},
] as const satisfies readonly BadgeMeta[];

export const BADGES_BY_SLUG = new Map<string, BadgeMeta>(
	BADGES_META.map((item) => [item.slug, item]),
);

export type GamificationAudience = 'student' | 'teacher' | 'all';

export type BadgeSlug = (typeof BADGES_META)[number]['slug'];

export interface BadgeMeta {
	readonly slug: string;
	readonly name: string;
	readonly description: string;
	readonly category: BadgeCategory;
	readonly audience?: GamificationAudience;
}
