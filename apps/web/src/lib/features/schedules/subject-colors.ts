export interface SubjectColorStyle {
	key: string;
	label: string;
	swatch: string;
	hex: string;
	cellBg: string;
	border: string;
	text: string;
	mutedText: string;
	customHex?: string;
}

const STORAGE_KEY = 'xirpl:schedule-subject-colors:v1';
const SHORT_HEX_RE = /^#?([0-9a-fA-F]{3})$/;
const FULL_HEX_RE = /^#?([0-9a-fA-F]{6})$/;

export const SUBJECT_COLOR_PRESETS = [
	{
		key: 'orange',
		label: 'Oranye',
		swatch: 'bg-orange-400 dark:bg-orange-500',
		hex: '#fb923c',
		cellBg: 'bg-[#ffd8bf] dark:bg-[#7c2d12]/45',
		border: 'border-orange-400 dark:border-orange-500',
		text: 'text-slate-950 dark:text-orange-50',
		mutedText: 'text-slate-800 dark:text-orange-100/80',
	},
	{
		key: 'amber',
		label: 'Amber',
		swatch: 'bg-amber-400 dark:bg-amber-500',
		hex: '#fbbf24',
		cellBg: 'bg-[#fbe0c4] dark:bg-[#78350f]/45',
		border: 'border-amber-400 dark:border-amber-500',
		text: 'text-slate-950 dark:text-amber-50',
		mutedText: 'text-slate-800 dark:text-amber-100/80',
	},
	{
		key: 'yellow',
		label: 'Kuning',
		swatch: 'bg-yellow-400 dark:bg-yellow-500',
		hex: '#facc15',
		cellBg: 'bg-[#fff3b0] dark:bg-[#713f12]/45',
		border: 'border-yellow-400 dark:border-yellow-500',
		text: 'text-slate-950 dark:text-yellow-50',
		mutedText: 'text-slate-800 dark:text-yellow-100/80',
	},
	{
		key: 'green',
		label: 'Hijau',
		swatch: 'bg-green-500 dark:bg-green-400',
		hex: '#22c55e',
		cellBg: 'bg-[#c4f7a8] dark:bg-[#14532d]/45',
		border: 'border-green-500 dark:border-green-400',
		text: 'text-slate-950 dark:text-green-50',
		mutedText: 'text-slate-800 dark:text-green-100/80',
	},
	{
		key: 'emerald',
		label: 'Emerald',
		swatch: 'bg-emerald-400 dark:bg-emerald-500',
		hex: '#34d399',
		cellBg: 'bg-[#baf7c5] dark:bg-[#065f46]/45',
		border: 'border-emerald-400 dark:border-emerald-500',
		text: 'text-slate-950 dark:text-emerald-50',
		mutedText: 'text-slate-800 dark:text-emerald-100/80',
	},
	{
		key: 'sky',
		label: 'Biru muda',
		swatch: 'bg-sky-400 dark:bg-sky-500',
		hex: '#38bdf8',
		cellBg: 'bg-[#c9e3f0] dark:bg-[#0c4a6e]/45',
		border: 'border-sky-400 dark:border-sky-500',
		text: 'text-slate-950 dark:text-sky-50',
		mutedText: 'text-slate-800 dark:text-sky-100/80',
	},
	{
		key: 'blue',
		label: 'Biru',
		swatch: 'bg-blue-500 dark:bg-blue-400',
		hex: '#3b82f6',
		cellBg: 'bg-[#b3e5fc] dark:bg-[#075985]/45',
		border: 'border-blue-500 dark:border-blue-400',
		text: 'text-slate-950 dark:text-blue-50',
		mutedText: 'text-slate-800 dark:text-blue-100/80',
	},
	{
		key: 'violet',
		label: 'Ungu',
		swatch: 'bg-violet-400 dark:bg-violet-500',
		hex: '#a78bfa',
		cellBg: 'bg-[#d8c4fa] dark:bg-[#4c1d95]/45',
		border: 'border-violet-400 dark:border-violet-500',
		text: 'text-slate-950 dark:text-violet-50',
		mutedText: 'text-slate-800 dark:text-violet-100/80',
	},
	{
		key: 'pink',
		label: 'Merah muda',
		swatch: 'bg-pink-400 dark:bg-pink-500',
		hex: '#f472b6',
		cellBg: 'bg-[#f8c8f2] dark:bg-[#701a75]/45',
		border: 'border-pink-400 dark:border-pink-500',
		text: 'text-slate-950 dark:text-pink-50',
		mutedText: 'text-slate-800 dark:text-pink-100/80',
	},
	{
		key: 'rose',
		label: 'Rose',
		swatch: 'bg-rose-400 dark:bg-rose-500',
		hex: '#fb7185',
		cellBg: 'bg-[#fecdd3] dark:bg-[#881337]/45',
		border: 'border-rose-400 dark:border-rose-500',
		text: 'text-slate-950 dark:text-rose-50',
		mutedText: 'text-slate-800 dark:text-rose-100/80',
	},
] as const satisfies readonly SubjectColorStyle[];

export type SubjectColorKey = (typeof SUBJECT_COLOR_PRESETS)[number]['key'];

const PRESET_BY_KEY = new Map<string, SubjectColorStyle>(
	SUBJECT_COLOR_PRESETS.map((preset) => [preset.key, preset]),
);

/**
 * Default subject colors matching the official SMKN 1 Kandeman XI RPL timetable.
 */
const DEFAULT_SUBJECT_COLORS: Record<string, string> = {
	'bahasa inggris': '#ff9966',
	pabp: '#f58bea',
	kik: '#f8bb99',
	'rpl-ptgm': '#91ff60',
	'mapel pilihan desain grafis': '#c9e3f0',
	'desain grafis': '#c9e3f0',
	'rpl-pweb': '#ad8bea',
	'mapel pilihan bahasa jepang': '#ffffbf',
	'bahasa jepang': '#ffffbf',
	'bhs indonesia': '#0bb7e8',
	'bahasa indonesia': '#0bb7e8',
	sejarah: '#743700',
	'pendidikan pancasila': '#58b2df',
	'bahasa jawa': '#98ef8d',
	'pend. jasmani olahraga kesehatan': '#c89bea',
	pjok: '#c89bea',
	matematika: '#a83539',
	'bimbingan konseling': '#ffff00',
};

function normalizeSubjectKey(subject: string): string {
	return subject.trim().toLowerCase();
}

export function normalizeHexColor(raw: string): string | null {
	const trimmed = raw.trim();
	const fullMatch = FULL_HEX_RE.exec(trimmed);
	if (fullMatch) return `#${fullMatch[1].toLowerCase()}`;
	const shortMatch = SHORT_HEX_RE.exec(trimmed);
	if (shortMatch) {
		const [r, g, b] = shortMatch[1].toLowerCase();
		return `#${r}${r}${g}${g}${b}${b}`;
	}
	return null;
}

function isValidOverrideValue(value: string): boolean {
	return PRESET_BY_KEY.has(value) || normalizeHexColor(value) !== null;
}

function getAutoPreset(subject: string): SubjectColorStyle {
	const normalized = normalizeSubjectKey(subject);
	if (!normalized) return SUBJECT_COLOR_PRESETS[0];

	let hash = 0;
	for (let i = 0; i < normalized.length; i += 1) {
		hash = (hash * 31 + normalized.charCodeAt(i)) >>> 0;
	}
	return SUBJECT_COLOR_PRESETS[hash % SUBJECT_COLOR_PRESETS.length];
}

function buildCustomColorStyle(hex: string): SubjectColorStyle {
	return {
		key: hex,
		label: hex.toUpperCase(),
		swatch: '',
		hex,
		cellBg: '',
		border: '',
		text: 'text-black',
		mutedText: 'text-black',
		customHex: hex,
	};
}

export function loadSubjectColorOverrides(): Record<string, string> {
	if (typeof window === 'undefined') return {};
	try {
		const raw = window.localStorage.getItem(STORAGE_KEY);
		if (!raw) return {};
		const parsed: unknown = JSON.parse(raw);
		if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
			return {};
		}
		const clean: Record<string, string> = {};
		for (const [key, value] of Object.entries(parsed)) {
			if (typeof value === 'string' && isValidOverrideValue(value)) {
				clean[key] = PRESET_BY_KEY.has(value)
					? value
					: (normalizeHexColor(value) ?? value);
			}
		}
		return clean;
	} catch {
		return {};
	}
}

export function saveSubjectColorOverride(
	subject: string,
	value: string | null,
	current: Record<string, string>,
): Record<string, string> {
	const normalized = normalizeSubjectKey(subject);
	if (!normalized) return current;

	const next = { ...current };
	if (value && PRESET_BY_KEY.has(value)) {
		next[normalized] = value;
	} else if (value) {
		const hex = normalizeHexColor(value);
		if (hex) {
			next[normalized] = hex;
		} else {
			return current;
		}
	} else {
		delete next[normalized];
	}

	if (typeof window !== 'undefined') {
		try {
			window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
		} catch {
			// Ignore storage quota or private-mode errors
		}
	}
	return next;
}

export function getSubjectColor(
	subject: string,
	overrides?: Record<string, string>,
	dbColor?: string | null,
): SubjectColorStyle {
	const normalized = normalizeSubjectKey(subject);
	const raw =
		(normalized ? overrides?.[normalized] : undefined) ??
		dbColor?.trim() ??
		(normalized ? DEFAULT_SUBJECT_COLORS[normalized] : undefined);
	if (raw) {
		const found = PRESET_BY_KEY.get(raw);
		if (found) return found;
		const hex = normalizeHexColor(raw);
		if (hex) return buildCustomColorStyle(hex);
	}
	return getAutoPreset(subject);
}

export function getSubjectRawOverride(
	subject: string,
	overrides?: Record<string, string>,
): string | null {
	const normalized = normalizeSubjectKey(subject);
	const overrideValue = normalized ? overrides?.[normalized] : undefined;
	if (!overrideValue) return null;
	if (PRESET_BY_KEY.has(overrideValue)) return overrideValue;
	return normalizeHexColor(overrideValue);
}

export function hasCustomSubjectColor(
	subject: string,
	overrides?: Record<string, string>,
): boolean {
	return getSubjectRawOverride(subject, overrides) !== null;
}

/**
 * Returns inline style for desktop timetable cells when a custom hex override
 * is active, or undefined for preset/auto colors so HEAD classes stay intact.
 */
export function getSubjectCellStyle(
	color: SubjectColorStyle,
): string | undefined {
	if (!color.customHex) return undefined;
	return `background-color: ${color.customHex};`;
}

/**
 * Returns inline border-left color for mobile schedule cards when a custom hex
 * override is active, or undefined for preset/auto colors.
 */
export function getSubjectBorderStyle(
	color: SubjectColorStyle,
): string | undefined {
	if (!color.customHex) return undefined;
	return `border-left-color: ${color.customHex};`;
}

/**
 * Returns inline background color for swatch/accent bars when a custom hex
 * override is active, or undefined for preset/auto colors.
 */
export function getSubjectSwatchStyle(
	color: SubjectColorStyle,
): string | undefined {
	if (!color.customHex) return undefined;
	return `background-color: ${color.customHex};`;
}

/**
 * Returns a high-contrast check icon color for a given #rrggbb hex swatch.
 */
export function isLightHexColor(hex: string): boolean {
	const normalized = normalizeHexColor(hex);
	if (!normalized) return true;
	const r = Number.parseInt(normalized.slice(1, 3), 16);
	const g = Number.parseInt(normalized.slice(3, 5), 16);
	const b = Number.parseInt(normalized.slice(5, 7), 16);
	const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
	return luminance > 0.58;
}
