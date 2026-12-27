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
	const sampleStudents = students.slice(0, 10);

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
			startDate: isoDateDaysAgo(28),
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
		const dueRows: Array<typeof treasuryDues.$inferInsert> = [];
		for (const [idx, student] of sampleStudents.entries()) {
			for (const week of [1, 2, 3]) {
				const paid = week <= 2 || idx < 5;
				dueRows.push({
					userId: student.id,
					periodYear: year,
					periodWeek: week,
					amountDue: 5_000,
					amountPaid: paid ? 5_000 : 0,
					status: paid ? 'paid' : 'unpaid',
					paidAt: paid ? new Date(now.getTime() - week * 86_400_000 * 3) : null,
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
		for (const due of paidDues.slice(0, 12)) {
			const [tx] = await db
				.insert(treasuryTransactions)
				.values({
					type: 'income',
					incomeSource: 'dues',
					amount: due.amountPaid,
					title: `Kas Mingguan oleh ${studentNameById.get(due.userId) ?? 'Siswa'}`,
					description: null,
					userId: due.userId,
					transactionDate: isoDateDaysAgo(2),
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
			{
				type: 'expense',
				incomeSource: null,
				amount: 25_000,
				title: 'Beli sapu dan pel baru kelas',
				description: 'Nota #INV-2026-014 — toko kebersihan dekat sekolah.',
				userId: null,
				transactionDate: isoDateDaysAgo(5),
				recordedBy: admin.id,
			},
			{
				type: 'income',
				incomeSource: 'external',
				amount: 50_000,
				title: 'Keuntungan penjualan bazar sesi 1',
				description: 'Laba bersih jualan es teh dan snack hari pertama.',
				userId: null,
				transactionDate: isoDateDaysAgo(1),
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

	for (const [idx, student] of sampleStudents.entries()) {
		const xpValue = 420 - idx * 30;
		const streakValue = Math.max(0, 12 - idx);

		await db
			.update(users)
			.set({
				xp: xpValue,
				streakCount: streakValue,
				streakUpdatedAt: now,
			})
			.where(eq(users.id, student.id));

		await db
			.insert(userStats)
			.values({
				userId: student.id,
				onTimeCheckins: 10 - (idx % 4),
				freezeUsedCount: idx % 2,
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
