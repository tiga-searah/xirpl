import IconAward from '@tabler/icons-svelte-runes/icons/award';
import IconChecklist from '@tabler/icons-svelte-runes/icons/checklist';
import IconClock from '@tabler/icons-svelte-runes/icons/clock';
import IconCode from '@tabler/icons-svelte-runes/icons/code';
import IconCoin from '@tabler/icons-svelte-runes/icons/coin';
import IconFlame from '@tabler/icons-svelte-runes/icons/flame';
import IconMoon from '@tabler/icons-svelte-runes/icons/moon';
import IconRepeat from '@tabler/icons-svelte-runes/icons/repeat';
import IconRun from '@tabler/icons-svelte-runes/icons/run';
import IconStar from '@tabler/icons-svelte-runes/icons/star';
import IconSun from '@tabler/icons-svelte-runes/icons/sun';
import IconSunrise from '@tabler/icons-svelte-runes/icons/sunrise';
import IconTarget from '@tabler/icons-svelte-runes/icons/target';
import IconTrophy from '@tabler/icons-svelte-runes/icons/trophy';
import IconUser from '@tabler/icons-svelte-runes/icons/user';
import type {
	AchievementTier,
	DecorationType,
	ProfileVisibility,
	UserProfile,
} from './types.js';

// -- Visibility ----------------------
export const DEFAULT_PROFILE_VISIBILITY = {
	featuredMedals: true,
	featuredBadges: true,
	recentlyEarned: true,
	journals: true,
	assignments: true,
} as const satisfies ProfileVisibility;

// -- Labels & Defaults ---------------
export const DECORATION_TYPE_LABELS = {
	frame: 'Bingkai',
	banner: 'Banner',
	title: 'Gelar',
	color: 'Warna',
} as const satisfies Record<DecorationType, string>;

const DEFAULT_FRAME_RING_CLASS = 'border-border';

const DEFAULT_BANNER_STYLE = {
	label: 'Bawaan',
	className:
		'bg-linear-to-br from-brand/25 via-brand-soft to-muted dark:from-brand/30 dark:via-brand/10 dark:to-background',
	patternClass: '',
};

const DEFAULT_TIER_STYLE = {
	label: 'Lencana',
	badgeClass: 'bg-muted text-muted-foreground border-border',
	iconClass: 'text-muted-foreground',
	ringClass: 'border-border',
	surfaceClass: 'bg-muted/50',
};

// -- Frames --------------------------
export const FRAME_STYLES = {
	'frame-dawn': {
		label: 'Bingkai Fajar',
		ringClass:
			'border-amber-400 ring-2 ring-amber-300/70 dark:border-amber-300 dark:ring-amber-400/50',
		accentClass: 'bg-amber-400/20 text-amber-700 dark:text-amber-300',
	},
	'frame-flame': {
		label: 'Bingkai Api',
		ringClass:
			'border-orange-500 ring-2 ring-orange-400/70 dark:border-orange-400 dark:ring-orange-500/50',
		accentClass: 'bg-orange-500/15 text-orange-700 dark:text-orange-300',
	},
	'frame-aurora': {
		label: 'Bingkai Aurora',
		ringClass:
			'border-teal-400 ring-2 ring-emerald-300/70 dark:border-teal-300 dark:ring-emerald-400/50',
		accentClass: 'bg-teal-500/15 text-teal-700 dark:text-teal-300',
	},
	'frame-obsidian': {
		label: 'Bingkai Obsidian',
		ringClass:
			'border-slate-800 ring-2 ring-slate-500/50 dark:border-slate-200 dark:ring-slate-400/50',
		accentClass:
			'bg-slate-800/15 text-slate-800 dark:bg-slate-200/15 dark:text-slate-200',
	},
} as const;

/**
 * Returns the visual style metadata for a frame decoration slug.
 * @param slug Decoration slug to resolve.
 */
export function getFrameStyle(slug: string | null | undefined) {
	if (!slug) return null;
	return FRAME_STYLES[slug as keyof typeof FRAME_STYLES] ?? null;
}

/**
 * Returns the ring and border classes to apply around an avatar for a frame slug.
 * @param slug Equipped frame decoration slug.
 */
export function getFrameRingClass(slug: string | null | undefined) {
	return getFrameStyle(slug)?.ringClass ?? DEFAULT_FRAME_RING_CLASS;
}

// -- Banners -------------------------
export const BANNER_STYLES = {
	'banner-runner': {
		label: 'Banner Lintasan',
		className:
			'bg-linear-to-br from-emerald-500/35 via-teal-400/20 to-amber-200/30 dark:from-emerald-600/35 dark:via-teal-700/25 dark:to-amber-900/20',
		patternClass:
			'bg-[repeating-linear-gradient(-45deg,transparent,transparent_12px,rgba(255,255,255,0.16)_12px,rgba(255,255,255,0.16)_14px)] dark:bg-[repeating-linear-gradient(-45deg,transparent,transparent_12px,rgba(255,255,255,0.06)_12px,rgba(255,255,255,0.06)_14px)]',
	},
	'banner-code': {
		label: 'Banner Terminal',
		className:
			'bg-linear-to-br from-sky-600/35 via-indigo-500/25 to-slate-800/25 dark:from-sky-500/25 dark:via-indigo-600/25 dark:to-slate-950/60',
		patternClass:
			'bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.22)_1px,transparent_0)] [background-size:16px_16px] dark:bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.1)_1px,transparent_0)]',
	},
	'banner-scholar': {
		label: 'Banner Cendekia',
		className:
			'bg-linear-to-br from-amber-500/35 via-orange-300/20 to-emerald-400/20 dark:from-amber-600/30 dark:via-orange-700/20 dark:to-emerald-800/25',
		patternClass:
			'bg-[linear-gradient(to_right,rgba(255,255,255,0.14)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.14)_1px,transparent_1px)] [background-size:20px_20px] dark:bg-[linear-gradient(to_right,rgba(255,255,255,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.06)_1px,transparent_1px)]',
	},
} as const;

/**
 * Resolves banner background classes and optional inline style for a user profile banner.
 * Falls back to a gradient derived from the user's profile color when no banner decoration is equipped.
 * @param slug Equipped banner decoration slug.
 * @param profileColor User's hex profile color fallback.
 */
export function getBannerStyle(
	slug: string | null | undefined,
	profileColor?: string | null,
) {
	if (slug && slug in BANNER_STYLES) {
		const preset = BANNER_STYLES[slug as keyof typeof BANNER_STYLES];
		return {
			label: preset.label,
			className: preset.className,
			patternClass: preset.patternClass,
			inlineStyle: undefined as string | undefined,
		};
	}

	if (profileColor && /^#[0-9a-fA-F]{6}$/.test(profileColor)) {
		return {
			label: 'Warna Profil',
			className: '',
			patternClass:
				'bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.22),transparent_60%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.12),transparent_60%)]',
			inlineStyle: `background: linear-gradient(135deg, ${profileColor}cc 0%, ${profileColor}55 58%, transparent 100%);`,
		};
	}

	return {
		...DEFAULT_BANNER_STYLE,
		inlineStyle: undefined as string | undefined,
	};
}

// -- Titles --------------------------
export const TITLE_STYLES = {
	'title-unstoppable': {
		label: 'Unstoppable',
		className:
			'border-orange-400/50 bg-orange-500/12 text-orange-700 dark:border-orange-400/40 dark:bg-orange-500/15 dark:text-orange-300',
	},
	'title-perfect-day': {
		label: 'Perfeksionis',
		className:
			'border-amber-400/50 bg-amber-500/12 text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-300',
	},
	'title-collector': {
		label: 'Pemburu Misi',
		className:
			'border-sky-400/50 bg-sky-500/12 text-sky-700 dark:border-sky-400/40 dark:bg-sky-500/15 dark:text-sky-300',
	},
	'title-morning-guard': {
		label: 'Penjaga Pagi',
		className:
			'border-emerald-400/50 bg-emerald-500/12 text-emerald-700 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-300',
	},
	'title-comeback-kid': {
		label: 'Comeback Kid',
		className:
			'border-cyan-400/50 bg-cyan-500/12 text-cyan-700 dark:border-cyan-400/40 dark:bg-cyan-500/15 dark:text-cyan-300',
	},
	'title-habit-marathon': {
		label: 'Maraton Kebiasaan',
		className:
			'border-indigo-400/50 bg-indigo-500/12 text-indigo-700 dark:border-indigo-400/40 dark:bg-indigo-500/15 dark:text-indigo-300',
	},
	'title-devout': {
		label: 'Ahli Ibadah',
		className:
			'border-teal-400/50 bg-teal-500/12 text-teal-700 dark:border-teal-400/40 dark:bg-teal-500/15 dark:text-teal-300',
	},
	'title-extra-mile': {
		label: 'Extra Mile',
		className:
			'border-amber-400/50 bg-amber-500/12 text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-300',
	},
	'title-athlete': {
		label: 'Atlet RPL',
		className:
			'border-rose-400/50 bg-rose-500/12 text-rose-700 dark:border-rose-400/40 dark:bg-rose-500/15 dark:text-rose-300',
	},
	'title-bookworm': {
		label: 'Kutu Buku',
		className:
			'border-blue-400/50 bg-blue-500/12 text-blue-700 dark:border-blue-400/40 dark:bg-blue-500/15 dark:text-blue-300',
	},
	'title-task-conqueror': {
		label: 'Penakluk Tugas',
		className:
			'border-violet-400/50 bg-violet-500/12 text-violet-700 dark:border-violet-400/40 dark:bg-violet-500/15 dark:text-violet-300',
	},
	'title-proactive': {
		label: 'Proaktif',
		className:
			'border-pink-400/50 bg-pink-500/12 text-pink-700 dark:border-pink-400/40 dark:bg-pink-500/15 dark:text-pink-300',
	},
	'title-treasury-champion': {
		label: 'Warga Taat Kas',
		className:
			'border-yellow-400/50 bg-yellow-500/12 text-yellow-800 dark:border-yellow-400/40 dark:bg-yellow-500/15 dark:text-yellow-300',
	},
	'title-identity': {
		label: 'Punya Identitas',
		className:
			'border-slate-400/50 bg-slate-500/12 text-slate-700 dark:border-slate-400/40 dark:bg-slate-500/15 dark:text-slate-300',
	},
} as const;

/**
 * Returns display label and badge classes for a title decoration slug.
 * @param slug Decoration slug to resolve.
 */
export function getTitleStyle(slug: string | null | undefined) {
	if (!slug) return null;
	const preset = TITLE_STYLES[slug as keyof typeof TITLE_STYLES];
	if (preset) return preset;
	return {
		label: formatDecorationLabel(slug),
		className: 'border-border bg-muted text-foreground',
	};
}

// -- Colors --------------------------
export const COLOR_STYLES = {
	'color-emerald': {
		label: 'Aksen Zamrud',
		hex: '#10b981',
		swatchClass: 'bg-emerald-500',
		textClass: 'text-emerald-700 dark:text-emerald-300',
	},
	'color-amber': {
		label: 'Aksen Kuning Tua',
		hex: '#f59e0b',
		swatchClass: 'bg-amber-500',
		textClass: 'text-amber-700 dark:text-amber-300',
	},
	'color-rose': {
		label: 'Aksen Mawar',
		hex: '#f43f5e',
		swatchClass: 'bg-rose-500',
		textClass: 'text-rose-700 dark:text-rose-300',
	},
	'color-gold': {
		label: 'Aksen Emas',
		hex: '#eab308',
		swatchClass: 'bg-yellow-500',
		textClass: 'text-yellow-700 dark:text-yellow-300',
	},
} as const;

/**
 * Returns swatch metadata for a color decoration slug.
 * @param slug Decoration slug to resolve.
 */
export function getColorStyle(slug: string | null | undefined) {
	if (!slug) return null;
	return COLOR_STYLES[slug as keyof typeof COLOR_STYLES] ?? null;
}

// -- Achievements --------------------
export const ACHIEVEMENT_TIER_STYLES = {
	bronze: {
		label: 'Perunggu',
		badgeClass:
			'border-orange-700/30 bg-orange-700/10 text-orange-800 dark:border-orange-400/30 dark:bg-orange-500/15 dark:text-orange-300',
		iconClass: 'text-orange-700 dark:text-orange-300',
		ringClass: 'border-orange-700/40 dark:border-orange-400/40',
		surfaceClass: 'bg-orange-700/8 dark:bg-orange-500/10',
	},
	silver: {
		label: 'Perak',
		badgeClass:
			'border-slate-400/50 bg-slate-200/60 text-slate-700 dark:border-slate-400/35 dark:bg-slate-400/15 dark:text-slate-200',
		iconClass: 'text-slate-600 dark:text-slate-200',
		ringClass: 'border-slate-400/60 dark:border-slate-300/40',
		surfaceClass: 'bg-slate-200/50 dark:bg-slate-400/10',
	},
	gold: {
		label: 'Emas',
		badgeClass:
			'border-amber-500/45 bg-amber-400/18 text-amber-800 dark:border-amber-400/40 dark:bg-amber-400/15 dark:text-amber-300',
		iconClass: 'text-amber-600 dark:text-amber-300',
		ringClass: 'border-amber-500/55 dark:border-amber-400/50',
		surfaceClass: 'bg-amber-400/12 dark:bg-amber-400/10',
	},
} as const satisfies Record<
	AchievementTier,
	{
		label: string;
		badgeClass: string;
		iconClass: string;
		ringClass: string;
		surfaceClass: string;
	}
>;

export const ACHIEVEMENT_FAMILY_ICONS = {
	'penjaga-pagi': IconSunrise,
	unstoppable: IconFlame,
	'comeback-kid': IconClock,
	'maraton-kebiasaan': IconRepeat,
	'hari-sempurna': IconStar,
	'ahli-ibadah': IconMoon,
	'extra-mile': IconSun,
	'atlet-rpl': IconRun,
	'kutu-buku': IconCode,
	'penakluk-tugas': IconChecklist,
	proaktif: IconTarget,
	'warga-taat-kas': IconCoin,
	'pemburu-misi': IconTrophy,
	'rasa-punya-identitas': IconUser,
} as const;

/**
 * Returns the visual styling classes for an achievement tier.
 * @param tier Achievement tier value.
 */
export function getAchievementTierStyle(tier: string | null | undefined) {
	if (!tier) return DEFAULT_TIER_STYLE;
	const normalized = tier.toLowerCase();
	if (normalized in ACHIEVEMENT_TIER_STYLES) {
		return ACHIEVEMENT_TIER_STYLES[normalized as AchievementTier];
	}
	return DEFAULT_TIER_STYLE;
}

/**
 * Returns the Tabler icon component corresponding to an achievement family.
 * @param family Achievement family slug.
 */
export function getAchievementIcon(family: string | null | undefined) {
	if (!family) return IconAward;
	return (
		ACHIEVEMENT_FAMILY_ICONS[family as keyof typeof ACHIEVEMENT_FAMILY_ICONS] ??
		IconAward
	);
}

// -- Helpers -------------------------
/**
 * Extracts the equipped decoration slug of the given type from a user profile.
 * @param profile User profile containing equippedDecorations.
 * @param type Decoration category to look up.
 */
export function getEquippedSlug(
	profile: Pick<UserProfile, 'equippedDecorations'> | null | undefined,
	type: DecorationType,
) {
	if (!profile?.equippedDecorations?.length) return null;
	return (
		profile.equippedDecorations.find((item) => item.decorationType === type)
			?.decorationSlug ?? null
	);
}

/**
 * Converts a raw decoration slug into a readable title-case label.
 * @param slug Decoration slug string.
 */
export function formatDecorationLabel(slug: string) {
	const frame = getFrameStyle(slug);
	if (frame) return frame.label;
	const title = TITLE_STYLES[slug as keyof typeof TITLE_STYLES];
	if (title) return title.label;
	const banner = BANNER_STYLES[slug as keyof typeof BANNER_STYLES];
	if (banner) return banner.label;
	const color = getColorStyle(slug);
	if (color) return color.label;

	return slug
		.split(/[-_]+/)
		.filter(Boolean)
		.map((word) => word.charAt(0).toUpperCase() + word.slice(1))
		.join(' ');
}
