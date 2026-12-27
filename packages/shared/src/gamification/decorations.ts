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
