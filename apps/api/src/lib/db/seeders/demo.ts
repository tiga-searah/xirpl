import { eq, sql } from 'drizzle-orm';
import {
	BAZAAR_ACTIVITY_SLUG,
	BAZAAR_UNIT_PRICE,
	CHECKIN_XP_LATE,
	CHECKIN_XP_ON_TIME,
	JOURNAL_CORE_WORSHIP,
	JOURNAL_EXERCISE_INTENSITY_POINTS,
	JOURNAL_EXTRA_WORSHIP_POINTS,
	JOURNAL_PERFORMED_POINTS,
	JOURNAL_STUDY_MEDIA_POINTS,
	JOURNAL_STUDY_TOPIC_POINTS,
	TREASURY_DUES_CATEGORY,
} from '../../constants';
import { shiftDateString, toWibDateString } from '../../utils/time';
import { db } from '../index';
import { activities, bazaarOrders } from '../schema/activities';
import { albums } from '../schema/albums';
import {
	announcementRsvps,
	announcements,
	announcementTodoChecks,
	announcementTodos,
} from '../schema/announcements';
import { assignmentSubmissions, assignments } from '../schema/assignments';
import { classPositions, userSettings, users } from '../schema/auth';
import { checkins, holidays } from '../schema/checkins';
import {
	events,
	leaderboardSnapshots,
	userAchievements,
	userBadges,
	userDecorations,
	userQuests,
	userStats,
	xpLogs,
} from '../schema/gamification';
import {
	journalExerciseEntries,
	journalStudyEntries,
	journals,
	journalWorshipEntries,
} from '../schema/journals';
import { notifications } from '../schema/notifications';
import {
	dutySchedules,
	lessonSchedules,
	scheduleSlots,
} from '../schema/schedules';
import {
	treasuryDueAllocations,
	treasuryDues,
	treasurySettings,
	treasuryTransactions,
	treasuryWeekOverrides,
} from '../schema/treasury';
import { seedUsers } from './users';

const DEMO_STUDENTS = [
	{
		email: 'budi.santoso@xirpl.example.com',
		username: 'budi',
		displayName: 'Budi Santoso',
		nis: '242510001',
		bio: 'Full-stack enthusiast & ketua kelas XI RPL.',
		profileColor: '#10b981',
		xp: 1840,
		streakCount: 14,
	},
	{
		email: 'siti.rahma@xirpl.example.com',
		username: 'siti',
		displayName: 'Siti Rahmawati',
		nis: '242510002',
		bio: 'UI/UX designer dan sekretaris kelas.',
		profileColor: '#f43f5e',
		xp: 1620,
		streakCount: 12,
	},
	{
		email: 'rizky.pratama@xirpl.example.com',
		username: 'rizky',
		displayName: 'Rizky Pratama',
		nis: '242510003',
		bio: 'Suka ngoding Backend & Rust.',
		profileColor: '#3b82f6',
		xp: 1490,
		streakCount: 10,
	},
	{
		email: 'nadia.putri@xirpl.example.com',
		username: 'nadia',
		displayName: 'Nadia Putri',
		nis: '242510004',
		bio: 'Bendahara kelas paling teliti.',
		profileColor: '#f59e0b',
		xp: 1380,
		streakCount: 9,
	},
	{
		email: 'fajar.hidayat@xirpl.example.com',
		username: 'fajar',
		displayName: 'Fajar Hidayat',
		nis: '242510005',
		bio: 'Mobile dev Flutter & pecinta futsal.',
		profileColor: '#8b5cf6',
		xp: 1210,
		streakCount: 7,
	},
	{
		email: 'ayu.lestari@xirpl.example.com',
		username: 'ayu',
		displayName: 'Ayu Lestari',
		nis: '242510006',
		bio: 'Frontend SvelteKit & dokumentasi kelas.',
		profileColor: '#ec4899',
		xp: 1120,
		streakCount: 6,
	},
	{
		email: 'dimas.wijaya@xirpl.example.com',
		username: 'dimas',
		displayName: 'Dimas Wijaya',
		nis: '242510007',
		bio: 'IoT ESP32 & jaringan lab RPL.',
		profileColor: '#06b6d4',
		xp: 980,
		streakCount: 5,
	},
	{
		email: 'putri.maharani@xirpl.example.com',
		username: 'putri',
		displayName: 'Putri Maharani',
		nis: '242510008',
		bio: 'Quality assurance & kopi susu.',
		profileColor: '#14b8a6',
		xp: 870,
		streakCount: 4,
	},
	{
		email: 'angga.saputra@xirpl.example.com',
		username: 'angga',
		displayName: 'Angga Saputra',
		nis: '242510009',
		bio: 'Game dev indie & piket rajin.',
		profileColor: '#6366f1',
		xp: 740,
		streakCount: 3,
	},
	{
		email: 'dewi.anggraini@xirpl.example.com',
		username: 'dewi',
		displayName: 'Dewi Anggraini',
		nis: '242510010',
		bio: 'Belajar database dan data analytics.',
		profileColor: '#84cc16',
		xp: 650,
		streakCount: 2,
	},
] as const;

const EXERCISE_SAMPLES = [
	{
		exerciseType: 'Jogging Pagi',
		intensity: 'medium' as const,
		durationMinutes: 30,
	},
	{
		exerciseType: 'Push-up & Sit-up',
		intensity: 'light' as const,
		durationMinutes: 20,
	},
	{
		exerciseType: 'Futsal Bersama',
		intensity: 'heavy' as const,
		durationMinutes: 60,
	},
	{
		exerciseType: 'Bersepeda',
		intensity: 'medium' as const,
		durationMinutes: 45,
	},
	{
		exerciseType: 'Badminton',
		intensity: 'heavy' as const,
		durationMinutes: 50,
	},
] as const;

const STUDY_SAMPLES = [
	{
		topic: 'REST API ElysiaJS & Drizzle ORM',
		media: 'Dokumentasi & VS Code',
		durationMinutes: 60,
	},
	{
		topic: 'State Management Svelte 5 Runes',
		media: 'Video Tutorial & Praktik',
		durationMinutes: 45,
	},
	{
		topic: 'Normalisasi Basis Data PostgreSQL',
		media: 'Modul Sekolah & pgAdmin',
		durationMinutes: 50,
	},
	{
		topic: 'UI Responsif dengan Flutter',
		media: 'Codelab & Android Studio',
		durationMinutes: 75,
	},
	{
		topic: 'Git Branching & Code Review',
		media: 'GitHub Docs & Terminal',
		durationMinutes: 35,
	},
] as const;

function wibTimestamp(dateStr: string, hour: number, minute: number) {
	const hh = String(hour).padStart(2, '0');
	const mm = String(minute).padStart(2, '0');
	return new Date(`${dateStr}T${hh}:${mm}:00+07:00`);
}

function getIsoWeek(dateStr: string) {
	const date = new Date(`${dateStr}T00:00:00Z`);
	const day = date.getUTCDay() || 7;
	date.setUTCDate(date.getUTCDate() + 4 - day);
	const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
	const week = Math.ceil(
		((date.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7,
	);
	return { year: date.getUTCFullYear(), week };
}

export async function seedDemo() {
	if (!process.env.DATABASE_URL) {
		throw new Error('DATABASE_URL is not configured.');
	}

	const now = new Date();
	const today = toWibDateString(now);

	// 1. Ensure base users exist
	await seedUsers();

	const passwordHash = await Bun.password.hash(
		process.env.SEED_PASSWORD ?? 'Password123!',
	);

	await db
		.insert(users)
		.values(
			DEMO_STUDENTS.map((student) => ({
				email: student.email,
				username: student.username,
				displayName: student.displayName,
				nis: student.nis,
				bio: student.bio,
				profileColor: student.profileColor,
				role: 'student' as const,
				passwordHash,
				xp: student.xp,
				streakCount: student.streakCount,
				streakFreezes: 2,
				streakUpdatedAt: now,
				lastSeenAt: now,
				lastSignedInAt: now,
			})),
		)
		.onConflictDoNothing();

	// Enrich base accounts so profiles look complete in UI
	await db
		.update(users)
		.set({
			nis: '242510000',
			bio: 'Administrator sistem manajemen kelas XI RPL.',
			profileColor: '#10b981',
			xp: 1290,
			streakCount: 11,
			streakUpdatedAt: now,
			lastSeenAt: now,
		})
		.where(eq(users.username, 'admin'));

	await db
		.update(users)
		.set({
			bio: 'Wali Kelas XI Rekayasa Perangkat Lunak.',
			profileColor: '#0ea5e9',
			lastSeenAt: now,
		})
		.where(eq(users.username, 'teacher'));

	await db
		.update(users)
		.set({
			nis: '242510011',
			bio: 'Siswa aktif XI RPL, gemar belajar web development.',
			profileColor: '#f59e0b',
			xp: 940,
			streakCount: 8,
			streakUpdatedAt: now,
			lastSeenAt: now,
		})
		.where(eq(users.username, 'student'));

	const allUsers = await db.select().from(users);
	const byUsername = new Map(allUsers.map((u) => [u.username, u]));
	const admin = byUsername.get('admin');
	const teacher = byUsername.get('teacher');
	const student = byUsername.get('student');
	if (!admin || !teacher || !student) {
		throw new Error('Base users missing after seed.');
	}

	const students = allUsers.filter((u) => u.role === 'student');
	const activeParticipants = [admin, ...students];

	// 2. User settings
	await db
		.insert(userSettings)
		.values(
			allUsers.map((u) => ({
				userId: u.id,
				pushCheckinReminder: true,
				pushJournalReminder: true,
				pushAnnouncements: true,
				emailAnnouncements: true,
				pushAwards: true,
			})),
		)
		.onConflictDoNothing();

	// 3. Class positions (only if empty)
	const existingPositions = await db.select().from(classPositions);
	if (existingPositions.length === 0) {
		const [wali] = await db
			.insert(classPositions)
			.values({
				title: 'Wali Kelas',
				userId: teacher.id,
				parentId: null,
				order: 0,
			})
			.returning();
		if (!wali) {
			throw new Error('Failed to insert Wali Kelas position.');
		}

		const [ketua] = await db
			.insert(classPositions)
			.values({
				title: 'Ketua Kelas',
				userId: byUsername.get('budi')?.id ?? student.id,
				parentId: wali.id,
				order: 1,
			})
			.returning();
		if (!ketua) {
			throw new Error('Failed to insert Ketua Kelas position.');
		}

		const [wakil] = await db
			.insert(classPositions)
			.values({
				title: 'Wakil Ketua Kelas',
				userId: byUsername.get('rizky')?.id ?? student.id,
				parentId: ketua.id,
				order: 1,
			})
			.returning();
		if (!wakil) {
			throw new Error('Failed to insert Wakil Ketua Kelas position.');
		}

		await db.insert(classPositions).values([
			{
				title: 'Sekretaris 1',
				userId: byUsername.get('siti')?.id ?? null,
				parentId: ketua.id,
				order: 2,
			},
			{
				title: 'Sekretaris 2',
				userId: byUsername.get('ayu')?.id ?? null,
				parentId: ketua.id,
				order: 3,
			},
			{
				title: 'Bendahara 1',
				userId: byUsername.get('nadia')?.id ?? null,
				parentId: ketua.id,
				order: 4,
			},
			{
				title: 'Bendahara 2',
				userId: byUsername.get('putri')?.id ?? null,
				parentId: ketua.id,
				order: 5,
			},
			{
				title: 'Seksi Kebersihan',
				userId: byUsername.get('angga')?.id ?? null,
				parentId: wakil.id,
				order: 1,
			},
			{
				title: 'Seksi IT & Lab',
				userId: byUsername.get('dimas')?.id ?? null,
				parentId: wakil.id,
				order: 2,
			},
			{
				title: 'Seksi Olahraga',
				userId: byUsername.get('fajar')?.id ?? null,
				parentId: wakil.id,
				order: 3,
			},
			{
				title: 'Seksi Dokumentasi',
				userId: byUsername.get('dewi')?.id ?? null,
				parentId: wakil.id,
				order: 4,
			},
		]);
	}

	// 4. Schedule slots & Lesson schedules
	const weekdays = [
		'monday',
		'tuesday',
		'wednesday',
		'thursday',
		'friday',
	] as const;

	const slotTemplates = [
		{
			slotType: 'activity' as const,
			periodNumber: null,
			label: 'Literasi & Doa Pagi',
			startTime: '07:00',
			endTime: '07:15',
			sortOrder: 0,
		},
		{
			slotType: 'lesson' as const,
			periodNumber: 1,
			label: 'Jam Ke-1',
			startTime: '07:15',
			endTime: '08:00',
			sortOrder: 1,
		},
		{
			slotType: 'lesson' as const,
			periodNumber: 2,
			label: 'Jam Ke-2',
			startTime: '08:00',
			endTime: '08:45',
			sortOrder: 2,
		},
		{
			slotType: 'lesson' as const,
			periodNumber: 3,
			label: 'Jam Ke-3',
			startTime: '08:45',
			endTime: '09:30',
			sortOrder: 3,
		},
		{
			slotType: 'break' as const,
			periodNumber: null,
			label: 'Istirahat 1',
			startTime: '09:30',
			endTime: '09:45',
			sortOrder: 4,
		},
		{
			slotType: 'lesson' as const,
			periodNumber: 4,
			label: 'Jam Ke-4',
			startTime: '09:45',
			endTime: '10:30',
			sortOrder: 5,
		},
		{
			slotType: 'lesson' as const,
			periodNumber: 5,
			label: 'Jam Ke-5',
			startTime: '10:30',
			endTime: '11:15',
			sortOrder: 6,
		},
		{
			slotType: 'break' as const,
			periodNumber: null,
			label: 'Istirahat 2 / Ishoma',
			startTime: '11:15',
			endTime: '12:00',
			sortOrder: 7,
		},
		{
			slotType: 'lesson' as const,
			periodNumber: 6,
			label: 'Jam Ke-6',
			startTime: '12:00',
			endTime: '12:45',
			sortOrder: 8,
		},
		{
			slotType: 'lesson' as const,
			periodNumber: 7,
			label: 'Jam Ke-7',
			startTime: '12:45',
			endTime: '13:30',
			sortOrder: 9,
		},
		{
			slotType: 'lesson' as const,
			periodNumber: 8,
			label: 'Jam Ke-8',
			startTime: '13:30',
			endTime: '14:15',
			sortOrder: 10,
		},
	];

	await db
		.insert(scheduleSlots)
		.values(
			weekdays.flatMap((day) =>
				slotTemplates.map((slot) => ({
					...slot,
					day,
					note:
						day === 'monday' && slot.sortOrder === 0
							? 'Upacara Bendera di lapangan utama'
							: null,
					updatedBy: admin.id,
				})),
			),
		)
		.onConflictDoNothing();

	const existingLessons = await db.select().from(lessonSchedules);
	if (existingLessons.length === 0) {
		await db.insert(lessonSchedules).values([
			// Monday
			{
				day: 'monday',
				startPeriod: 1,
				endPeriod: 3,
				subject: 'Pemrograman Web & Perangkat Bergerak',
				teacherName: 'Pak Hendra Wijaya',
				room: 'Lab RPL 1',
				updatedBy: admin.id,
			},
			{
				day: 'monday',
				startPeriod: 4,
				endPeriod: 5,
				subject: 'Basis Data',
				teacherName: 'Bu Rina Marlina',
				room: 'Lab RPL 2',
				updatedBy: admin.id,
			},
			{
				day: 'monday',
				startPeriod: 6,
				endPeriod: 8,
				subject: 'Bahasa Indonesia',
				teacherName: 'Bu Sri Wahyuni',
				room: 'Ruang XI RPL',
				updatedBy: admin.id,
			},
			// Tuesday
			{
				day: 'tuesday',
				startPeriod: 1,
				endPeriod: 3,
				subject: 'Pemrograman Berorientasi Objek',
				teacherName: 'Pak Arif Rahman',
				room: 'Lab RPL 1',
				updatedBy: admin.id,
			},
			{
				day: 'tuesday',
				startPeriod: 4,
				endPeriod: 5,
				subject: 'Matematika',
				teacherName: 'Bu Dewi Lestari',
				room: 'Ruang XI RPL',
				updatedBy: admin.id,
			},
			{
				day: 'tuesday',
				startPeriod: 6,
				endPeriod: 8,
				subject: 'Produk Kreatif & Kewirausahaan',
				teacherName: 'Pak Dedi Kurniawan',
				room: 'Ruang XI RPL',
				updatedBy: admin.id,
			},
			// Wednesday
			{
				day: 'wednesday',
				startPeriod: 1,
				endPeriod: 3,
				subject: 'Pemrograman Web & Perangkat Bergerak',
				teacherName: 'Pak Hendra Wijaya',
				room: 'Lab RPL 1',
				updatedBy: admin.id,
			},
			{
				day: 'wednesday',
				startPeriod: 4,
				endPeriod: 5,
				subject: 'Bahasa Inggris',
				teacherName: 'Miss Ratna Sari',
				room: 'Ruang XI RPL',
				updatedBy: admin.id,
			},
			{
				day: 'wednesday',
				startPeriod: 6,
				endPeriod: 8,
				subject: 'Pendidikan Agama & Budi Pekerti',
				teacherName: 'Pak Ust. Fauzi',
				room: 'Ruang XI RPL',
				updatedBy: admin.id,
			},
			// Thursday
			{
				day: 'thursday',
				startPeriod: 1,
				endPeriod: 3,
				subject: 'Basis Data',
				teacherName: 'Bu Rina Marlina',
				room: 'Lab RPL 2',
				updatedBy: admin.id,
			},
			{
				day: 'thursday',
				startPeriod: 4,
				endPeriod: 5,
				subject: 'PJOK',
				teacherName: 'Pak Agus Setiawan',
				room: 'Lapangan Olahraga',
				updatedBy: admin.id,
			},
			{
				day: 'thursday',
				startPeriod: 6,
				endPeriod: 8,
				subject: 'Sejarah Indonesia',
				teacherName: 'Bu Maya Puspita',
				room: 'Ruang XI RPL',
				updatedBy: admin.id,
			},
			// Friday
			{
				day: 'friday',
				startPeriod: 1,
				endPeriod: 3,
				subject: 'Pemrograman Berorientasi Objek',
				teacherName: 'Pak Arif Rahman',
				room: 'Lab RPL 1',
				updatedBy: admin.id,
			},
			{
				day: 'friday',
				startPeriod: 4,
				endPeriod: 5,
				subject: 'PPKn',
				teacherName: 'Pak Bambang Sudarto',
				room: 'Ruang XI RPL',
				updatedBy: admin.id,
			},
			{
				day: 'friday',
				startPeriod: 6,
				endPeriod: 8,
				subject: 'Projek Penguatan Profil Pelajar Pancasila',
				teacherName: 'Wali Kelas XI RPL',
				room: 'Lab RPL 1',
				updatedBy: admin.id,
			},
		]);
	}

	// Duty schedules (piket harian)
	const dutyRows = students.map((s, idx) => ({
		day: weekdays[idx % weekdays.length] ?? 'monday',
		userId: s.id,
		notes:
			idx % 2 === 0
				? 'Sapu & pel ruang kelas'
				: 'Bersihkan papan tulis & rapikan kursi',
		updatedBy: admin.id,
	}));
	await db.insert(dutySchedules).values(dutyRows).onConflictDoNothing();

	// 5. Holidays (keep today active for check-ins)
	await db
		.insert(holidays)
		.values([
			{
				date: '2026-08-17',
				name: 'Hari Kemerdekaan Republik Indonesia',
				source: 'api',
				createdBy: admin.id,
			},
			{
				date: '2026-12-26',
				name: 'Cuti Bersama Natal',
				source: 'api',
				createdBy: admin.id,
			},
			{
				date: '2026-12-31',
				name: 'Libur Akhir Semester Ganjil',
				source: 'manual',
				createdBy: admin.id,
			},
			{
				date: '2027-01-01',
				name: 'Tahun Baru Masehi 2027',
				source: 'api',
				createdBy: admin.id,
			},
		])
		.onConflictDoNothing();

	// 6. Check-ins (past 14 days through today)
	const checkinValues = [];
	for (let d = 13; d >= 0; d--) {
		const dateStr = shiftDateString(today, -d);
		for (let i = 0; i < activeParticipants.length; i++) {
			const user = activeParticipants[i];
			if (!user) continue;
			// Occasional skip for lower-ranked users so stats look realistic
			if (d > 0 && (d + i) % 9 === 0 && user.username !== 'admin') {
				continue;
			}
			const isLate = (d + i) % 6 === 0;
			const isEarlyWake = (d + i) % 3 === 0;
			const minute = isLate ? 18 : 2 + ((i * 5 + d * 3) % 45);
			const hour = isEarlyWake ? 5 : isLate ? 7 : 6;
			const points = isLate ? 16 : 24 + ((i + d) % 7);
			checkinValues.push({
				userId: user.id,
				date: dateStr,
				mode: isEarlyWake ? ('early_wake' as const) : ('attendance' as const),
				method: i % 2 === 0 ? ('rfid' as const) : ('app' as const),
				checkedInAt: wibTimestamp(dateStr, hour, minute),
				isLate,
				points,
				xpEarned: isLate ? CHECKIN_XP_LATE : CHECKIN_XP_ON_TIME,
				freezeUsed: false,
			});
		}
	}
	await db.insert(checkins).values(checkinValues).onConflictDoNothing();

	const allCheckins = await db.select().from(checkins);
	const checkinByUserDate = new Map(
		allCheckins.map((c) => [`${c.userId}:${c.date}`, c]),
	);

	// 7. Journals (past 7 days through today)
	for (let d = 6; d >= 0; d--) {
		const dateStr = shiftDateString(today, -d);
		for (let i = 0; i < activeParticipants.length; i++) {
			const user = activeParticipants[i];
			if (!user) continue;
			const matchedCheckin = checkinByUserDate.get(`${user.id}:${dateStr}`);
			const checkinPoints = matchedCheckin?.points ?? 20;

			const coreWorshipPoints = JOURNAL_CORE_WORSHIP.reduce(
				(acc, item, idx) => acc + ((i + d + idx) % 4 === 0 ? 0 : item.points),
				0,
			);
			const hasExtra = (i + d) % 2 === 0;
			const worshipPoints =
				coreWorshipPoints + (hasExtra ? JOURNAL_EXTRA_WORSHIP_POINTS : 0);

			const exSample =
				EXERCISE_SAMPLES[(i + d) % EXERCISE_SAMPLES.length] ??
				EXERCISE_SAMPLES[0];
			const exPerformed = (i + d) % 5 !== 0;
			const exPoints = exPerformed
				? JOURNAL_PERFORMED_POINTS.yes +
					JOURNAL_EXERCISE_INTENSITY_POINTS[exSample.intensity]
				: JOURNAL_PERFORMED_POINTS.no + JOURNAL_PERFORMED_POINTS.skipReason;

			const stSample =
				STUDY_SAMPLES[(i + d) % STUDY_SAMPLES.length] ?? STUDY_SAMPLES[0];
			const stPerformed = (i + d) % 6 !== 0;
			const stPoints = stPerformed
				? JOURNAL_PERFORMED_POINTS.yes +
					JOURNAL_STUDY_TOPIC_POINTS +
					JOURNAL_STUDY_MEDIA_POINTS
				: JOURNAL_PERFORMED_POINTS.no + JOURNAL_PERFORMED_POINTS.skipReason;

			const totalPoints = Math.min(
				100,
				checkinPoints + worshipPoints + exPoints + stPoints + 25,
			);

			const [insertedJournal] = await db
				.insert(journals)
				.values({
					userId: user.id,
					date: dateStr,
					type: 'habit',
					checkinId: matchedCheckin?.id ?? null,
					checkinPoints,
					totalPoints,
					xpEarned: Math.round(totalPoints * 0.5),
					multiplier: d <= 2 ? '1.50' : '1.00',
				})
				.onConflictDoNothing()
				.returning();

			if (!insertedJournal) {
				continue;
			}

			await db.insert(journalWorshipEntries).values([
				...JOURNAL_CORE_WORSHIP.map((item, idx) => {
					const completed = (i + d + idx) % 4 !== 0;
					return {
						journalId: insertedJournal.id,
						name: item.name,
						isCore: true,
						completed,
						points: completed ? item.points : 0,
					};
				}),
				...(hasExtra
					? [
							{
								journalId: insertedJournal.id,
								name: 'Tilawah Al-Quran',
								isCore: false,
								completed: true,
								points: JOURNAL_EXTRA_WORSHIP_POINTS,
							},
						]
					: []),
			]);

			await db
				.insert(journalExerciseEntries)
				.values({
					journalId: insertedJournal.id,
					performed: exPerformed,
					skipReason: exPerformed
						? null
						: 'Kondisi kurang fit, istirahat dulu.',
					exerciseType: exPerformed ? exSample.exerciseType : null,
					intensity: exPerformed ? exSample.intensity : null,
					durationMinutes: exPerformed ? exSample.durationMinutes : null,
					proofUrl: null,
					points: exPoints,
				})
				.onConflictDoNothing();

			await db
				.insert(journalStudyEntries)
				.values({
					journalId: insertedJournal.id,
					performed: stPerformed,
					skipReason: stPerformed
						? null
						: 'Fokus menyelesaikan kerja kelompok.',
					topic: stPerformed ? stSample.topic : null,
					media: stPerformed ? stSample.media : null,
					durationMinutes: stPerformed ? stSample.durationMinutes : null,
					startProofUrl: null,
					finishProofUrl: null,
					points: stPoints,
				})
				.onConflictDoNothing();
		}
	}

	// 8. Announcements + Todos + Checks + RSVPs
	const existingAnnouncements = await db.select().from(announcements);
	if (existingAnnouncements.length === 0) {
		const insertedAnnouncements = await db
			.insert(announcements)
			.values([
				{
					title: 'Persiapan Class Meeting & Lomba Coding Antar Kelas',
					content:
						'Halo teman-teman XI RPL! Minggu depan kita akan mengikuti Class Meeting dengan cabang futsal, badminton, dan lomba web design. Pastikan setiap tim sudah mendaftar dan membawa perlengkapan yang diperlukan.',
					reminderAt: wibTimestamp(shiftDateString(today, 2), 19, 0),
					rsvpEnabled: true,
					createdBy: teacher.id,
				},
				{
					title: 'Uji Kompetensi Praktik Pemrograman Web',
					content:
						'Uji kompetensi praktik akan dilaksanakan di Lab RPL 1. Silakan siapkan repository GitHub, env database lokal, serta dokumentasi API endpoint sebelum hari ujian dimulai.',
					reminderAt: wibTimestamp(shiftDateString(today, 5), 18, 0),
					rsvpEnabled: true,
					createdBy: teacher.id,
				},
				{
					title: 'Rekap Kas Mingguan Bulan Desember 2026',
					content:
						'Bagi yang masih memiliki tunggakan kas mingguan Rp5.000/minggu, silakan segera konfirmasi ke Bendahara (Nadia atau Putri). Saldo kas akan digunakan untuk operasional lab & konsumsi rapat kelas.',
					reminderAt: wibTimestamp(shiftDateString(today, 1), 16, 0),
					rsvpEnabled: false,
					createdBy: admin.id,
				},
				{
					title: 'Bawa Laptop & Kabel Roll untuk Praktikum',
					content:
						'Untuk sesi praktikum kolaborasi backend & frontend besok, diharapkan setiap kelompok membawa minimal 2 laptop dengan Bun & Docker sudah terpasang serta 1 kabel roll.',
					reminderAt: null,
					rsvpEnabled: false,
					createdBy: admin.id,
				},
				{
					title: 'Dokumentasi Study Tour Industri Software House',
					content:
						'Terima kasih kepada seluruh siswa XI RPL yang telah mengikuti kunjungan industri dengan tertib. Seluruh foto dan catatan sesi sharing akan diarsipkan pada halaman Galeri.',
					reminderAt: null,
					rsvpEnabled: false,
					createdBy: teacher.id,
				},
			])
			.returning();

		const [classMeetingAnn, ukomAnn, _kasAnn, laptopAnn] =
			insertedAnnouncements;
		if (!classMeetingAnn || !ukomAnn || !laptopAnn) {
			throw new Error('Failed to insert expected announcements.');
		}

		const todos = await db
			.insert(announcementTodos)
			.values([
				{
					announcementId: classMeetingAnn.id,
					label: 'Konfirmasi daftar anggota tim web design',
					sortOrder: 0,
				},
				{
					announcementId: classMeetingAnn.id,
					label: 'Siapkan jersey & sepatu futsal kelas',
					sortOrder: 1,
				},
				{
					announcementId: ukomAnn.id,
					label: 'Push source code final ke branch main',
					sortOrder: 0,
				},
				{
					announcementId: ukomAnn.id,
					label: 'Pastikan migrasi database berjalan tanpa error',
					sortOrder: 1,
				},
				{
					announcementId: laptopAnn.id,
					label: 'Update Bun & dependensi monorepo',
					sortOrder: 0,
				},
			])
			.returning();

		await db
			.insert(announcementTodoChecks)
			.values(
				activeParticipants.slice(0, 8).flatMap((u, idx) =>
					todos
						.filter((_t, tIdx) => (idx + tIdx) % 2 === 0)
						.map((t) => ({
							todoId: t.id,
							userId: u.id,
							checked: true,
							checkedAt: now,
						})),
				),
			)
			.onConflictDoNothing();

		await db
			.insert(announcementRsvps)
			.values([
				...activeParticipants.slice(0, 9).map((u) => ({
					announcementId: classMeetingAnn.id,
					userId: u.id,
				})),
				...activeParticipants.slice(0, 7).map((u) => ({
					announcementId: ukomAnn.id,
					userId: u.id,
				})),
			])
			.onConflictDoNothing();
	}

	// 9. Assignments + Submissions
	const existingAssignments = await db.select().from(assignments);
	if (existingAssignments.length === 0) {
		const insertedAssignments = await db
			.insert(assignments)
			.values([
				{
					title: 'Membangun REST API CRUD dengan ElysiaJS',
					description:
						'Buat endpoint GET, POST, PATCH, dan DELETE lengkap dengan validasi TypeBox dan skema Drizzle ORM.',
					deadline: wibTimestamp(shiftDateString(today, 2), 23, 59),
					source: 'internal',
					attachments: [
						{
							title: 'Panduan ElysiaJS v2',
							url: 'https://elysiajs.com/at-glance.html',
							type: 'link',
						},
					],
					createdBy: teacher.id,
				},
				{
					title: 'Slicing Dashboard Responsif SvelteKit',
					description:
						'Implementasikan layout dashboard mobile-first dengan sidebar, card ringkasan, dan state loading yang rapi.',
					deadline: wibTimestamp(shiftDateString(today, 4), 23, 59),
					source: 'classroom',
					classroomCourseId: 'course-pwpb-xirpl',
					classroomItemId: 'item-svelte-dashboard',
					classroomUrl: 'https://classroom.google.com',
					attachments: [
						{
							title: 'Referensi Komponen UI',
							url: 'https://shadcn-svelte.com',
							type: 'link',
						},
					],
					createdBy: teacher.id,
				},
				{
					title: 'Desain ERD & Normalisasi 3NF Kasus Kas Kelas',
					description:
						'Kumpulkan diagram relasi entitas dalam format PDF serta penjelasan singkat mengenai tiap tabel.',
					deadline: wibTimestamp(shiftDateString(today, 1), 17, 0),
					source: 'internal',
					attachments: [],
					createdBy: teacher.id,
				},
				{
					title: 'Laporan Praktikum Autentikasi JWT & Refresh Token',
					description:
						'Dokumentasikan alur login, cookie HTTP-only, rotasi refresh token, serta pengujian endpoint terlindungi.',
					deadline: wibTimestamp(shiftDateString(today, 7), 23, 59),
					source: 'classroom',
					classroomCourseId: 'course-pbo-xirpl',
					classroomItemId: 'item-jwt-auth',
					classroomUrl: 'https://classroom.google.com',
					attachments: [],
					createdBy: teacher.id,
				},
				{
					title: 'Proposal Usaha Mini Bazaar Kewirausahaan',
					description:
						'Susun rincian modal, harga jual per porsi, strategi promosi, dan pembagian tugas tim.',
					deadline: wibTimestamp(shiftDateString(today, -2), 23, 59),
					source: 'internal',
					attachments: [],
					createdBy: teacher.id,
				},
				{
					title: 'Quiz Bahasa Inggris: Technical Documentation',
					description:
						'Kerjakan soal pemahaman bacaan tentang dokumentasi API berbahasa Inggris.',
					deadline: wibTimestamp(shiftDateString(today, -4), 20, 0),
					source: 'classroom',
					classroomCourseId: 'course-eng-xirpl',
					classroomItemId: 'item-tech-doc-quiz',
					classroomUrl: 'https://classroom.google.com',
					attachments: [],
					createdBy: teacher.id,
				},
			])
			.returning();

		const submissionRows = [];
		for (let aIdx = 0; aIdx < insertedAssignments.length; aIdx++) {
			const assignment = insertedAssignments[aIdx];
			if (!assignment) continue;
			for (let uIdx = 0; uIdx < activeParticipants.length; uIdx++) {
				const user = activeParticipants[uIdx];
				if (!user) continue;
				const isDone = aIdx >= 4 || (aIdx + uIdx) % 2 === 0;
				submissionRows.push({
					assignmentId: assignment.id,
					userId: user.id,
					status: isDone ? ('done' as const) : ('pending' as const),
					completedAt: isDone ? now : null,
					xpEarned: isDone ? 25 + (aIdx % 2 === 0 ? 10 : 0) : 0,
				});
			}
		}
		await db
			.insert(assignmentSubmissions)
			.values(submissionRows)
			.onConflictDoNothing();
	}

	// 10. Treasury (settings, dues, transactions, allocations, overrides)
	await db
		.insert(treasurySettings)
		.values({
			id: 1,
			weeklyFee: 5_000,
			startDate: shiftDateString(today, -28),
			kasDay: 'friday',
			updatedBy: admin.id,
		})
		.onConflictDoNothing();

	const weekDates = [-28, -21, -14, -7, 0].map((offset) =>
		shiftDateString(today, offset),
	);
	const weekPeriods = weekDates.map((dateStr) => ({
		dateStr,
		...getIsoWeek(dateStr),
	}));

	for (const period of weekPeriods) {
		await db
			.insert(treasuryDues)
			.values(
				activeParticipants.map((u, idx) => {
					const isCurrentWeek = period.dateStr === today;
					const paid = !isCurrentWeek || idx % 3 === 0;
					return {
						userId: u.id,
						periodYear: period.year,
						periodWeek: period.week,
						amountDue: 5_000,
						amountPaid: paid ? 5_000 : 0,
						status: paid ? ('paid' as const) : ('unpaid' as const),
						paidAt: paid ? wibTimestamp(period.dateStr, 10, 0) : null,
						xpEarned: paid ? 15 : 0,
					};
				}),
			)
			.onConflictDoNothing();
	}

	const existingTx = await db.select().from(treasuryTransactions);
	if (existingTx.length === 0) {
		const incomeTxRows = await db
			.insert(treasuryTransactions)
			.values([
				{
					type: 'income',
					amount: 55_000,
					category: TREASURY_DUES_CATEGORY,
					description: 'Setoran kas mingguan pekan 1 Desember 2026',
					userId: null,
					transactionDate: shiftDateString(today, -21),
					recordedBy: admin.id,
				},
				{
					type: 'income',
					amount: 55_000,
					category: TREASURY_DUES_CATEGORY,
					description: 'Setoran kas mingguan pekan 2 Desember 2026',
					userId: null,
					transactionDate: shiftDateString(today, -14),
					recordedBy: admin.id,
				},
				{
					type: 'income',
					amount: 55_000,
					category: TREASURY_DUES_CATEGORY,
					description: 'Setoran kas mingguan pekan 3 Desember 2026',
					userId: null,
					transactionDate: shiftDateString(today, -7),
					recordedBy: admin.id,
				},
				{
					type: 'income',
					amount: 50_000,
					category: 'Donasi',
					description: 'Sisa anggaran dekorasi kelas dari wali kelas',
					userId: teacher.id,
					transactionDate: shiftDateString(today, -10),
					recordedBy: admin.id,
				},
				{
					type: 'expense',
					amount: 32_000,
					category: 'ATK Kelas',
					description: 'Pembelian spidol whiteboard 4 pcs & penghapus',
					userId: null,
					transactionDate: shiftDateString(today, -12),
					recordedBy: admin.id,
				},
				{
					type: 'expense',
					amount: 45_000,
					category: 'Perlengkapan Lab',
					description: 'Kabel LAN patch cord & konektor RJ45 cadangan',
					userId: null,
					transactionDate: shiftDateString(today, -6),
					recordedBy: admin.id,
				},
				{
					type: 'expense',
					amount: 38_000,
					category: 'Konsumsi',
					description: 'Air mineral & snack rapat persiapan Class Meeting',
					userId: null,
					transactionDate: shiftDateString(today, -3),
					recordedBy: admin.id,
				},
			])
			.returning();

		// Allocate one sample due to the first income transaction
		const paidDues = await db
			.select()
			.from(treasuryDues)
			.where(eq(treasuryDues.status, 'paid'));
		const firstIncomeTx = incomeTxRows[0];
		if (firstIncomeTx && paidDues.length > 0) {
			await db
				.insert(treasuryDueAllocations)
				.values(
					paidDues.slice(0, 5).map((due) => ({
						transactionId: firstIncomeTx.id,
						dueId: due.id,
						amount: 5_000,
					})),
				)
				.onConflictDoNothing();
		}
	}

	const currentWeek = getIsoWeek(today);
	await db
		.insert(treasuryWeekOverrides)
		.values({
			periodYear: currentWeek.year,
			periodWeek: currentWeek.week,
			kasDate: shiftDateString(today, -1),
			reason:
				'Dimajukan ke Kamis karena Jumat bertepatan hari libur akhir tahun.',
			updatedBy: admin.id,
		})
		.onConflictDoNothing();

	// 11. Activities & Bazaar Orders
	await db
		.insert(activities)
		.values([
			{
				slug: BAZAAR_ACTIVITY_SLUG,
				name: 'Bazaar Kewirausahaan XI RPL',
				status: 'active',
				createdBy: admin.id,
			},
			{
				slug: 'class-meeting-2026',
				name: 'Class Meeting Semester Ganjil',
				status: 'active',
				createdBy: teacher.id,
			},
		])
		.onConflictDoNothing();

	const [bazaarActivity] = await db
		.select()
		.from(activities)
		.where(eq(activities.slug, BAZAAR_ACTIVITY_SLUG));

	if (bazaarActivity) {
		const existingOrders = await db.select().from(bazaarOrders);
		if (existingOrders.length === 0) {
			await db.insert(bazaarOrders).values([
				{
					activityId: bazaarActivity.id,
					buyerName: 'Raka XII RPL',
					sellerName: 'Budi Santoso',
					foodQty: 2,
					drinkQty: 2,
					foodFlavors: ['pedas', 'balado'],
					price: 4 * BAZAAR_UNIT_PRICE,
					location: 'Kantin Depan',
					notes: 'Es teh manis sedikit es',
					done: true,
					recordedBy: admin.id,
				},
				{
					activityId: bazaarActivity.id,
					buyerName: 'Intan X TKJ 1',
					sellerName: 'Siti Rahmawati',
					foodQty: 3,
					drinkQty: 1,
					foodFlavors: ['original', 'manis', 'balado'],
					price: 4 * BAZAAR_UNIT_PRICE,
					location: 'Booth XI RPL',
					notes: null,
					done: true,
					recordedBy: admin.id,
				},
				{
					activityId: bazaarActivity.id,
					buyerName: 'Bu Rina Marlina',
					sellerName: 'Nadia Putri',
					foodQty: 4,
					drinkQty: 4,
					foodFlavors: ['original', 'original', 'balado', 'manis'],
					price: 8 * BAZAAR_UNIT_PRICE,
					location: 'Ruang Guru',
					notes: 'Antar pas istirahat pertama',
					done: true,
					recordedBy: admin.id,
				},
				{
					activityId: bazaarActivity.id,
					buyerName: 'Galih XI MM 2',
					sellerName: 'Rizky Pratama',
					foodQty: 2,
					drinkQty: 0,
					foodFlavors: ['pedas', 'pedas'],
					price: 2 * BAZAAR_UNIT_PRICE,
					location: 'Booth XI RPL',
					notes: 'Level pedas ekstra',
					done: false,
					recordedBy: admin.id,
				},
				{
					activityId: bazaarActivity.id,
					buyerName: 'Laras X DKV',
					sellerName: 'Ayu Lestari',
					foodQty: 1,
					drinkQty: 2,
					foodFlavors: ['manis'],
					price: 3 * BAZAAR_UNIT_PRICE,
					location: 'Koridor Gedung B',
					notes: 'Bungkus terpisah',
					done: false,
					recordedBy: admin.id,
				},
				{
					activityId: bazaarActivity.id,
					buyerName: 'Kevin XI SIJA',
					sellerName: 'Dimas Wijaya',
					foodQty: 3,
					drinkQty: 3,
					foodFlavors: ['balado', 'original', 'pedas'],
					price: 6 * BAZAAR_UNIT_PRICE,
					location: 'Lab Jaringan',
					notes: null,
					done: true,
					recordedBy: admin.id,
				},
			]);
		}
	}

	// 12. Albums (without fake missing media object keys)
	const existingAlbums = await db.select().from(albums);
	if (existingAlbums.length === 0) {
		await db.insert(albums).values([
			{
				title: 'Praktikum Lab RPL Semester Ganjil',
				description:
					'Dokumentasi kegiatan ngoding, setup server lokal, dan code review bersama di Lab RPL 1.',
				coverKey: null,
				createdBy: teacher.id,
			},
			{
				title: 'Bazaar Kewirausahaan XI RPL',
				description:
					'Momen serunya jualan produk makanan dan minuman karya siswa saat pekan kewirausahaan.',
				coverKey: null,
				createdBy: admin.id,
			},
			{
				title: 'Class Meeting & Kebersamaan',
				description:
					'Keseruan lomba futsal, web design, dan foto bersama seluruh anggota kelas XI RPL.',
				coverKey: null,
				createdBy: student.id,
			},
		]);
	}

	// 13. Gamification: events, stats, decorations, badges, achievements, quests, xpLogs, leaderboards
	const existingEvents = await db.select().from(events);
	if (existingEvents.length === 0) {
		await db.insert(events).values([
			{
				name: 'Bonus Akhir Semester — 1.5x XP Jurnal',
				description:
					'Raih poin bonus 1.5x untuk setiap pengisian jurnal harian selama pekan penutupan semester.',
				multiplier: '1.50',
				targetModule: 'journal',
				startsAt: wibTimestamp(shiftDateString(today, -3), 0, 0),
				endsAt: wibTimestamp(shiftDateString(today, 5), 23, 59),
				createdBy: admin.id,
			},
			{
				name: 'Pekan Disiplin Pagi',
				description:
					'Check-in tepat waktu sebelum pukul 07:00 WIB untuk bonus XP kehadiran.',
				multiplier: '1.25',
				targetModule: 'checkin',
				startsAt: wibTimestamp(shiftDateString(today, 6), 0, 0),
				endsAt: wibTimestamp(shiftDateString(today, 12), 23, 59),
				createdBy: teacher.id,
			},
			{
				name: 'Sprint Tugas November',
				description: 'Event selesai: 2x XP untuk pengumpulan tugas lebih awal.',
				multiplier: '2.00',
				targetModule: 'assignment',
				startsAt: wibTimestamp(shiftDateString(today, -35), 0, 0),
				endsAt: wibTimestamp(shiftDateString(today, -28), 23, 59),
				createdBy: teacher.id,
			},
		]);
	}

	await db
		.insert(userStats)
		.values(
			activeParticipants.map((u, idx) => ({
				userId: u.id,
				onTimeCheckins: Math.max(4, 18 - idx),
				freezeUsedCount: idx % 3,
				totalJournalPoints: Math.max(320, 1400 - idx * 95),
				perfectJournalDays: Math.max(1, 7 - Math.floor(idx / 2)),
				fullCoreWorshipDays: Math.max(2, 10 - idx),
				extraSunnahCount: Math.max(1, 12 - idx),
				verifiedWorkouts: Math.max(2, 9 - Math.floor(idx / 2)),
				totalStudyMinutes: Math.max(180, 960 - idx * 60),
				completedAssignments: Math.max(3, 12 - idx),
				earlyAssignments: Math.max(1, 6 - Math.floor(idx / 2)),
				paidDuesCount: Math.max(2, 8 - Math.floor(idx / 2)),
				onTimeDuesCount: Math.max(2, 7 - Math.floor(idx / 2)),
				recordedTxCount: u.username === 'admin' ? 12 : idx === 4 ? 22 : 0,
				completedChecklistsBeforeH0: Math.max(1, 6 - Math.floor(idx / 2)),
				completedQuestsCount: Math.max(2, 14 - idx),
			})),
		)
		.onConflictDoNothing();

	// Decorations (respect one-equipped-per-type partial unique index)
	const decorationSeed = [
		{
			userId: admin.id,
			decorationSlug: 'frame-dawn',
			decorationType: 'frame' as const,
			isEquipped: true,
		},
		{
			userId: admin.id,
			decorationSlug: 'banner-code',
			decorationType: 'banner' as const,
			isEquipped: true,
		},
		{
			userId: admin.id,
			decorationSlug: 'title-unstoppable',
			decorationType: 'title' as const,
			isEquipped: true,
		},
		{
			userId: admin.id,
			decorationSlug: 'color-emerald',
			decorationType: 'color' as const,
			isEquipped: true,
		},
		{
			userId: admin.id,
			decorationSlug: 'frame-flame',
			decorationType: 'frame' as const,
			isEquipped: false,
		},
		{
			userId: student.id,
			decorationSlug: 'frame-dawn',
			decorationType: 'frame' as const,
			isEquipped: true,
		},
		{
			userId: student.id,
			decorationSlug: 'color-amber',
			decorationType: 'color' as const,
			isEquipped: true,
		},
		{
			userId: byUsername.get('budi')?.id ?? student.id,
			decorationSlug: 'frame-aurora',
			decorationType: 'frame' as const,
			isEquipped: true,
		},
		{
			userId: byUsername.get('budi')?.id ?? student.id,
			decorationSlug: 'banner-runner',
			decorationType: 'banner' as const,
			isEquipped: true,
		},
		{
			userId: byUsername.get('siti')?.id ?? student.id,
			decorationSlug: 'color-rose',
			decorationType: 'color' as const,
			isEquipped: true,
		},
	];
	await db.insert(userDecorations).values(decorationSeed).onConflictDoNothing();

	// Badges (permanent + monthly)
	const badgeSeed = [
		{ userId: admin.id, badgeSlug: 'early-bird', periodMonth: null },
		{ userId: admin.id, badgeSlug: 'no-skip-day', periodMonth: null },
		{ userId: admin.id, badgeSlug: 'anti-ketinggalan', periodMonth: null },
		{ userId: admin.id, badgeSlug: 'pejuang-bazar', periodMonth: null },
		{ userId: student.id, badgeSlug: 'early-bird', periodMonth: null },
		{ userId: student.id, badgeSlug: 'pejuang-bazar', periodMonth: null },
		{
			userId: byUsername.get('budi')?.id ?? student.id,
			badgeSlug: 'wong-jago',
			periodMonth: '2026-11',
		},
		{
			userId: byUsername.get('budi')?.id ?? student.id,
			badgeSlug: 'early-bird',
			periodMonth: null,
		},
		{
			userId: byUsername.get('nadia')?.id ?? student.id,
			badgeSlug: 'bendahara-paling-sabar',
			periodMonth: null,
		},
		{
			userId: byUsername.get('siti')?.id ?? student.id,
			badgeSlug: 'no-skip-day',
			periodMonth: null,
		},
	];
	await db.insert(userBadges).values(badgeSeed).onConflictDoNothing();

	// Achievements
	const achievementSeed = [
		{
			userId: admin.id,
			achievementSlug: 'penjaga-pagi-bronze',
			progress: 10,
			unlockedAt: now,
		},
		{
			userId: admin.id,
			achievementSlug: 'unstoppable-bronze',
			progress: 7,
			unlockedAt: now,
		},
		{
			userId: admin.id,
			achievementSlug: 'maraton-kebiasaan-bronze',
			progress: 500,
			unlockedAt: now,
		},
		{
			userId: admin.id,
			achievementSlug: 'penakluk-tugas-bronze',
			progress: 10,
			unlockedAt: now,
		},
		{
			userId: admin.id,
			achievementSlug: 'warga-taat-kas-bronze',
			progress: 4,
			unlockedAt: now,
		},
		{
			userId: admin.id,
			achievementSlug: 'rasa-punya-identitas-bronze',
			progress: 4,
			unlockedAt: now,
		},
		{
			userId: student.id,
			achievementSlug: 'penjaga-pagi-bronze',
			progress: 10,
			unlockedAt: now,
		},
		{
			userId: student.id,
			achievementSlug: 'maraton-kebiasaan-bronze',
			progress: 380,
			unlockedAt: null,
		},
	];
	await db
		.insert(userAchievements)
		.values(achievementSeed)
		.onConflictDoNothing();

	// Active & completed quests for today
	const tomorrowEnd = wibTimestamp(shiftDateString(today, 1), 23, 59);
	await db
		.insert(userQuests)
		.values([
			{
				userId: admin.id,
				questSlug: 'eksplorasi-sunnah',
				assignedDate: today,
				expiresAt: tomorrowEnd,
				progress: 1,
				status: 'completed',
				completedAt: now,
			},
			{
				userId: admin.id,
				questSlug: 'kejar-bonus-event',
				assignedDate: today,
				expiresAt: tomorrowEnd,
				progress: 85,
				status: 'active',
				completedAt: null,
			},
			{
				userId: student.id,
				questSlug: 'eksplorasi-sunnah',
				assignedDate: today,
				expiresAt: tomorrowEnd,
				progress: 0,
				status: 'active',
				completedAt: null,
			},
			{
				userId: student.id,
				questSlug: 'kejar-deadline',
				assignedDate: today,
				expiresAt: tomorrowEnd,
				progress: 1,
				status: 'completed',
				completedAt: now,
			},
		])
		.onConflictDoNothing();

	// XP logs
	const existingLogs = await db
		.select({ count: sql<number>`count(*)::int` })
		.from(xpLogs);
	if ((existingLogs[0]?.count ?? 0) < 10) {
		await db.insert(xpLogs).values([
			{
				userId: admin.id,
				sourceType: 'checkin',
				amount: 15,
				description: 'Check-in pagi tepat waktu',
				createdAt: wibTimestamp(today, 6, 35),
			},
			{
				userId: admin.id,
				sourceType: 'journal',
				amount: 45,
				description: 'Jurnal harian lengkap (1.5x event bonus)',
				createdAt: wibTimestamp(shiftDateString(today, -1), 20, 15),
			},
			{
				userId: admin.id,
				sourceType: 'assignment',
				amount: 35,
				description: 'Menyelesaikan tugas lebih awal dari deadline',
				createdAt: wibTimestamp(shiftDateString(today, -2), 18, 40),
			},
			{
				userId: admin.id,
				sourceType: 'quest',
				amount: 30,
				description: 'Misi harian selesai: Eksplorasi Sunnah',
				createdAt: wibTimestamp(today, 14, 10),
			},
			{
				userId: student.id,
				sourceType: 'checkin',
				amount: 15,
				description: 'Check-in pagi tepat waktu',
				createdAt: wibTimestamp(today, 6, 28),
			},
			{
				userId: student.id,
				sourceType: 'journal',
				amount: 40,
				description: 'Jurnal harian lengkap',
				createdAt: wibTimestamp(shiftDateString(today, -1), 21, 5),
			},
			{
				userId: student.id,
				sourceType: 'treasury',
				amount: 15,
				description: 'Pembayaran kas mingguan tepat waktu',
				createdAt: wibTimestamp(shiftDateString(today, -7), 10, 0),
			},
		]);
	}

	// Leaderboard snapshots for previous month (2026-11)
	const sortedByXp = [...activeParticipants].sort((a, b) => b.xp - a.xp);
	const sortedByStreak = [...activeParticipants].sort(
		(a, b) => b.streakCount - a.streakCount,
	);
	const prevMonth = '2026-11';
	const snapshotRows = [
		...sortedByXp.map((u, idx) => ({
			periodMonth: prevMonth,
			category: 'xp' as const,
			userId: u.id,
			score: Math.max(100, u.xp - 120),
			tieBreakerTs: now,
			rank: idx + 1,
		})),
		...sortedByXp.map((u, idx) => ({
			periodMonth: prevMonth,
			category: 'assignments' as const,
			userId: u.id,
			score: Math.max(1, 10 - idx),
			tieBreakerTs: now,
			rank: idx + 1,
		})),
		...sortedByXp.map((u, idx) => ({
			periodMonth: prevMonth,
			category: 'journal' as const,
			userId: u.id,
			score: Math.max(200, 1200 - idx * 80),
			tieBreakerTs: now,
			rank: idx + 1,
		})),
		...sortedByStreak.map((u, idx) => ({
			periodMonth: prevMonth,
			category: 'streaks' as const,
			userId: u.id,
			score: Math.max(1, u.streakCount),
			tieBreakerTs: now,
			rank: idx + 1,
		})),
	];
	await db
		.insert(leaderboardSnapshots)
		.values(snapshotRows)
		.onConflictDoNothing();

	// 14. Notifications
	const existingNotifications = await db
		.select({ count: sql<number>`count(*)::int` })
		.from(notifications);
	if ((existingNotifications[0]?.count ?? 0) < 8) {
		await db.insert(notifications).values([
			{
				userId: admin.id,
				type: 'announcement',
				title: 'Pengumuman Baru: Persiapan Class Meeting',
				body: 'Konfirmasi daftar tim dan perlengkapan sebelum hari Senin.',
				data: {},
				readAt: null,
			},
			{
				userId: admin.id,
				type: 'badge_awarded',
				title: 'Badge Baru Diraih!',
				body: 'Selamat! Kamu mendapatkan badge Early Bird.',
				data: { badgeSlug: 'early-bird' },
				readAt: null,
			},
			{
				userId: admin.id,
				type: 'journal_reminder',
				title: 'Jangan Lupa Jurnal Harian',
				body: 'Event 1.5x XP sedang aktif! Lengkapi jurnalmu malam ini.',
				data: {},
				readAt: wibTimestamp(shiftDateString(today, -1), 21, 15),
			},
			{
				userId: student.id,
				type: 'announcement',
				title: 'Pengumuman Baru: Uji Kompetensi Praktik',
				body: 'Pastikan repository GitHub dan database lokal sudah siap.',
				data: {},
				readAt: null,
			},
			{
				userId: student.id,
				type: 'badge_awarded',
				title: 'Badge Baru Diraih!',
				body: 'Selamat! Kamu mendapatkan badge Pejuang Bazar.',
				data: { badgeSlug: 'pejuang-bazar' },
				readAt: null,
			},
			{
				userId: teacher.id,
				type: 'announcement_reminder',
				title: 'Pengingat RSVP Class Meeting',
				body: '9 siswa telah mengonfirmasi kehadiran untuk acara Class Meeting.',
				data: {},
				readAt: null,
			},
		]);
	}

	console.log(
		`Seeded demo data successfully for ${allUsers.length} users (today=${today}).`,
	);
}

if (import.meta.main) {
	await seedDemo();
	process.exit(0);
}
