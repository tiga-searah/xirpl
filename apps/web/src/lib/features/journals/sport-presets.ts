export type ExerciseIntensity = 'light' | 'medium' | 'heavy';

export interface SportPreset {
	name: string;
	allowed: readonly ExerciseIntensity[];
}

export const INTENSITY_ORDER: readonly ExerciseIntensity[] = [
	'light',
	'medium',
	'heavy',
];

export const INTENSITY_LABELS: Record<ExerciseIntensity, string> = {
	light: 'Ringan',
	medium: 'Sedang',
	heavy: 'Berat',
};

/**
 * Strava-like sport catalog adapted from `master`, with realistic intensity limits.
 * Custom sport names outside this list allow all three intensities freely.
 */
export const SPORT_PRESETS: readonly SportPreset[] = [
	{ name: 'Lari', allowed: ['light', 'medium', 'heavy'] },
	{ name: 'Jogging', allowed: ['light', 'medium'] },
	{ name: 'Jalan Kaki', allowed: ['light', 'medium'] },
	{ name: 'Naik Gunung', allowed: ['medium', 'heavy'] },
	{ name: 'Treadmill', allowed: ['light', 'medium', 'heavy'] },
	{ name: 'Bersepeda', allowed: ['light', 'medium', 'heavy'] },
	{ name: 'Sepeda Gunung', allowed: ['medium', 'heavy'] },
	{ name: 'Sepeda Statis', allowed: ['light', 'medium', 'heavy'] },
	{ name: 'Renang', allowed: ['medium', 'heavy'] },
	{ name: 'Angkat Beban', allowed: ['medium', 'heavy'] },
	{ name: 'Workout di Rumah', allowed: ['light', 'medium', 'heavy'] },
	{ name: 'Senam', allowed: ['light', 'medium', 'heavy'] },
	{ name: 'Yoga', allowed: ['light', 'medium'] },
	{ name: 'Pilates', allowed: ['light', 'medium'] },
	{ name: 'Sepak Bola', allowed: ['medium', 'heavy'] },
	{ name: 'Futsal', allowed: ['medium', 'heavy'] },
	{ name: 'Basket', allowed: ['medium', 'heavy'] },
	{ name: 'Bulu Tangkis', allowed: ['light', 'medium', 'heavy'] },
	{ name: 'Tenis', allowed: ['light', 'medium', 'heavy'] },
	{ name: 'Tenis Meja', allowed: ['light', 'medium'] },
	{ name: 'Voli', allowed: ['light', 'medium', 'heavy'] },
	{ name: 'Panjat Dinding', allowed: ['medium', 'heavy'] },
	{ name: 'Skateboard', allowed: ['light', 'medium'] },
	{ name: 'Bela Diri', allowed: ['medium', 'heavy'] },
	{ name: 'Lompat Tali', allowed: ['medium', 'heavy'] },
	{ name: 'Dayung', allowed: ['medium', 'heavy'] },
	{ name: 'Naik Turun Tangga', allowed: ['medium', 'heavy'] },
	{ name: 'Peregangan', allowed: ['light'] },
];

const PRESET_BY_KEY = new Map<string, SportPreset>(
	SPORT_PRESETS.map((preset) => [preset.name.toLowerCase(), preset]),
);

/**
 * Returns the allowed intensities for a given sport name.
 * Custom sports not found in `SPORT_PRESETS` allow all three intensities.
 */
export function getAllowedIntensities(
	sportName: string,
): readonly ExerciseIntensity[] {
	const key = sportName.trim().toLowerCase();
	return PRESET_BY_KEY.get(key)?.allowed ?? INTENSITY_ORDER;
}

/**
 * Returns `current` if allowed for `sportName`, otherwise snaps to the nearest allowed level.
 */
export function clampIntensityForSport(
	sportName: string,
	current: ExerciseIntensity,
): ExerciseIntensity {
	const allowed = getAllowedIntensities(sportName);
	if (allowed.includes(current)) return current;
	const currentIdx = INTENSITY_ORDER.indexOf(current);
	let best = allowed[0];
	let bestDist = Number.POSITIVE_INFINITY;
	for (const candidate of allowed) {
		const dist = Math.abs(INTENSITY_ORDER.indexOf(candidate) - currentIdx);
		if (dist < bestDist) {
			best = candidate;
			bestDist = dist;
		}
	}
	return best;
}
