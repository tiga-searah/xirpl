export interface SubjectColorStyle {
	cellBg: string;
	border: string;
	text: string;
	mutedText: string;
}

const SUBJECT_PALETTE = [
	{
		cellBg: 'bg-[#ffd8bf] dark:bg-[#7c2d12]/45',
		border: 'border-orange-400 dark:border-orange-500',
		text: 'text-slate-950 dark:text-orange-50',
		mutedText: 'text-slate-800 dark:text-orange-100/80',
	},
	{
		cellBg: 'bg-[#f8c8f2] dark:bg-[#701a75]/45',
		border: 'border-pink-400 dark:border-pink-500',
		text: 'text-slate-950 dark:text-pink-50',
		mutedText: 'text-slate-800 dark:text-pink-100/80',
	},
	{
		cellBg: 'bg-[#fbe0c4] dark:bg-[#78350f]/45',
		border: 'border-amber-400 dark:border-amber-500',
		text: 'text-slate-950 dark:text-amber-50',
		mutedText: 'text-slate-800 dark:text-amber-100/80',
	},
	{
		cellBg: 'bg-[#c4f7a8] dark:bg-[#14532d]/45',
		border: 'border-green-500 dark:border-green-400',
		text: 'text-slate-950 dark:text-green-50',
		mutedText: 'text-slate-800 dark:text-green-100/80',
	},
	{
		cellBg: 'bg-[#c9e3f0] dark:bg-[#0c4a6e]/45',
		border: 'border-sky-400 dark:border-sky-500',
		text: 'text-slate-950 dark:text-sky-50',
		mutedText: 'text-slate-800 dark:text-sky-100/80',
	},
	{
		cellBg: 'bg-[#d8c4fa] dark:bg-[#4c1d95]/45',
		border: 'border-violet-400 dark:border-violet-500',
		text: 'text-slate-950 dark:text-violet-50',
		mutedText: 'text-slate-800 dark:text-violet-100/80',
	},
	{
		cellBg: 'bg-[#fff3b0] dark:bg-[#713f12]/45',
		border: 'border-yellow-400 dark:border-yellow-500',
		text: 'text-slate-950 dark:text-yellow-50',
		mutedText: 'text-slate-800 dark:text-yellow-100/80',
	},
	{
		cellBg: 'bg-[#b3e5fc] dark:bg-[#075985]/45',
		border: 'border-blue-500 dark:border-blue-400',
		text: 'text-slate-950 dark:text-blue-50',
		mutedText: 'text-slate-800 dark:text-blue-100/80',
	},
	{
		cellBg: 'bg-[#baf7c5] dark:bg-[#065f46]/45',
		border: 'border-emerald-400 dark:border-emerald-500',
		text: 'text-slate-950 dark:text-emerald-50',
		mutedText: 'text-slate-800 dark:text-emerald-100/80',
	},
	{
		cellBg: 'bg-[#fecdd3] dark:bg-[#881337]/45',
		border: 'border-rose-400 dark:border-rose-500',
		text: 'text-slate-950 dark:text-rose-50',
		mutedText: 'text-slate-800 dark:text-rose-100/80',
	},
] as const satisfies readonly SubjectColorStyle[];

/**
 * Returns a deterministic pastel color token for a subject name so the
 * timetable matrix and mobile cards stay color-coded without API changes.
 */
export function getSubjectColor(subject: string): SubjectColorStyle {
	const normalized = subject.trim().toLowerCase();
	if (!normalized) return SUBJECT_PALETTE[0];

	let hash = 0;
	for (let i = 0; i < normalized.length; i += 1) {
		hash = (hash * 31 + normalized.charCodeAt(i)) >>> 0;
	}
	return SUBJECT_PALETTE[hash % SUBJECT_PALETTE.length];
}
