import { db } from '../index';
import { assignments, assignmentSubmissions } from '../schema/assignments';
import { holidays } from '../schema/checkins';
import { dutySchedules } from '../schema/schedules';
import type { User } from '../types';

const WEEKDAYS = [
	'monday',
	'tuesday',
	'wednesday',
	'thursday',
	'friday',
] as const;

/**
 * Seeds holidays, schedule slots, lesson schedules, duty schedules, and assignments.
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

	// Duty schedules (distribute students across Mon-Fri)
	const dutyRows: Array<typeof dutySchedules.$inferInsert> = students.map(
		(student, index) => ({
			day: WEEKDAYS[index % WEEKDAYS.length] ?? 'monday',
			userId: student.id,
			notes: index < 5 ? 'Koordinator piket' : null,
			updatedBy: admin.id,
		}),
	);
	if (dutyRows.length > 0) {
		const insertedDuties = await db
			.insert(dutySchedules)
			.values(dutyRows)
			.onConflictDoNothing()
			.returning({ id: dutySchedules.id });
		console.log(`Seeded ${insertedDuties.length} duty_schedules.`);
	}

	// Assignments + sample submissions
	const existingAssignments = await db.query.assignments.findMany({
		columns: { id: true },
	});
	if (existingAssignments.length === 0) {
		const now = Date.now();
		const dayMs = 86_400_000;
		const createdAssignments = await db
			.insert(assignments)
			.values([
				{
					title: 'Buat REST API CRUD dengan ElysiaJS',
					description:
						'Implementasikan endpoint GET, POST, PATCH, dan DELETE lengkap dengan validasi TypeBox.',
					deadline: new Date(now + 2 * dayMs),
					source: 'internal',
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
					title: 'ERD Sistem Perpustakaan Digital',
					description:
						'Rancang ERD minimal 5 tabel dalam bentuk PDF dan kumpulkan sebelum tenggat.',
					deadline: new Date(now + 5 * dayMs),
					source: 'classroom',
					classroomCourseId: 'dev-course-rpl',
					classroomItemId: 'dev-item-erd-001',
					classroomUrl: 'https://classroom.google.com',
					attachments: [],
					createdBy: teacher.id,
				},
				{
					title: 'Latihan Soal Fungsi Kuadrat',
					description: 'Kerjakan halaman 42 nomor 1 sampai 10 di buku catatan.',
					deadline: new Date(now - 3 * dayMs),
					source: 'internal',
					attachments: [],
					createdBy: teacher.id,
				},
				{
					title: 'Mini Project Landing Page Tailwind',
					description:
						'Buat halaman portofolio responsif untuk mobile dan desktop.',
					deadline: new Date(now + 7 * dayMs),
					source: 'classroom',
					classroomCourseId: 'dev-course-rpl',
					classroomItemId: 'dev-item-tw-002',
					classroomUrl: 'https://classroom.google.com',
					attachments: [],
					createdBy: teacher.id,
				},
			])
			.returning({ id: assignments.id });

		const submissionRows: Array<typeof assignmentSubmissions.$inferInsert> = [];
		for (const [aIndex, assignment] of createdAssignments.entries()) {
			for (const [sIndex, student] of students.slice(0, 12).entries()) {
				const isDone = aIndex === 2 || (aIndex === 0 && sIndex < 6) || sIndex % 3 === 0;
				submissionRows.push({
					assignmentId: assignment.id,
					userId: student.id,
					status: isDone ? 'done' : 'pending',
					completedAt: isDone ? new Date(now - (sIndex + 1) * 3_600_000) : null,
					xpEarned: isDone ? 25 : 0,
				});
			}
		}
		if (submissionRows.length > 0) {
			await db
				.insert(assignmentSubmissions)
				.values(submissionRows)
				.onConflictDoNothing();
		}
		console.log(
			`Seeded ${createdAssignments.length} assignments and ${submissionRows.length} submissions.`,
		);
	} else {
		console.log('Skipped assignments (already seeded).');
	}
}
