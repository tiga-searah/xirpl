import { db } from '#lib/db/index';
import { activities, bazaarOrders } from '#lib/db/schema/activities';
import { albums } from '#lib/db/schema/albums';
import {
	announcementRsvps,
	announcements,
	announcementTodoChecks,
	announcementTodos,
} from '#lib/db/schema/announcements';
import { checkins } from '#lib/db/schema/checkins';
import {
	journalExerciseEntries,
	journalStudyEntries,
	journals,
	journalWorshipEntries,
} from '#lib/db/schema/journals';
import { notifications } from '#lib/db/schema/notifications';
import type { User } from '#lib/db/types';

function isoDateDaysAgo(daysAgo: number): string {
	const d = new Date();
	d.setUTCDate(d.getUTCDate() - daysAgo);
	return d.toISOString().slice(0, 10);
}

/**
 * Seeds check-ins, daily journals, announcements, activities/bazaar orders, albums, and notifications.
 */
export async function seedActivity(allUsers: User[]) {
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
		console.log('Skipped activity seeder (not enough users).');
		return;
	}

	const now = Date.now();
	const dayMs = 86_400_000;

	// Check-ins for the last 7 days
	// Dedicated dev test scenarios (matched by username so order never matters):
	// - akmal:    Example 1 (missed yesterday + unchecked today, streak 2, 2 freezes -> uses 2, stays 2, warns habis)
	// - dwiputra: Example 2A (missed yesterday + unchecked today, streak 2, 1 freeze -> LOST today, late check-in -> 1)
	// - agustina: Already lost yesterday (streak 0, updated yesterday -> late check-in stays 0, no +1)
	// - bambang:  Checked in yesterday, unchecked today (streak 5, 2 freezes -> uses 1 for today late, 1 left)
	const skipDaysByUsername = new Map<string, Set<number>>([
		['akmal', new Set([0, 1])],
		['dwiputra', new Set([0, 1])],
		['agustina', new Set([0, 1, 2])],
		['bambang', new Set([0])],
	]);
	const checkinRows: Array<typeof checkins.$inferInsert> = [];
	for (let d = 6; d >= 0; d -= 1) {
		const date = isoDateDaysAgo(d);
		for (const [idx, student] of sampleStudents.entries()) {
			const skipped = skipDaysByUsername.get(student.username);
			if (skipped?.has(d)) continue;
			const isLate = !skipped && d % 3 === 0 && idx % 4 === 0;
			const checkedInAt = new Date(now - d * dayMs);
			checkedInAt.setUTCHours(isLate ? 0 : 23, isLate ? 15 : 40, 0, 0);
			checkinRows.push({
				userId: student.id,
				date,
				mode: 'attendance',
				method: idx % 2 === 0 ? 'rfid' : 'app',
				checkedInAt,
				isLate,
				points: isLate ? 15 : 30,
				xpEarned: isLate ? 10 : 20,
				freezeUsed: false,
			});
		}
	}

	const insertedCheckins = await db
		.insert(checkins)
		.values(checkinRows)
		.onConflictDoNothing()
		.returning({
			id: checkins.id,
			userId: checkins.userId,
			date: checkins.date,
			points: checkins.points,
		});
	console.log(`Seeded ${insertedCheckins.length} checkins.`);

	// Daily journals + child entries (only if empty)
	const existingJournals = await db.query.journals.findMany({
		columns: { id: true },
	});
	if (existingJournals.length === 0) {
		const checkinByKey = new Map(
			insertedCheckins.map((c) => [`${c.userId}:${c.date}`, c]),
		);

		let journalCount = 0;
		for (let d = 5; d >= 0; d -= 1) {
			const date = isoDateDaysAgo(d);
			for (const [idx, student] of sampleStudents.slice(0, 6).entries()) {
				const matchedCheckin = checkinByKey.get(`${student.id}:${date}`);
				const checkinPoints = matchedCheckin?.points ?? 20;
				const didExercise = (d + idx) % 2 === 0;
				const didStudy = (d + idx) % 3 !== 0;
				const worshipPoints = 20;
				const exercisePoints = didExercise ? 25 : 0;
				const studyPoints = didStudy ? 25 : 0;
				const totalPoints =
					checkinPoints + worshipPoints + exercisePoints + studyPoints;

				const [journal] = await db
					.insert(journals)
					.values({
						userId: student.id,
						date,
						type: 'habit',
						checkinId: matchedCheckin?.id ?? null,
						checkinPoints,
						totalPoints,
						xpEarned: Math.round(totalPoints * 0.5),
						multiplier: '1.00',
					})
					.onConflictDoNothing()
					.returning({ id: journals.id });

				if (!journal) continue;
				journalCount += 1;

				await db.insert(journalWorshipEntries).values([
					{
						journalId: journal.id,
						name: 'Sholat Subuh',
						isCore: true,
						completed: true,
						points: 4,
					},
					{
						journalId: journal.id,
						name: 'Sholat Dzuhur',
						isCore: true,
						completed: true,
						points: 4,
					},
					{
						journalId: journal.id,
						name: 'Sholat Ashar',
						isCore: true,
						completed: true,
						points: 4,
					},
					{
						journalId: journal.id,
						name: 'Sholat Maghrib',
						isCore: true,
						completed: true,
						points: 4,
					},
					{
						journalId: journal.id,
						name: 'Sholat Isya',
						isCore: true,
						completed: true,
						points: 4,
					},
				]);

				await db.insert(journalExerciseEntries).values({
					journalId: journal.id,
					performed: didExercise,
					skipReason: didExercise ? null : 'Istirahat',
					exerciseType: didExercise ? 'Jogging' : null,
					intensity: didExercise ? 'medium' : null,
					durationMinutes: didExercise ? 30 + (idx % 3) * 15 : null,
					points: exercisePoints,
				});

				await db.insert(journalStudyEntries).values({
					journalId: journal.id,
					performed: didStudy,
					skipReason: didStudy ? null : 'Banyak kegiatan',
					topic: didStudy ? 'Latihan TypeScript & Drizzle ORM' : null,
					media: didStudy ? 'Laptop' : null,
					durationMinutes: didStudy ? 45 + (idx % 2) * 30 : null,
					points: studyPoints,
				});
			}
		}
		console.log(`Seeded ${journalCount} journals with entries.`);
	} else {
		console.log('Skipped journals (already seeded).');
	}

	// Announcements + todos + RSVPs
	const existingAnnouncements = await db.query.announcements.findMany({
		columns: { id: true },
	});
	if (existingAnnouncements.length === 0) {
		const [ann1, ann2] = await db
			.insert(announcements)
			.values([
				{
					title: 'Kerja Bakti Ruang Kelas XI RPL',
					content:
						'Hari Jumat setelah istirahat kedua kita adakan bersih-bersih lab dan ruang kelas. Harap membawa lap dan perlengkapan secukupnya.',
					reminderAt: new Date(now + 2 * dayMs),
					rsvpEnabled: true,
					createdBy: admin.id,
				},
				{
					title: 'Pengumpulan Iuran Kas Minggu Ini',
					content:
						'Jangan lupa lunasi kas mingguan ke bendahara kelas maksimal hari Jumat.',
					rsvpEnabled: false,
					createdBy: admin.id,
				},
			])
			.returning({ id: announcements.id });

		if (ann1) {
			const todos = await db
				.insert(announcementTodos)
				.values([
					{
						announcementId: ann1.id,
						label: 'Bawa lap mikrofiber atau kemoceng',
						sortOrder: 0,
					},
					{
						announcementId: ann1.id,
						label: 'Rapikan kabel meja komputer lab',
						sortOrder: 1,
					},
				])
				.returning({ id: announcementTodos.id });

			await db
				.insert(announcementRsvps)
				.values(
					sampleStudents.slice(0, 6).map((s) => ({
						announcementId: ann1.id,
						userId: s.id,
					})),
				)
				.onConflictDoNothing();

			if (todos[0]) {
				await db
					.insert(announcementTodoChecks)
					.values(
						sampleStudents.slice(0, 4).map((s) => ({
							todoId: todos[0]!.id,
							userId: s.id,
							checked: true,
							checkedAt: new Date(),
						})),
					)
					.onConflictDoNothing();
			}
		}

		if (ann2) {
			await db.insert(announcementTodos).values({
				announcementId: ann2.id,
				label: 'Bayar kas ke Intan atau Khansaa',
				sortOrder: 0,
			});
		}
		console.log('Seeded 2 announcements with todos and RSVPs.');
	} else {
		console.log('Skipped announcements (already seeded).');
	}

	// Activities + bazaar orders
	const [bazaar] = await db
		.insert(activities)
		.values({
			slug: 'bazaar',
			name: 'Bazar XI RPL',
			status: 'active',
			createdBy: admin.id,
		})
		.onConflictDoNothing()
		.returning({ id: activities.id });

	const bazaarActivity =
		bazaar ??
		(await db.query.activities.findFirst({
			where: { slug: 'bazaar' },
			columns: { id: true },
		}));

	if (bazaarActivity) {
		const existingOrders = await db.query.bazaarOrders.findMany({
			where: { activityId: bazaarActivity.id },
			columns: { id: true },
		});
		if (existingOrders.length === 0) {
			await db.insert(bazaarOrders).values([
				{
					activityId: bazaarActivity.id,
					buyerName: 'Raka (XI TKJ)',
					sellerName: 'Arya',
					foodQty: 2,
					drinkQty: 1,
					foodFlavors: ['pedas', 'original'],
					price: 15_000,
					location: 'Kelas XI TKJ 1',
					notes: 'Es dikit',
					done: true,
					recordedBy: admin.id,
				},
				{
					activityId: bazaarActivity.id,
					buyerName: 'Dina (XI AKL)',
					sellerName: 'Intan',
					foodQty: 1,
					drinkQty: 2,
					foodFlavors: ['balado'],
					price: 14_000,
					location: 'Depan Koperasi',
					notes: null,
					done: false,
					recordedBy: admin.id,
				},
				{
					activityId: bazaarActivity.id,
					buyerName: 'Bu Sari',
					sellerName: 'Bunga',
					foodQty: 3,
					drinkQty: 3,
					foodFlavors: ['manis', 'original', 'pedas'],
					price: 27_000,
					location: 'Ruang Guru',
					notes: 'Antar jam istirahat',
					done: true,
					recordedBy: admin.id,
				},
			]);
			console.log('Seeded 3 bazaar_orders.');
		}
	}

	// Albums
	const existingAlbums = await db.query.albums.findMany({
		columns: { id: true },
	});
	if (existingAlbums.length === 0) {
		await db.insert(albums).values([
			{
				title: 'Praktikum Lab RPL',
				description: 'Dokumentasi sesi coding dan presentasi project.',
				createdBy: admin.id,
			},
			{
				title: 'Classmeet & Kegiatan Kelas',
				description: 'Kumpulan momen seru kelas XI RPL semester ini.',
				createdBy: admin.id,
			},
		]);
		console.log('Seeded 2 albums.');
	} else {
		console.log('Skipped albums (already seeded).');
	}

	// Notifications
	const existingNotifs = await db.query.notifications.findMany({
		columns: { id: true },
	});
	if (existingNotifs.length === 0) {
		const notifRows: Array<typeof notifications.$inferInsert> =
			sampleStudents.slice(0, 6).flatMap((s) => [
				{
					userId: s.id,
					type: 'announcement',
					title: 'Kerja Bakti Ruang Kelas XI RPL',
					body: 'Jangan lupa bawa perlengkapan kebersihan hari Jumat.',
					data: { path: '/announcements' },
					readAt: null,
				},
				{
					userId: s.id,
					type: 'badge_awarded',
					title: 'Lencana Baru Terbuka!',
					body: 'Selamat, kamu meraih lencana Early Bird.',
					data: { badgeSlug: 'early-bird', path: '/profile' },
					readAt: new Date(now - 3_600_000),
				},
			]);
		await db.insert(notifications).values(notifRows);
		console.log(`Seeded ${notifRows.length} notifications.`);
	} else {
		console.log('Skipped notifications (already seeded).');
	}
}
