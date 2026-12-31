import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { SQL } from 'bun';
import { JOURNAL_CORE_WORSHIP, JOURNAL_PERFORMED_POINTS } from '#lib/constants';
import {
	computeStreakUpdate,
	evaluateCheckin,
	resolveCheckinWindow,
} from '#lib/utils/checkins';
import { applyEventMultiplier } from '#lib/utils/gamification';
import {
	computeJournalXp,
	scoreExercise,
	scoreStudy,
} from '#lib/utils/journals';
import { getWibMinutes } from '#lib/utils/time';

const OLD_DB_URL =
	readArg('old-url') ??
	process.env.OLD_DATABASE_URL ??
	'postgres://xirpl:bismillahrpl@localhost:3612/postgres';
const NEW_DB_URL =
	readArg('new-url') ??
	process.env.NEW_DATABASE_URL ??
	process.env.DATABASE_URL;
const DRY_RUN = process.argv.includes('--dry-run');
const MANIFEST_PATH = readArg('manifest');

const EMAIL_ALIASES: Record<string, string> = {
	'setiyantoku@gmail.com': 'setiyanto@smkn1kandeman.sch.id',
};

const NOVEMBER_2026_START = '2026-11-01';
const NOVEMBER_2026_END = '2026-11-30';
const NOVEMBER_2026_MULTIPLIER = 1.5;

const DEPT_PATTERN =
	'(?:RPL|PPLG|TEI|TE|TKR|TITL|TSM|TBSM|TAV|TO|TP|TM|PG|TKL|XKL)';
const GRADE_CLASS_RE = new RegExp(
	`^(.*?)\\s*(?:[-–—]\\s*)?\\(?\\s*(X1|XII|XI|X)\\s*(${DEPT_PATTERN})\\s*(\\d+)?\\s*\\)?\\s*$`,
	'i',
);
const BARE_DEPT_RE = new RegExp(
	`^(.*?)\\s*(?:[-–—]\\s*)?\\(?\\s*(${DEPT_PATTERN})\\s*(\\d+)?\\s*\\)?\\s*$`,
	'i',
);
const OUTSIDE_SCHOOL_PAREN_RE = /^(.*?)\s*\(\s*luar\s+s[ek]?kolah?\s*\)?\s*$/i;
const OUTSIDE_SCHOOL_BARE_RE = /^(.*?)\s+luar\s+s[ek]?kolah?\s*$/i;
const SMK_PAREN_RE = /^(.*?)\s*\(\s*smk\s*\)\s*$/i;

function readArg(name: string) {
	const prefix = `--${name}=`;
	const hit = process.argv.find((arg) => arg.startsWith(prefix));
	return hit ? hit.slice(prefix.length) : undefined;
}

function getDateMultiplier(dateStr: string) {
	if (dateStr >= NOVEMBER_2026_START && dateStr <= NOVEMBER_2026_END) {
		return NOVEMBER_2026_MULTIPLIER;
	}
	return 1;
}

function isWeekendDate(dateStr: string) {
	const [year, month, day] = dateStr.split('-').map(Number);
	const utcDay = new Date(
		Date.UTC(year ?? 2026, (month ?? 1) - 1, day ?? 1),
	).getUTCDay();
	return utcDay === 0 || utcDay === 6;
}

function parseIntervalToMinutes(raw: unknown): number | null {
	if (raw === null || raw === undefined) {
		return null;
	}
	const str = String(raw).trim();
	if (!str) {
		return null;
	}

	const hmsMatch = str.match(/^(\d+):(\d{1,2}):(\d{1,2})/);
	if (hmsMatch) {
		const hours = Number(hmsMatch[1]);
		const mins = Number(hmsMatch[2]);
		const secs = Number(hmsMatch[3]);
		const total = hours * 60 + mins + (secs >= 30 ? 1 : 0);
		return total > 0 ? total : null;
	}

	return null;
}

function normalizeClassToken(
	gradeRaw: string | null,
	deptRaw: string,
	numRaw?: string,
) {
	const grade = gradeRaw
		? gradeRaw.toUpperCase() === 'X1'
			? 'XI'
			: gradeRaw.toUpperCase()
		: '';
	const dept = deptRaw.toUpperCase();
	const num = numRaw ? ` ${numRaw}` : '';
	return [grade, dept].filter(Boolean).join(' ') + num;
}

function prettifyBuyerName(raw: string) {
	const cleaned = raw
		.trim()
		.replace(/\s+/g, ' ')
		.replace(/[-–—,\s]+$/, '');
	const tokenMap: Record<string, string> = {
		mb: 'Mbak',
		mbk: 'Mbak',
		bu: 'Bu',
		pak: 'Pak',
		mas: 'Mas',
		mbak: 'Mbak',
		ibu: 'Ibu',
		ibuk: 'Ibu',
		om: 'Om',
		bulek: 'Bulek',
		ortu: 'Ortu',
		adek: 'Adek',
		e: 'e',
	};

	return cleaned
		.split(' ')
		.filter(Boolean)
		.map((word) => {
			const lower = word.toLowerCase();
			if (tokenMap[lower]) {
				return tokenMap[lower];
			}
			if (word === word.toUpperCase() && word.length <= 3) {
				return word;
			}
			return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
		})
		.join(' ');
}

function parseBazaarBuyer(raw: string): {
	buyerName: string;
	location: string | null;
} {
	const trimmed = raw.trim().replace(/\s+/g, ' ');

	const outsideParen = trimmed.match(OUTSIDE_SCHOOL_PAREN_RE);
	if (outsideParen) {
		return {
			buyerName: prettifyBuyerName(outsideParen[1] ?? trimmed),
			location: 'Luar Sekolah',
		};
	}

	const outsideBare = trimmed.match(OUTSIDE_SCHOOL_BARE_RE);
	if (outsideBare) {
		return {
			buyerName: prettifyBuyerName(outsideBare[1] ?? trimmed),
			location: 'Luar Sekolah',
		};
	}

	const smkParen = trimmed.match(SMK_PAREN_RE);
	if (smkParen) {
		return {
			buyerName: prettifyBuyerName(smkParen[1] ?? trimmed),
			location: 'SMK',
		};
	}

	const gradeClass = trimmed.match(GRADE_CLASS_RE);
	if (gradeClass && (gradeClass[1] ?? '').trim().length > 0) {
		return {
			buyerName: prettifyBuyerName(gradeClass[1] ?? trimmed),
			location: normalizeClassToken(
				gradeClass[2] ?? null,
				gradeClass[3] ?? '',
				gradeClass[4],
			),
		};
	}

	const bareDept = trimmed.match(BARE_DEPT_RE);
	if (bareDept && (bareDept[1] ?? '').trim().length > 0) {
		return {
			buyerName: prettifyBuyerName(bareDept[1] ?? trimmed),
			location: normalizeClassToken(null, bareDept[2] ?? '', bareDept[3]),
		};
	}

	return {
		buyerName: prettifyBuyerName(trimmed),
		location: null,
	};
}

function toDateOnly(value: unknown): string {
	if (value instanceof Date) {
		return value.toISOString().slice(0, 10);
	}
	return String(value).slice(0, 10);
}

function toTimestamp(value: unknown): Date {
	return value instanceof Date ? value : new Date(String(value));
}

function buildUuidV7(timestamp: Date, seed: string) {
	const ms = BigInt(Math.max(0, timestamp.getTime()));
	const digest = createHash('sha256').update(seed).digest();
	const bytes = Buffer.alloc(16);

	bytes[0] = Number((ms >> 40n) & 0xffn);
	bytes[1] = Number((ms >> 32n) & 0xffn);
	bytes[2] = Number((ms >> 24n) & 0xffn);
	bytes[3] = Number((ms >> 16n) & 0xffn);
	bytes[4] = Number((ms >> 8n) & 0xffn);
	bytes[5] = Number(ms & 0xffn);
	bytes[6] = 0x70 | ((digest[0] ?? 0) & 0x0f);
	bytes[7] = digest[1] ?? 0;
	bytes[8] = 0x80 | ((digest[2] ?? 0) & 0x3f);
	bytes[9] = digest[3] ?? 0;
	bytes[10] = digest[4] ?? 0;
	bytes[11] = digest[5] ?? 0;
	bytes[12] = digest[6] ?? 0;
	bytes[13] = digest[7] ?? 0;
	bytes[14] = digest[8] ?? 0;
	bytes[15] = digest[9] ?? 0;

	const hex = bytes.toString('hex');
	return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function formatProofKey(
	newUserId: string,
	oldFilename: string | null,
	createdAt: Date,
) {
	const cleaned = oldFilename?.trim();
	if (!cleaned) {
		return null;
	}
	const lastDot = cleaned.lastIndexOf('.');
	const ext = lastDot >= 0 ? cleaned.slice(lastDot + 1).toLowerCase() : 'jpg';
	return `journal_proof/${newUserId}/${buildUuidV7(createdAt, cleaned)}.${ext}`;
}

async function main() {
	if (!NEW_DB_URL) {
		throw new Error(
			'Missing target database URL. Set DATABASE_URL / NEW_DATABASE_URL or pass --new-url=...',
		);
	}

	const oldDb = new SQL(OLD_DB_URL);
	const newDb = new SQL(NEW_DB_URL);

	try {
		console.log(`Reading old DB (${DRY_RUN ? 'DRY RUN' : 'APPLY'})...`);

		const [oldUsers, newUsers, oldCheckins, oldJournals, oldBazaar] =
			await Promise.all([
				oldDb`SELECT id, email, username, rfid_uid FROM users`,
				newDb`SELECT id, email, username, role, rfid_uid, deleted_at FROM users`,
				oldDb`SELECT id, user_id, date, type, checked_in_at, created_at FROM checkins ORDER BY user_id, date`,
				oldDb`SELECT id, user_id, date, prayed_dhuha, prayed_tahajud, prayed_qabliyah_fajr, prayed_badiyah_isya, did_sport, sport_type, sport_duration, sport_proof_url, sport_skip_reason, did_study, study_about, study_media, study_start_proof_url, study_end_proof_url, study_skip_reason, created_at, updated_at FROM habit_journals ORDER BY user_id, date`,
				oldDb`SELECT id, customer_name, seller, food_quantity, drink_quantity, food_flavors, price, note, done, created_at, updated_at FROM bazzar_orders ORDER BY created_at`,
			]);

		const newByEmail = new Map<
			string,
			{ id: string; email: string; role: string; rfid_uid: string | null }
		>();
		for (const u of newUsers) {
			newByEmail.set(String(u.email).toLowerCase(), {
				id: String(u.id),
				email: String(u.email),
				role: String(u.role),
				rfid_uid: u.rfid_uid ? String(u.rfid_uid) : null,
			});
		}

		const userIdMap = new Map<string, string>();
		const rfidUpdates: Array<{
			userId: string;
			email: string;
			rfidUid: string;
		}> = [];
		for (const oldUser of oldUsers) {
			const oldEmail = String(oldUser.email).toLowerCase();
			const targetEmail = EMAIL_ALIASES[oldEmail] ?? oldEmail;
			const matched = newByEmail.get(targetEmail);
			if (!matched) {
				throw new Error(
					`Unmapped old user email: ${oldUser.email} (tried ${targetEmail})`,
				);
			}
			userIdMap.set(String(oldUser.id), matched.id);
			if (oldUser.rfid_uid && !matched.rfid_uid) {
				rfidUpdates.push({
					userId: matched.id,
					email: matched.email,
					rfidUid: String(oldUser.rfid_uid),
				});
			}
		}

		const adminUser =
			[...newByEmail.values()].find((u) => u.role === 'admin') ?? null;

		console.log(`Mapped ${userIdMap.size}/${oldUsers.length} users by email.`);
		if (rfidUpdates.length > 0) {
			console.log(
				`Will backfill ${rfidUpdates.length} missing rfid_uid:`,
				rfidUpdates.map((r) => r.email).join(', '),
			);
		}

		// Collect unique proof file mappings (old filename -> new object key)
		const fileManifest = new Map<string, string>();

		// Prepare checkins with recomputed points, XP, and streaks
		type CheckinInsert = {
			id: string;
			userId: string;
			date: string;
			mode: 'attendance' | 'early_wake';
			method: 'app';
			checkedInAt: Date;
			isLate: boolean;
			points: number;
			xpEarned: number;
			freezeUsed: boolean;
			createdAt: Date;
			multiplier: number;
		};

		const checkinByUserDate = new Map<string, CheckinInsert>();
		const checkinsByUser = new Map<string, typeof oldCheckins>();
		for (const row of oldCheckins) {
			const newUserId = userIdMap.get(String(row.user_id));
			if (!newUserId) continue;
			const list = checkinsByUser.get(newUserId) ?? [];
			list.push(row);
			checkinsByUser.set(newUserId, list);
		}

		const checkinInserts: CheckinInsert[] = [];
		const userStreakState = new Map<
			string,
			{
				streakCount: number;
				streakFreezes: number;
				streakUpdatedAt: Date | null;
			}
		>();
		const userStatsMap = new Map<
			string,
			{
				onTimeCheckins: number;
				freezeUsedCount: number;
				totalJournalPoints: number;
				perfectJournalDays: number;
				fullCoreWorshipDays: number;
				extraSunnahCount: number;
				verifiedWorkouts: number;
				totalStudyMinutes: number;
			}
		>();
		const userXpMap = new Map<string, number>();

		const getStats = (userId: string) => {
			let s = userStatsMap.get(userId);
			if (!s) {
				s = {
					onTimeCheckins: 0,
					freezeUsedCount: 0,
					totalJournalPoints: 0,
					perfectJournalDays: 0,
					fullCoreWorshipDays: 0,
					extraSunnahCount: 0,
					verifiedWorkouts: 0,
					totalStudyMinutes: 0,
				};
				userStatsMap.set(userId, s);
			}
			return s;
		};

		const addXp = (userId: string, amount: number) => {
			if (amount <= 0) return;
			userXpMap.set(userId, (userXpMap.get(userId) ?? 0) + amount);
		};

		for (const [userId, rows] of checkinsByUser) {
			rows.sort((a, b) => toDateOnly(a.date).localeCompare(toDateOnly(b.date)));

			let currentStreak = 0;
			let streakFreezes = 2;
			let streakUpdatedAt: Date | null = null;
			let lastCheckin: { date: string; isLate: boolean } | null = null;
			const stats = getStats(userId);

			for (const row of rows) {
				const dateStr = toDateOnly(row.date);
				const checkedInAt = toTimestamp(row.checked_in_at);
				const createdAt = toTimestamp(row.created_at);
				const mode: 'attendance' | 'early_wake' =
					String(row.type) === 'morning' ? 'early_wake' : 'attendance';
				const window = resolveCheckinWindow(
					mode === 'early_wake' || isWeekendDate(dateStr),
				);
				const wibMinutes = getWibMinutes(checkedInAt);
				const evalRes = evaluateCheckin(window, wibMinutes);
				const isLate = evalRes.open ? evalRes.isLate : false;
				const basePoints = evalRes.open ? evalRes.points : 0;
				const baseXp = evalRes.open ? evalRes.xpEarned : 0;
				const multiplier = getDateMultiplier(dateStr);
				const points = applyEventMultiplier(basePoints, multiplier);
				const xpEarned = applyEventMultiplier(baseXp, multiplier);

				const streakRes = computeStreakUpdate({
					today: dateStr,
					isLate,
					cutoffMinute: window.cutoffMinute,
					currentStreak,
					streakFreezes,
					streakUpdatedAt,
					lastCheckin,
				});

				currentStreak = streakRes.newStreak;
				streakFreezes = Math.max(0, streakFreezes - streakRes.freezesConsumed);
				streakUpdatedAt = checkedInAt;
				lastCheckin = { date: dateStr, isLate };

				if (!isLate) {
					stats.onTimeCheckins += 1;
				}
				if (streakRes.freezesConsumed > 0) {
					stats.freezeUsedCount += streakRes.freezesConsumed;
				}
				addXp(userId, xpEarned);

				const insertRow: CheckinInsert = {
					id: String(row.id),
					userId,
					date: dateStr,
					mode,
					method: 'app',
					checkedInAt,
					isLate,
					points,
					xpEarned,
					freezeUsed: streakRes.freezeUsed,
					createdAt,
					multiplier,
				};
				checkinInserts.push(insertRow);
				checkinByUserDate.set(`${userId}:${dateStr}`, insertRow);
			}

			userStreakState.set(userId, {
				streakCount: currentStreak,
				streakFreezes,
				streakUpdatedAt,
			});
		}

		// Prepare journals + worship + exercise + study entries
		const worshipDefs = [
			{ col: 'prayed_tahajud', meta: JOURNAL_CORE_WORSHIP[0] },
			{ col: 'prayed_dhuha', meta: JOURNAL_CORE_WORSHIP[1] },
			{ col: 'prayed_qabliyah_fajr', meta: JOURNAL_CORE_WORSHIP[2] },
			{ col: 'prayed_badiyah_isya', meta: JOURNAL_CORE_WORSHIP[3] },
		] as const;

		type JournalBundle = {
			id: string;
			userId: string;
			date: string;
			checkinId: string | null;
			checkinPoints: number;
			totalPoints: number;
			xpEarned: number;
			multiplier: string;
			createdAt: Date;
			updatedAt: Date;
			worship: Array<{
				name: string;
				isCore: boolean;
				completed: boolean;
				points: number;
			}>;
			exercise: {
				performed: boolean;
				skipReason: string | null;
				exerciseType: string | null;
				intensity: null;
				durationMinutes: number | null;
				proofUrl: string | null;
				points: number;
			} | null;
			study: {
				performed: boolean;
				skipReason: string | null;
				topic: string | null;
				media: string | null;
				durationMinutes: number | null;
				startProofUrl: string | null;
				finishProofUrl: string | null;
				points: number;
			} | null;
		};

		const journalBundles: JournalBundle[] = [];
		let novemberJournalCount = 0;

		for (const row of oldJournals) {
			const userId = userIdMap.get(String(row.user_id));
			if (!userId) continue;

			const dateStr = toDateOnly(row.date);
			const matchedCheckin =
				checkinByUserDate.get(`${userId}:${dateStr}`) ?? null;
			const stats = getStats(userId);

			const worshipRows: JournalBundle['worship'] = [];
			let worshipPoints = 0;
			let completedCoreCount = 0;
			for (const def of worshipDefs) {
				const rawVal = row[def.col];
				if (rawVal === null || rawVal === undefined) {
					continue;
				}
				const completed = Boolean(rawVal);
				const pts = completed ? def.meta.points : 0;
				if (completed) {
					completedCoreCount += 1;
				}
				worshipPoints += pts;
				worshipRows.push({
					name: def.meta.name,
					isCore: true,
					completed,
					points: pts,
				});
			}

			const journalCreatedAt = toTimestamp(row.created_at);
			let exerciseRow: JournalBundle['exercise'] = null;
			let exercisePoints = 0;
			if (row.did_sport !== null && row.did_sport !== undefined) {
				const performed = Boolean(row.did_sport);
				const skipReason = row.sport_skip_reason
					? String(row.sport_skip_reason).trim() || null
					: null;
				const exerciseType = row.sport_type
					? String(row.sport_type).trim() || null
					: null;
				const durationMinutes = parseIntervalToMinutes(row.sport_duration);
				const rawProof = row.sport_proof_url
					? String(row.sport_proof_url).trim() || null
					: null;
				const proofUrl = formatProofKey(userId, rawProof, journalCreatedAt);
				if (rawProof && proofUrl) {
					fileManifest.set(rawProof, proofUrl);
				}

				exercisePoints = scoreExercise({
					performed,
					skipReason,
					intensity: null,
					durationMinutes,
					proofUrl,
				});
				if (performed && proofUrl) {
					stats.verifiedWorkouts += 1;
				}

				exerciseRow = {
					performed,
					skipReason,
					exerciseType,
					intensity: null,
					durationMinutes,
					proofUrl,
					points: exercisePoints,
				};
			}

			let studyRow: JournalBundle['study'] = null;
			let studyPoints = 0;
			if (row.did_study !== null && row.did_study !== undefined) {
				const performed = Boolean(row.did_study);
				const skipReason = row.study_skip_reason
					? String(row.study_skip_reason).trim() || null
					: null;
				const topic = row.study_about
					? String(row.study_about).trim() || null
					: null;
				const media = row.study_media
					? String(row.study_media).trim() || null
					: null;
				const rawStartProof = row.study_start_proof_url
					? String(row.study_start_proof_url).trim() || null
					: null;
				const rawEndProof = row.study_end_proof_url
					? String(row.study_end_proof_url).trim() || null
					: null;
				const startProofUrl = formatProofKey(
					userId,
					rawStartProof,
					journalCreatedAt,
				);
				const finishProofUrl = formatProofKey(
					userId,
					rawEndProof,
					journalCreatedAt,
				);
				if (rawStartProof && startProofUrl) {
					fileManifest.set(rawStartProof, startProofUrl);
				}
				if (rawEndProof && finishProofUrl) {
					fileManifest.set(rawEndProof, finishProofUrl);
				}

				studyPoints = scoreStudy({
					performed,
					skipReason,
					topic,
					media,
					durationMinutes: null,
					startProofUrl,
					finishProofUrl,
				});
				// Old schema didn't store study duration, only performed/topic/media/proofs.
				if (!performed && !skipReason) {
					studyPoints = JOURNAL_PERFORMED_POINTS.no;
				}

				studyRow = {
					performed,
					skipReason,
					topic,
					media,
					durationMinutes: null,
					startProofUrl,
					finishProofUrl,
					points: studyPoints,
				};
			}

			const checkinPoints = matchedCheckin?.points ?? 0;
			const baseJournalPoints = worshipPoints + exercisePoints + studyPoints;
			const multiplier = getDateMultiplier(dateStr);
			if (multiplier > 1) {
				novemberJournalCount += 1;
			}
			const totalPoints =
				checkinPoints + applyEventMultiplier(baseJournalPoints, multiplier);
			const xpEarned = computeJournalXp(totalPoints);

			stats.totalJournalPoints += totalPoints;
			if (completedCoreCount === JOURNAL_CORE_WORSHIP.length) {
				stats.fullCoreWorshipDays += 1;
			}
			if (totalPoints >= 100) {
				stats.perfectJournalDays += 1;
			}
			addXp(userId, xpEarned);

			journalBundles.push({
				id: String(row.id),
				userId,
				date: dateStr,
				checkinId: matchedCheckin?.id ?? null,
				checkinPoints,
				totalPoints,
				xpEarned,
				multiplier: multiplier.toFixed(2),
				createdAt: toTimestamp(row.created_at),
				updatedAt: toTimestamp(row.updated_at ?? row.created_at),
				worship: worshipRows,
				exercise: exerciseRow,
				study: studyRow,
			});
		}

		// Prepare bazaar orders
		const bazaarInserts = oldBazaar.map((row) => {
			const parsed = parseBazaarBuyer(String(row.customer_name));
			const flavors = Array.isArray(row.food_flavors)
				? row.food_flavors.map((f) => String(f).trim()).filter(Boolean)
				: [];
			return {
				id: String(row.id),
				buyerName: parsed.buyerName,
				sellerName: prettifyBuyerName(String(row.seller)),
				foodQty: Number(row.food_quantity ?? 0),
				drinkQty: Number(row.drink_quantity ?? 0),
				foodFlavors: flavors,
				price: Number(row.price ?? 0),
				location: parsed.location,
				notes: row.note ? String(row.note).trim() || null : null,
				done: Boolean(row.done),
				createdAt: toTimestamp(row.created_at),
				updatedAt: toTimestamp(row.updated_at ?? row.created_at),
			};
		});

		console.log('Prepared counts:', {
			checkins: checkinInserts.length,
			journals: journalBundles.length,
			novemberJournals: novemberJournalCount,
			worshipEntries: journalBundles.reduce(
				(sum, j) => sum + j.worship.length,
				0,
			),
			exerciseEntries: journalBundles.filter((j) => j.exercise !== null).length,
			studyEntries: journalBundles.filter((j) => j.study !== null).length,
			bazaarOrders: bazaarInserts.length,
			proofFiles: fileManifest.size,
		});

		console.log('Sample parsed bazaar buyers:');
		for (const item of bazaarInserts.slice(0, 12)) {
			console.log(
				`  - ${item.buyerName}${item.location ? ` [${item.location}]` : ''} (seller: ${item.sellerName})`,
			);
		}

		if (MANIFEST_PATH) {
			const lines = [...fileManifest.entries()]
				.sort(([a], [b]) => a.localeCompare(b))
				.map(([oldName, newKey]) => `${oldName}\t${newKey}`);
			writeFileSync(MANIFEST_PATH, `${lines.join('\n')}\n`, 'utf8');
			console.log(`Wrote ${lines.length} file mappings to ${MANIFEST_PATH}`);
		}

		if (DRY_RUN) {
			console.log('Dry run complete. No database writes performed.');
			return;
		}

		await newDb.begin(async (tx) => {
			// 1. Backfill missing rfid_uid
			for (const u of rfidUpdates) {
				await tx`
					UPDATE users
					SET rfid_uid = ${u.rfidUid}, updated_at = NOW()
					WHERE id = ${u.userId} AND rfid_uid IS NULL
				`;
			}

			// 2. Ensure November 2026 1.5x event exists
			const existingEvent = await tx`
				SELECT id FROM events
				WHERE name = 'November Special 1.5x'
				LIMIT 1
			`;
			if (existingEvent.length === 0) {
				await tx`
					INSERT INTO events (name, description, multiplier, target_module, starts_at, ends_at, created_by)
					VALUES (
						'November Special 1.5x',
						'Special November event multiplying journal and check-in XP by 1.5x.',
						1.50,
						'all',
						'2026-11-01T00:00:00+07:00',
						'2026-11-30T23:59:59.999+07:00',
						${adminUser?.id ?? null}
					)
				`;
			}

			const BATCH_SIZE = 500;
			const inBatches = <T>(items: T[]) => {
				const out: T[][] = [];
				for (let i = 0; i < items.length; i += BATCH_SIZE) {
					out.push(items.slice(i, i + BATCH_SIZE));
				}
				return out;
			};

			// 3. Insert checkins in batches
			const checkinRows = checkinInserts.map((c) => ({
				id: c.id,
				user_id: c.userId,
				date: c.date,
				mode: c.mode,
				method: c.method,
				checked_in_at: c.checkedInAt,
				is_late: c.isLate,
				points: c.points,
				xp_earned: c.xpEarned,
				freeze_used: c.freezeUsed,
				created_at: c.createdAt,
			}));
			for (const batch of inBatches(checkinRows)) {
				await tx`
					INSERT INTO checkins ${tx(batch)}
					ON CONFLICT (user_id, date) DO NOTHING
				`;
			}
			console.log(`Inserted checkins (${checkinRows.length}).`);

			// 4. Insert journals + child entries in batches
			const journalRows = journalBundles.map((j) => ({
				id: j.id,
				user_id: j.userId,
				date: j.date,
				type: 'habit',
				checkin_id: j.checkinId,
				checkin_points: j.checkinPoints,
				total_points: j.totalPoints,
				xp_earned: j.xpEarned,
				multiplier: j.multiplier,
				created_at: j.createdAt,
				updated_at: j.updatedAt,
			}));
			const insertedJournalIds = new Set<string>();
			for (const batch of inBatches(journalRows)) {
				const inserted = await tx`
					INSERT INTO journals ${tx(batch)}
					ON CONFLICT (user_id, date, type) DO NOTHING
					RETURNING id
				`;
				for (const r of inserted) {
					insertedJournalIds.add(String(r.id));
				}
			}
			console.log(`Inserted journals (${insertedJournalIds.size}).`);

			const worshipRowsToInsert = journalBundles
				.filter((j) => insertedJournalIds.has(j.id))
				.flatMap((j) =>
					j.worship.map((w) => ({
						journal_id: j.id,
						name: w.name,
						is_core: w.isCore,
						completed: w.completed,
						points: w.points,
					})),
				);
			for (const batch of inBatches(worshipRowsToInsert)) {
				await tx`INSERT INTO journal_worship_entries ${tx(batch)}`;
			}
			console.log(`Inserted worship entries (${worshipRowsToInsert.length}).`);

			const exerciseRowsToInsert = journalBundles
				.filter((j) => insertedJournalIds.has(j.id) && j.exercise !== null)
				.map((j) => ({
					journal_id: j.id,
					performed: j.exercise?.performed,
					skip_reason: j.exercise?.skipReason,
					exercise_type: j.exercise?.exerciseType,
					intensity: j.exercise?.intensity,
					duration_minutes: j.exercise?.durationMinutes,
					proof_url: j.exercise?.proofUrl,
					points: j.exercise?.points,
				}));
			for (const batch of inBatches(exerciseRowsToInsert)) {
				await tx`
					INSERT INTO journal_exercise_entries ${tx(batch)}
					ON CONFLICT (journal_id) DO NOTHING
				`;
			}
			console.log(
				`Inserted exercise entries (${exerciseRowsToInsert.length}).`,
			);

			const studyRowsToInsert = journalBundles
				.filter((j) => insertedJournalIds.has(j.id) && j.study !== null)
				.map((j) => ({
					journal_id: j.id,
					performed: j.study?.performed,
					skip_reason: j.study?.skipReason,
					topic: j.study?.topic,
					media: j.study?.media,
					duration_minutes: j.study?.durationMinutes,
					start_proof_url: j.study?.startProofUrl,
					finish_proof_url: j.study?.finishProofUrl,
					points: j.study?.points,
				}));
			for (const batch of inBatches(studyRowsToInsert)) {
				await tx`
					INSERT INTO journal_study_entries ${tx(batch)}
					ON CONFLICT (journal_id) DO NOTHING
				`;
			}
			console.log(`Inserted study entries (${studyRowsToInsert.length}).`);

			// 5. Ensure bazaar activity exists & insert bazaar_orders in batches
			let [bazaarActivity] = await tx`
				SELECT id FROM activities WHERE slug = 'bazaar' LIMIT 1
			`;
			if (!bazaarActivity) {
				[bazaarActivity] = await tx`
					INSERT INTO activities (slug, name, status, created_by)
					VALUES ('bazaar', 'Bazar XI RPL', 'archived', ${adminUser?.id ?? null})
					RETURNING id
				`;
			}
			const bazaarActivityId = String(bazaarActivity.id);

			const bazaarRowsToInsert = bazaarInserts.map((b) => ({
				id: b.id,
				activity_id: bazaarActivityId,
				buyer_name: b.buyerName,
				seller_name: b.sellerName,
				food_qty: b.foodQty,
				drink_qty: b.drinkQty,
				food_flavors: b.foodFlavors,
				price: b.price,
				location: b.location,
				notes: b.notes,
				done: b.done,
				recorded_by: adminUser?.id ?? null,
				created_at: b.createdAt,
				updated_at: b.updatedAt,
			}));
			for (const batch of inBatches(bazaarRowsToInsert)) {
				await tx`
					INSERT INTO bazaar_orders ${tx(batch)}
					ON CONFLICT (id) DO NOTHING
				`;
			}
			console.log(`Inserted bazaar orders (${bazaarRowsToInsert.length}).`);

			// 6. Recompute users.xp, streakCount, streakFreezes, streakUpdatedAt from DB state
			const migratedUserIds = new Set<string>([
				...userXpMap.keys(),
				...userStreakState.keys(),
				...userStatsMap.keys(),
			]);

			const statsRowsToInsert = [];
			for (const userId of migratedUserIds) {
				const xp = userXpMap.get(userId) ?? 0;
				const streak = userStreakState.get(userId);
				const stats = getStats(userId);

				await tx`
					UPDATE users
					SET
						xp = ${xp},
						streak_count = ${streak?.streakCount ?? 0},
						streak_freezes = ${streak?.streakFreezes ?? 2},
						streak_updated_at = ${streak?.streakUpdatedAt ?? null},
						updated_at = NOW()
					WHERE id = ${userId}
				`;

				statsRowsToInsert.push({
					user_id: userId,
					on_time_checkins: stats.onTimeCheckins,
					freeze_used_count: stats.freezeUsedCount,
					total_journal_points: stats.totalJournalPoints,
					perfect_journal_days: stats.perfectJournalDays,
					full_core_worship_days: stats.fullCoreWorshipDays,
					verified_workouts: stats.verifiedWorkouts,
				});
			}
			if (statsRowsToInsert.length > 0) {
				await tx`
					INSERT INTO user_stats ${tx(statsRowsToInsert)}
					ON CONFLICT (user_id) DO UPDATE SET
						on_time_checkins = EXCLUDED.on_time_checkins,
						freeze_used_count = EXCLUDED.freeze_used_count,
						total_journal_points = EXCLUDED.total_journal_points,
						perfect_journal_days = EXCLUDED.perfect_journal_days,
						full_core_worship_days = EXCLUDED.full_core_worship_days,
						verified_workouts = EXCLUDED.verified_workouts,
						updated_at = NOW()
				`;
			}
			console.log(`Updated users & stats (${migratedUserIds.size}).`);

			// 7. Seed xp_logs for migrated checkins and journals in batches (idempotent check)
			const existingLogs = await tx`
				SELECT count(*)::int AS cnt FROM xp_logs
				WHERE source_type IN ('checkin', 'journal')
			`;
			if (Number(existingLogs[0]?.cnt ?? 0) === 0) {
				const xpLogRows = [
					...checkinInserts
						.filter((c) => c.xpEarned > 0)
						.map((c) => ({
							user_id: c.userId,
							source_type: 'checkin',
							source_id: c.id,
							amount: c.xpEarned,
							description:
								c.multiplier > 1
									? `Check-in ${c.date} (${c.multiplier}x November)`
									: `Check-in ${c.date}`,
							created_at: c.checkedInAt,
						})),
					...journalBundles
						.filter((j) => j.xpEarned > 0)
						.map((j) => ({
							user_id: j.userId,
							source_type: 'journal',
							source_id: j.id,
							amount: j.xpEarned,
							description:
								Number(j.multiplier) > 1
									? `Journal ${j.date} (${j.multiplier}x November)`
									: `Journal ${j.date}`,
							created_at: j.updatedAt,
						})),
				];
				for (const batch of inBatches(xpLogRows)) {
					await tx`INSERT INTO xp_logs ${tx(batch)}`;
				}
				console.log(`Inserted xp_logs (${xpLogRows.length}).`);
			}
		});

		console.log('Migration applied successfully!');
	} finally {
		await oldDb.close();
		await newDb.close();
	}
}

await main();
