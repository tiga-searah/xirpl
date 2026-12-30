import { db } from '#lib/db/index';
import { holidays } from '#lib/db/schema/checkins';
import { workSubmissions, works } from '#lib/db/schema/works';
import type { User } from '#lib/db/types';

/**
 * Seeds holidays and sample works (assignments, questions, materials) with submissions.
 */
export async function seedAcademics(allUsers: User[]) {
	const students = allUsers.filter((u) => u.role === 'student');
	const admin = allUsers.find((u) => u.role === 'admin') ?? allUsers[0];
	const teacher = allUsers.find((u) => u.role === 'teacher') ?? admin;

	if (!admin || !teacher) {
		console.log('Skipped academics seeder (no users found).');
		return;
	}

	const year = new Date().getFullYear();

	// Holidays
	const holidayRows: Array<typeof holidays.$inferInsert> = [
		{
			date: `${year}-01-01`,
			name: 'Tahun Baru Masehi',
			source: 'api',
			createdBy: admin.id,
		},
		{
			date: `${year}-08-17`,
			name: 'Hari Kemerdekaan RI',
			source: 'api',
			createdBy: admin.id,
		},
		{
			date: `${year}-11-25`,
			name: 'Hari Guru Nasional',
			source: 'manual',
			createdBy: admin.id,
		},
		{
			date: `${year}-12-25`,
			name: 'Hari Raya Natal',
			source: 'api',
			createdBy: admin.id,
		},
	];
	const insertedHolidays = await db
		.insert(holidays)
		.values(holidayRows)
		.onConflictDoNothing()
		.returning({ id: holidays.id });
	console.log(`Seeded ${insertedHolidays.length} holidays.`);

	// Works + sample submissions
	const existingWorks = await db.query.works.findMany({
		columns: { id: true },
	});
	if (existingWorks.length === 0) {
		const now = Date.now();
		const dayMs = 86_400_000;
		const createdWorks = await db
			.insert(works)
			.values([
				{
					type: 'assignment',
					title: 'Buat REST API CRUD dengan ElysiaJS',
					description:
						'Implementasikan endpoint GET, POST, PATCH, dan DELETE lengkap dengan validasi TypeBox.',
					deadline: new Date(now + 2 * dayMs),
					attachments: [
						{
							title: 'Dokumentasi ElysiaJS',
							url: 'https://elysiajs.com/essential/route.html',
							type: 'link',
						},
					],
					createdBy: teacher.id,
				},
				{
					type: 'question',
					title: 'Apa perbedaan PRIMARY KEY dan UNIQUE?',
					description: 'Jelaskan singkat dengan contoh kasus di PostgreSQL.',
					deadline: new Date(now + 4 * dayMs),
					attachments: [],
					createdBy: teacher.id,
				},
				{
					type: 'material',
					title: 'Slide Pengantar Normalisasi Database',
					description: 'Pelajari 1NF sampai 3NF sebelum pertemuan berikutnya.',
					deadline: null,
					attachments: [],
					createdBy: teacher.id,
				},
				{
					type: 'assignment',
					title: 'Latihan Soal Fungsi Kuadrat',
					description: 'Kerjakan halaman 42 nomor 1 sampai 10 di buku catatan.',
					deadline: new Date(now - 3 * dayMs),
					attachments: [],
					createdBy: teacher.id,
				},
			])
			.returning({ id: works.id, type: works.type });

		const submissionRows: Array<typeof workSubmissions.$inferInsert> = [];
		for (const [wIndex, work] of createdWorks.entries()) {
			if (work.type === 'material') continue;
			for (const [sIndex, student] of students.slice(0, 12).entries()) {
				const isDone =
					wIndex === 3 || (wIndex === 0 && sIndex < 6) || sIndex % 3 === 0;
				submissionRows.push({
					workId: work.id,
					userId: student.id,
					status: isDone ? 'done' : 'pending',
					completedAt: isDone ? new Date(now - (sIndex + 1) * 3_600_000) : null,
					xpEarned: isDone ? 25 : 0,
				});
			}
		}
		if (submissionRows.length > 0) {
			await db
				.insert(workSubmissions)
				.values(submissionRows)
				.onConflictDoNothing();
		}
		console.log(
			`Seeded ${createdWorks.length} works and ${submissionRows.length} submissions.`,
		);
	} else {
		console.log('Skipped works (already seeded).');
	}
}
