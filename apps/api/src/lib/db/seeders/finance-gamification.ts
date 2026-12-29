import { eq } from 'drizzle-orm';
import { db } from '#lib/db/index';
import { users } from '#lib/db/schema/auth';
import {
	events,
	leaderboardSnapshots,
	userAchievements,
	userBadges,
	userDecorations,
	userQuests,
	userStats,
	xpLogs,
} from '#lib/db/schema/gamification';
import {
	treasuryDueAllocations,
	treasuryDues,
	treasurySettings,
	treasuryTransactions,
	treasuryWeekOverrides,
} from '#lib/db/schema/treasury';
import type { User } from '#lib/db/types';

function currentMonthKey(): string {
	return new Date().toISOString().slice(0, 7);
}

function isoDateDaysAgo(daysAgo: number): string {
	const d = new Date();
	d.setUTCDate(d.getUTCDate() - daysAgo);
	return d.toISOString().slice(0, 10);
}

/**
 * Seeds treasury settings/dues/transactions and gamification state (events, badges, achievements, quests, stats, xp logs, snapshots).
 */
export async function seedFinanceAndGamification(allUsers: User[]) {
	const students = allUsers.filter((u) => u.role === 'student');
	const admin = allUsers.find((u) => u.role === 'admin') ?? allUsers[0];
	const scenarioUsernames = new Set([
		'akmal',
		'dwiputra',
		'agustina',
		'bambang',
	]);
	const sampleStudents = [
		...students.filter((u) => scenarioUsernames.has(u.username)),
		...students.filter((u) => !scenarioUsernames.has(u.username)),
	].slice(0, 10);

	if (!admin || sampleStudents.length === 0) {
		console.log('Skipped finance/gamification seeder (not enough users).');
		return;
	}

	const now = new Date();
	const year = now.getUTCFullYear();
	const monthKey = currentMonthKey();

	// Treasury settings singleton
	await db
		.insert(treasurySettings)
		.values({
			id: 1,
			weeklyFee: 5_000,
			startDate: '2026-12-01',
			kasDay: 'friday',
			updatedBy: admin.id,
		})
		.onConflictDoNothing();

	await db
		.insert(treasuryWeekOverrides)
		.values({
			periodYear: year,
			periodWeek: 4,
			kasDate: isoDateDaysAgo(0),
			reason: 'Jadwal ulang karena pekan ujian',
			updatedBy: admin.id,
		})
		.onConflictDoNothing();

	const existingTxs = await db.query.treasuryTransactions.findMany({
		columns: { id: true },
	});
	if (existingTxs.length === 0) {
		const noDuesUsernames = new Set(['akmal', 'dwiputra']);
		const dueRows: Array<typeof treasuryDues.$inferInsert> = [];
		for (const [idx, student] of sampleStudents.entries()) {
			if (noDuesUsernames.has(student.username)) continue;
			for (const week of [1, 2, 3, 4]) {
				const paid = week <= 2 || idx < 6;
				dueRows.push({
					userId: student.id,
					periodYear: year,
					periodWeek: week,
					amountDue: 5_000,
					amountPaid: paid ? 5_000 : 0,
					status: paid ? 'paid' : 'unpaid',
					paidAt: paid ? new Date(now.getTime() - week * 86_400_000 * 7) : null,
					xpEarned: paid ? 15 : 0,
				});
			}
		}

		const insertedDues = await db
			.insert(treasuryDues)
			.values(dueRows)
			.onConflictDoNothing()
			.returning({
				id: treasuryDues.id,
				userId: treasuryDues.userId,
				amountPaid: treasuryDues.amountPaid,
			});

		const paidDues = insertedDues.filter((d) => d.amountPaid > 0);
		const studentNameById = new Map(
			sampleStudents.map((s) => [s.id, s.displayName]),
		);
		const duesDayOffsets = [
			106, 99, 92, 85, 78, 72, 65, 58, 52, 46, 40, 35, 29, 25, 21, 18, 15, 12,
			10, 8, 6, 5, 3, 2, 1, 0,
		];
		for (const [idx, due] of paidDues.slice(0, 26).entries()) {
			const daysAgo = duesDayOffsets[idx] ?? idx;
			const [tx] = await db
				.insert(treasuryTransactions)
				.values({
					type: 'income',
					incomeSource: 'dues',
					amount: due.amountPaid,
					title: `Kas Mingguan oleh ${studentNameById.get(due.userId) ?? 'Siswa'}`,
					description: null,
					userId: due.userId,
					transactionDate: isoDateDaysAgo(daysAgo),
					recordedBy: admin.id,
				})
				.returning({ id: treasuryTransactions.id });

			if (tx) {
				await db
					.insert(treasuryDueAllocations)
					.values({
						transactionId: tx.id,
						dueId: due.id,
						amount: due.amountPaid,
					})
					.onConflictDoNothing();
			}
		}

		await db.insert(treasuryTransactions).values([
			// > 90 days ago
			{
				type: 'income',
				incomeSource: 'external',
				amount: 150_000,
				title: 'Saldo awal kas semester ganjil',
				description: 'Sisa kas kepengurusan sebelumnya.',
				userId: null,
				transactionDate: isoDateDaysAgo(108),
				recordedBy: admin.id,
			},
			{
				type: 'expense',
				incomeSource: null,
				amount: 35_000,
				title: 'Beli spidol whiteboard & penghapus',
				description: 'Nota #INV-2026-001 — toko alat tulis seberang sekolah.',
				userId: null,
				transactionDate: isoDateDaysAgo(102),
				recordedBy: admin.id,
			},
			{
				type: 'income',
				incomeSource: 'external',
				amount: 75_000,
				title: 'Donasi wali kelas untuk inventaris',
				description: 'Titipan untuk perlengkapan kebersihan dan P3K.',
				userId: null,
				transactionDate: isoDateDaysAgo(95),
				recordedBy: admin.id,
			},
			{
				type: 'expense',
				incomeSource: null,
				amount: 60_000,
				title: 'Cetak jadwal & struktur organisasi',
				description: 'Print A3 laminasi di fotokopi simpang.',
				userId: null,
				transactionDate: isoDateDaysAgo(91),
				recordedBy: admin.id,
			},
			// 31 - 90 days ago
			{
				type: 'income',
				incomeSource: 'external',
				amount: 120_000,
				title: 'Keuntungan jualan danus minggu 1',
				description: 'Penjualan risol mayo & es cokelat di jam istirahat.',
				userId: null,
				transactionDate: isoDateDaysAgo(82),
				recordedBy: admin.id,
			},
			{
				type: 'expense',
				incomeSource: null,
				amount: 85_000,
				title: 'Dekorasi kelas lomba kebersihan',
				description: 'Karton, lem tembak, pita, dan stiker dinding.',
				userId: null,
				transactionDate: isoDateDaysAgo(75),
				recordedBy: admin.id,
			},
			{
				type: 'expense',
				incomeSource: null,
				amount: 25_000,
				title: 'Isi ulang galon air kelas',
				description: 'Depot air minum langganan.',
				userId: null,
				transactionDate: isoDateDaysAgo(68),
				recordedBy: admin.id,
			},
			{
				type: 'income',
				incomeSource: 'external',
				amount: 200_000,
				title: 'Hadiah juara 2 lomba kebersihan',
				description: 'Uang pembinaan dari OSIS.',
				userId: null,
				transactionDate: isoDateDaysAgo(61),
				recordedBy: admin.id,
			},
			{
				type: 'expense',
				incomeSource: null,
				amount: 95_000,
				title: 'Konsumsi kerja bakti kelas',
				description: 'Roti dan minuman untuk 19 orang piket.',
				userId: null,
				transactionDate: isoDateDaysAgo(55),
				recordedBy: admin.id,
			},
			{
				type: 'expense',
				incomeSource: null,
				amount: 42_000,
				title: 'Beli kotak P3K & obat dasar',
				description: 'Plester, betadine, minyak kayu putih.',
				userId: null,
				transactionDate: isoDateDaysAgo(48),
				recordedBy: admin.id,
			},
			{
				type: 'income',
				incomeSource: 'external',
				amount: 90_000,
				title: 'Sisa patungan buku modul RPL',
				description: 'Pengembalian kelebihan cetak modul.',
				userId: null,
				transactionDate: isoDateDaysAgo(42),
				recordedBy: admin.id,
			},
			{
				type: 'expense',
				incomeSource: null,
				amount: 65_000,
				title: 'Kabel rol & stop kontak lab',
				description: 'Nota toko listrik — 5 meter 4 lubang.',
				userId: null,
				transactionDate: isoDateDaysAgo(36),
				recordedBy: admin.id,
			},
			// 8 - 30 days ago
			{
				type: 'income',
				incomeSource: 'external',
				amount: 140_000,
				title: 'Keuntungan bazar kelas sesi 1',
				description: 'Laba bersih jualan es teh dan snack hari pertama.',
				userId: null,
				transactionDate: isoDateDaysAgo(28),
				recordedBy: admin.id,
			},
			{
				type: 'expense',
				incomeSource: null,
				amount: 55_000,
				title: 'Beli taplak meja & tempat tisu',
				description: 'Ganti perlengkapan meja guru.',
				userId: null,
				transactionDate: isoDateDaysAgo(24),
				recordedBy: admin.id,
			},
			{
				type: 'expense',
				incomeSource: null,
				amount: 30_000,
				title: 'Fotokopi lembar latihan UTS',
				description: 'Paket soal basis data & PBO.',
				userId: null,
				transactionDate: isoDateDaysAgo(20),
				recordedBy: admin.id,
			},
			{
				type: 'income',
				incomeSource: 'external',
				amount: 110_000,
				title: 'Keuntungan bazar kelas sesi 2',
				description: 'Rekap hasil jualan hari kedua.',
				userId: null,
				transactionDate: isoDateDaysAgo(16),
				recordedBy: admin.id,
			},
			{
				type: 'expense',
				incomeSource: null,
				amount: 78_000,
				title: 'Beli sapu, pel, dan kemoceng',
				description: 'Nota #INV-2026-014 — toko kebersihan dekat sekolah.',
				userId: null,
				transactionDate: isoDateDaysAgo(13),
				recordedBy: admin.id,
			},
			{
				type: 'expense',
				incomeSource: null,
				amount: 40_000,
				title: 'Beli baterai jam dinding & remot AC',
				description: 'Baterai AA dan AAA alkaline.',
				userId: null,
				transactionDate: isoDateDaysAgo(9),
				recordedBy: admin.id,
			},
			// Last 7 days
			{
				type: 'income',
				incomeSource: 'external',
				amount: 85_000,
				title: 'Keuntungan pre-order stiker XI RPL',
				description: 'Batch pertama 25 lembar stiker vinyl.',
				userId: null,
				transactionDate: isoDateDaysAgo(6),
				recordedBy: admin.id,
			},
			{
				type: 'expense',
				incomeSource: null,
				amount: 32_000,
				title: 'Isi ulang tinta spidol & tisu',
				description: 'Tinta hitam 1 botol dan tisu wajah 2 pack.',
				userId: null,
				transactionDate: isoDateDaysAgo(4),
				recordedBy: admin.id,
			},
			{
				type: 'expense',
				incomeSource: null,
				amount: 20_000,
				title: 'Isi ulang galon air kelas',
				description: 'Depot air minum langganan.',
				userId: null,
				transactionDate: isoDateDaysAgo(2),
				recordedBy: admin.id,
			},
			{
				type: 'income',
				incomeSource: 'external',
				amount: 50_000,
				title: 'Sponsor acara kumpul akhir semester',
				description: 'Tambahan dana konsumsi kelas.',
				userId: null,
				transactionDate: isoDateDaysAgo(1),
				recordedBy: admin.id,
			},
			{
				type: 'expense',
				incomeSource: null,
				amount: 15_000,
				title: 'Beli amplop & lakban arsip',
				description: 'Keperluan berkas laporan wali kelas.',
				userId: null,
				transactionDate: isoDateDaysAgo(0),
				recordedBy: admin.id,
			},
		]);
		console.log(
			'Seeded treasury settings, dues, transactions, and allocations.',
		);
	} else {
		console.log('Skipped treasury transactions (already seeded).');
	}

	// Events
	const existingEvents = await db.query.events.findMany({
		columns: { id: true },
	});
	if (existingEvents.length === 0) {
		await db.insert(events).values([
			{
				name: 'Pekan Semangat RPL',
				description: 'Bonus XP 1.5x untuk semua jurnal harian minggu ini!',
				multiplier: '1.50',
				targetModule: 'journal',
				startsAt: new Date(now.getTime() - 2 * 86_400_000),
				endsAt: new Date(now.getTime() + 5 * 86_400_000),
				createdBy: admin.id,
			},
			{
				name: 'Sprint Tugas Akhir Bulan',
				description: 'Bonus XP 2.0x untuk pengumpulan tugas tepat waktu.',
				multiplier: '2.00',
				targetModule: 'assignment',
				startsAt: new Date(now.getTime() + 7 * 86_400_000),
				endsAt: new Date(now.getTime() + 14 * 86_400_000),
				createdBy: admin.id,
			},
		]);
		console.log('Seeded 2 events.');
	}

	// Gamification per-user state for sample students
	const today = isoDateDaysAgo(0);
	const tomorrow = new Date(now.getTime() + 86_400_000);

	const dayMs = 86_400_000;
	const streakScenarios: Record<
		string,
		{
			streakCount: number;
			streakFreezes: number;
			streakUpdatedAt: Date;
			freezeUsedCount: number;
		}
	> = {
		akmal: {
			streakCount: 2,
			streakFreezes: 2,
			streakUpdatedAt: new Date(now - 2 * dayMs),
			freezeUsedCount: 0,
		},
		dwiputra: {
			streakCount: 2,
			streakFreezes: 1,
			streakUpdatedAt: new Date(now - 2 * dayMs),
			freezeUsedCount: 0,
		},
		agustina: {
			streakCount: 0,
			streakFreezes: 1,
			streakUpdatedAt: new Date(now - 1 * dayMs),
			freezeUsedCount: 1,
		},
		bambang: {
			streakCount: 5,
			streakFreezes: 2,
			streakUpdatedAt: new Date(now - 1 * dayMs),
			freezeUsedCount: 0,
		},
	};

	for (const [idx, student] of sampleStudents.entries()) {
		const xpValue = 420 - idx * 30;
		const scenario = streakScenarios[student.username];
		const streakValue = scenario?.streakCount ?? Math.max(0, 12 - idx);
		const streakFreezes = scenario?.streakFreezes ?? 2;
		const streakUpdatedAt = scenario?.streakUpdatedAt ?? new Date(now);
		const freezeUsedCount = scenario?.freezeUsedCount ?? idx % 2;

		await db
			.update(users)
			.set({
				xp: xpValue,
				streakCount: streakValue,
				streakFreezes,
				streakUpdatedAt,
			})
			.where(eq(users.id, student.id));

		await db
			.insert(userStats)
			.values({
				userId: student.id,
				onTimeCheckins: 10 - (idx % 4),
				freezeUsedCount,
				totalJournalPoints: 520 - idx * 25,
				perfectJournalDays: Math.max(0, 5 - idx),
				fullCoreWorshipDays: 6 - (idx % 3),
				extraSunnahCount: 4 - (idx % 3),
				verifiedWorkouts: 5 - (idx % 4),
				totalStudyMinutes: 300 - idx * 20,
				completedAssignments: 4 - (idx % 3),
				earlyAssignments: 2 - (idx % 2),
				paidDuesCount: 3,
				onTimeDuesCount: 2,
				recordedTxCount: idx < 2 ? 6 : 0,
				completedChecklistsBeforeH0: 2,
				completedQuestsCount: 4 - (idx % 3),
			})
			.onConflictDoNothing();

		await db
			.insert(userDecorations)
			.values([
				{
					userId: student.id,
					decorationSlug: 'frame-dawn',
					decorationType: 'frame',
					isEquipped: idx < 3,
					seenAt: now,
				},
				{
					userId: student.id,
					decorationSlug: 'banner-code',
					decorationType: 'banner',
					isEquipped: idx % 2 === 0,
					seenAt: now,
				},
			])
			.onConflictDoNothing();

		await db
			.insert(userBadges)
			.values([
				{
					userId: student.id,
					badgeSlug: 'early-bird',
					seenAt: now,
				},
				...(idx < 4
					? [
							{
								userId: student.id,
								badgeSlug: 'no-skip-day',
								seenAt: now,
							},
						]
					: []),
				...(idx === 0
					? [
							{
								userId: student.id,
								badgeSlug: 'pelari-kalcer',
								seenAt: now,
							},
						]
					: []),
			])
			.onConflictDoNothing();

		await db
			.insert(userAchievements)
			.values([
				{
					userId: student.id,
					achievementSlug: 'penjaga-pagi-bronze',
					progress: 7,
					unlockedAt: now,
					seenAt: now,
				},
				{
					userId: student.id,
					achievementSlug: 'unstoppable-bronze',
					progress: Math.min(7, streakValue),
					unlockedAt: streakValue >= 7 ? now : null,
					seenAt: streakValue >= 7 ? now : null,
				},
				{
					userId: student.id,
					achievementSlug: 'penakluk-tugas-bronze',
					progress: 3,
					unlockedAt: idx < 5 ? now : null,
					seenAt: idx < 5 ? now : null,
				},
			])
			.onConflictDoNothing();

		await db
			.insert(userQuests)
			.values([
				{
					userId: student.id,
					questSlug: 'pemanasan-poin',
					assignedDate: today,
					expiresAt: tomorrow,
					progress: idx < 4 ? 1 : 0,
					status: idx < 4 ? 'completed' : 'active',
					completedAt: idx < 4 ? now : null,
				},
				{
					userId: student.id,
					questSlug: 'kejar-deadline',
					assignedDate: today,
					expiresAt: tomorrow,
					progress: 0,
					status: 'active',
					completedAt: null,
				},
			])
			.onConflictDoNothing();
	}

	// XP logs (only if empty)
	const existingXpLogs = await db.query.xpLogs.findMany({
		columns: { id: true },
	});
	if (existingXpLogs.length === 0) {
		await db.insert(xpLogs).values(
			sampleStudents.flatMap((s, idx) => [
				{
					userId: s.id,
					sourceType: 'checkin',
					amount: 20,
					description: 'Check-in tepat waktu',
					createdAt: new Date(now.getTime() - idx * 3_600_000),
				},
				{
					userId: s.id,
					sourceType: 'journal',
					amount: 45,
					description: 'Jurnal harian lengkap',
					createdAt: new Date(now.getTime() - (idx + 1) * 7_200_000),
				},
			]),
		);
		console.log('Seeded xp_logs.');
	}

	// Leaderboard snapshots
	const snapshotRows: Array<typeof leaderboardSnapshots.$inferInsert> =
		sampleStudents.map((s, idx) => ({
			periodMonth: monthKey,
			category: 'xp',
			userId: s.id,
			score: 420 - idx * 30,
			tieBreakerTs: now,
			rank: idx + 1,
		}));
	const insertedSnapshots = await db
		.insert(leaderboardSnapshots)
		.values(snapshotRows)
		.onConflictDoNothing()
		.returning({ id: leaderboardSnapshots.id });
	console.log(`Seeded ${insertedSnapshots.length} leaderboard_snapshots.`);
}
