import type {
	AchievementItem,
	AchievementTier,
	UnifiedRewardEvent,
	XpLogItem,
} from './types.js';

const DEFAULT_RECENT_LIMIT = 3;
const DEFAULT_FEATURED_LIMIT = 9;

const TIER_PRIORITY: Record<string, number> = {
	gold: 0,
	silver: 1,
	bronze: 2,
};

function parseTimestamp(value: Date | string | null | undefined) {
	if (value === null || value === undefined) return null;
	const date = value instanceof Date ? value : new Date(value);
	const ms = date.getTime();
	if (!Number.isFinite(ms)) return null;
	return { ms, iso: date.toISOString() };
}

function normalizeTier(tier: string): AchievementTier | undefined {
	const normalized = tier.toLowerCase();
	if (
		normalized === 'gold' ||
		normalized === 'silver' ||
		normalized === 'bronze'
	) {
		return normalized;
	}
	return undefined;
}

/**
 * Combines XP log entries and unlocked achievements into a single newest-first timeline.
 * Skips items with missing or invalid timestamps and deduplicates by `${type}:${id}`.
 * @param xpLogs XP log items returned by the API (or null/undefined when unavailable).
 * @param achievements Achievement items returned by the API.
 * @param limit Maximum number of events to return.
 */
export function buildRecentlyEarned(
	xpLogs: readonly XpLogItem[] | null | undefined,
	achievements: readonly AchievementItem[] | null | undefined,
	limit = DEFAULT_RECENT_LIMIT,
): UnifiedRewardEvent[] {
	if (limit <= 0) return [];

	const seen = new Set<string>();
	const entries: TimestampedRewardEvent[] = [];

	if (xpLogs) {
		for (const log of xpLogs) {
			const parsed = parseTimestamp(log.createdAt);
			if (!parsed) continue;
			const key = `xp:${log.id}`;
			if (seen.has(key)) continue;
			seen.add(key);

			const sign = log.amount >= 0 ? '+' : '';
			entries.push({
				sortMs: parsed.ms,
				event: {
					key,
					id: log.id,
					type: 'xp',
					title: `${sign}${log.amount} XP`,
					subtitle: log.description?.trim() || log.sourceType || 'Aktivitas',
					timestamp: parsed.iso,
					amount: log.amount,
				},
			});
		}
	}

	if (achievements) {
		for (const achievement of achievements) {
			if (!achievement.unlocked) continue;
			const parsed = parseTimestamp(achievement.unlockedAt);
			if (!parsed) continue;
			const key = `medal:${achievement.slug}`;
			if (seen.has(key)) continue;
			seen.add(key);

			entries.push({
				sortMs: parsed.ms,
				event: {
					key,
					id: achievement.slug,
					type: 'medal',
					title: achievement.name,
					subtitle: achievement.description,
					timestamp: parsed.iso,
					amount: achievement.xpReward,
					tier: normalizeTier(achievement.tier),
					family: achievement.family,
				},
			});
		}
	}

	return entries
		.sort((a, b) => {
			if (b.sortMs !== a.sortMs) return b.sortMs - a.sortMs;
			return a.event.key.localeCompare(b.event.key);
		})
		.slice(0, limit)
		.map((entry) => entry.event);
}

function sortUnlockedMedals(achievements: readonly AchievementItem[]) {
	return achievements
		.filter((item) => item.unlocked === true)
		.sort((a, b) => {
			const tierA = TIER_PRIORITY[a.tier.toLowerCase()] ?? 3;
			const tierB = TIER_PRIORITY[b.tier.toLowerCase()] ?? 3;
			if (tierA !== tierB) return tierA - tierB;

			const timeA =
				parseTimestamp(a.unlockedAt)?.ms ?? Number.NEGATIVE_INFINITY;
			const timeB =
				parseTimestamp(b.unlockedAt)?.ms ?? Number.NEGATIVE_INFINITY;
			if (timeB !== timeA) return timeB - timeA;

			return a.name.localeCompare(b.name);
		});
}

/**
 * Mengembalikan tepat `slotCount` slot medali unggulan untuk grid etalase (misalnya 3×3).
 * Jika `featuredSlugs` adalah array (termasuk slot kosong `null`), setiap indeks `0..slotCount-1`
 * dipetakan tepat pada posisinya tanpa menggeser slot lain; duplikat/terkunci/tidak dikenal menjadi `null`.
 * Jika `featuredSlugs` bernilai `null`/`undefined`, diisi otomatis dengan medali terbuka teratas lalu dilengkapi `null`.
 * @param achievements Daftar pencapaian dari API.
 * @param featuredSlugs Urutan slug kustom (boleh mengandung `null`) atau `null`/`undefined` untuk bawaan.
 * @param slotCount Jumlah slot tetap yang dikembalikan.
 */
export function selectFeaturedMedalSlots(
	achievements: readonly AchievementItem[] | null | undefined,
	featuredSlugs?: readonly (string | null)[] | null,
	slotCount = DEFAULT_FEATURED_LIMIT,
): (AchievementItem | null)[] {
	if (slotCount <= 0) return [];
	if (!achievements?.length) {
		return Array.from({ length: slotCount }, () => null);
	}

	if (Array.isArray(featuredSlugs)) {
		const unlockedBySlug = new Map<string, AchievementItem>();
		for (const item of achievements) {
			if (item.unlocked === true) {
				unlockedBySlug.set(item.slug, item);
			}
		}

		const seen = new Set<string>();
		return Array.from({ length: slotCount }, (_, index) => {
			const slug = featuredSlugs[index];
			if (!slug || seen.has(slug)) return null;
			const match = unlockedBySlug.get(slug);
			if (!match) return null;
			seen.add(slug);
			return match;
		});
	}

	const sorted = sortUnlockedMedals(achievements);
	return Array.from({ length: slotCount }, (_, index) => sorted[index] ?? null);
}

/**
 * Memilih maksimal `limit` medali terbuka untuk etalase profil (tanpa slot kosong).
 * Jika `featuredSlugs` adalah array (termasuk `[]` atau sparse `(string | null)[]`),
 * hanya mengembalikan medali terbuka yang cocok sesuai urutannya (tanpa duplikat).
 * Jika `featuredSlugs` bernilai `null`/`undefined`, menggunakan urutan otomatis:
 * tingkat (gold, silver, bronze), waktu terbuka terbaru, lalu nama menaik.
 * @param achievements Daftar pencapaian dari API.
 * @param featuredSlugs Urutan slug kustom pilihan pengguna atau null/undefined untuk bawaan.
 * @param limit Jumlah maksimum medali yang dikembalikan.
 */
export function selectFeaturedMedals(
	achievements: readonly AchievementItem[] | null | undefined,
	featuredSlugs?: readonly (string | null)[] | null,
	limit = DEFAULT_FEATURED_LIMIT,
): AchievementItem[] {
	if (!achievements?.length || limit <= 0) return [];

	if (Array.isArray(featuredSlugs)) {
		const unlockedBySlug = new Map<string, AchievementItem>();
		for (const item of achievements) {
			if (item.unlocked === true) {
				unlockedBySlug.set(item.slug, item);
			}
		}

		const seen = new Set<string>();
		const ordered: AchievementItem[] = [];
		for (const slug of featuredSlugs) {
			if (!slug || seen.has(slug)) continue;
			const match = unlockedBySlug.get(slug);
			if (!match) continue;
			seen.add(slug);
			ordered.push(match);
			if (ordered.length >= limit) break;
		}
		return ordered;
	}

	return sortUnlockedMedals(achievements).slice(0, limit);
}

interface TimestampedRewardEvent {
	sortMs: number;
	event: UnifiedRewardEvent;
}
