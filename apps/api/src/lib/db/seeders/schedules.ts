import { db } from '#lib/db/index';
import {
	dutySchedules,
	lessonSchedules,
	scheduleSlots,
} from '#lib/db/schema/schedules';
import type { User } from '#lib/db/types';

type Weekday = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday';

interface SlotTemplate {
	slotType: 'lesson' | 'break' | 'activity';
	periodNumber: number | null;
	label: string;
	startTime: string;
	endTime: string;
	note?: string;
}

const TUESDAY_THURSDAY_SLOTS: readonly SlotTemplate[] = [
	{
		slotType: 'lesson',
		periodNumber: 1,
		label: 'Jam ke-1',
		startTime: '07:00',
		endTime: '07:40',
	},
	{
		slotType: 'lesson',
		periodNumber: 2,
		label: 'Jam ke-2',
		startTime: '07:40',
		endTime: '08:20',
	},
	{
		slotType: 'lesson',
		periodNumber: 3,
		label: 'Jam ke-3',
		startTime: '08:20',
		endTime: '09:00',
	},
	{
		slotType: 'break',
		periodNumber: null,
		label: 'Istirahat 1',
		startTime: '09:00',
		endTime: '09:30',
	},
	{
		slotType: 'lesson',
		periodNumber: 4,
		label: 'Jam ke-4',
		startTime: '09:30',
		endTime: '10:10',
	},
	{
		slotType: 'lesson',
		periodNumber: 5,
		label: 'Jam ke-5',
		startTime: '10:10',
		endTime: '10:50',
	},
	{
		slotType: 'lesson',
		periodNumber: 6,
		label: 'Jam ke-6',
		startTime: '10:50',
		endTime: '11:30',
		note: 'Distribusi MBG',
	},
	{
		slotType: 'break',
		periodNumber: null,
		label: 'Istirahat 2',
		startTime: '11:30',
		endTime: '12:30',
		note: 'ISOMA',
	},
	{
		slotType: 'lesson',
		periodNumber: 7,
		label: 'Jam ke-7',
		startTime: '12:30',
		endTime: '13:05',
	},
	{
		slotType: 'lesson',
		periodNumber: 8,
		label: 'Jam ke-8',
		startTime: '13:05',
		endTime: '13:40',
	},
	{
		slotType: 'lesson',
		periodNumber: 9,
		label: 'Jam ke-9',
		startTime: '13:40',
		endTime: '14:15',
	},
	{
		slotType: 'lesson',
		periodNumber: 10,
		label: 'Jam ke-10',
		startTime: '14:15',
		endTime: '14:50',
	},
	{
		slotType: 'lesson',
		periodNumber: 11,
		label: 'Jam ke-11',
		startTime: '14:50',
		endTime: '15:25',
	},
	{
		slotType: 'activity',
		periodNumber: null,
		label: 'Kebersihan & Kerapian Kelas',
		startTime: '15:25',
		endTime: '15:30',
	},
];

const SLOTS_BY_DAY: Record<Weekday, readonly SlotTemplate[]> = {
	monday: [
		{
			slotType: 'activity',
			periodNumber: null,
			label: 'Upacara / Apel Umum',
			startTime: '07:00',
			endTime: '07:40',
		},
		{
			slotType: 'lesson',
			periodNumber: 1,
			label: 'Jam ke-1',
			startTime: '07:40',
			endTime: '08:20',
		},
		{
			slotType: 'lesson',
			periodNumber: 2,
			label: 'Jam ke-2',
			startTime: '08:20',
			endTime: '09:00',
		},
		{
			slotType: 'break',
			periodNumber: null,
			label: 'Istirahat 1',
			startTime: '09:00',
			endTime: '09:30',
		},
		{
			slotType: 'lesson',
			periodNumber: 3,
			label: 'Jam ke-3',
			startTime: '09:30',
			endTime: '10:10',
		},
		{
			slotType: 'lesson',
			periodNumber: 4,
			label: 'Jam ke-4',
			startTime: '10:10',
			endTime: '10:50',
		},
		{
			slotType: 'lesson',
			periodNumber: 5,
			label: 'Jam ke-5',
			startTime: '10:50',
			endTime: '11:30',
			note: 'Distribusi MBG',
		},
		{
			slotType: 'break',
			periodNumber: null,
			label: 'Istirahat 2',
			startTime: '11:30',
			endTime: '12:30',
			note: 'ISOMA',
		},
		{
			slotType: 'lesson',
			periodNumber: 6,
			label: 'Jam ke-6',
			startTime: '12:30',
			endTime: '13:05',
		},
		{
			slotType: 'lesson',
			periodNumber: 7,
			label: 'Jam ke-7',
			startTime: '13:05',
			endTime: '13:40',
		},
		{
			slotType: 'lesson',
			periodNumber: 8,
			label: 'Jam ke-8',
			startTime: '13:40',
			endTime: '14:15',
		},
		{
			slotType: 'lesson',
			periodNumber: 9,
			label: 'Jam ke-9',
			startTime: '14:15',
			endTime: '14:50',
		},
		{
			slotType: 'lesson',
			periodNumber: 10,
			label: 'Jam ke-10',
			startTime: '14:50',
			endTime: '15:25',
		},
		{
			slotType: 'activity',
			periodNumber: null,
			label: 'Kebersihan & Kerapian Kelas',
			startTime: '15:25',
			endTime: '15:30',
		},
	],
	tuesday: TUESDAY_THURSDAY_SLOTS,
	wednesday: [
		{
			slotType: 'activity',
			periodNumber: null,
			label: 'Apel GTK',
			startTime: '07:00',
			endTime: '07:15',
		},
		{
			slotType: 'lesson',
			periodNumber: 1,
			label: 'Jam ke-1',
			startTime: '07:15',
			endTime: '07:50',
		},
		{
			slotType: 'lesson',
			periodNumber: 2,
			label: 'Jam ke-2',
			startTime: '07:50',
			endTime: '08:25',
		},
		{
			slotType: 'lesson',
			periodNumber: 3,
			label: 'Jam ke-3',
			startTime: '08:25',
			endTime: '09:00',
		},
		{
			slotType: 'break',
			periodNumber: null,
			label: 'Istirahat 1',
			startTime: '09:00',
			endTime: '09:30',
		},
		{
			slotType: 'lesson',
			periodNumber: 4,
			label: 'Jam ke-4',
			startTime: '09:30',
			endTime: '10:10',
		},
		{
			slotType: 'lesson',
			periodNumber: 5,
			label: 'Jam ke-5',
			startTime: '10:10',
			endTime: '10:50',
		},
		{
			slotType: 'lesson',
			periodNumber: 6,
			label: 'Jam ke-6',
			startTime: '10:50',
			endTime: '11:30',
			note: 'Distribusi MBG',
		},
		{
			slotType: 'break',
			periodNumber: null,
			label: 'Istirahat 2',
			startTime: '11:30',
			endTime: '12:30',
			note: 'ISOMA',
		},
		{
			slotType: 'lesson',
			periodNumber: 7,
			label: 'Jam ke-7',
			startTime: '12:30',
			endTime: '13:05',
		},
		{
			slotType: 'lesson',
			periodNumber: 8,
			label: 'Jam ke-8',
			startTime: '13:05',
			endTime: '13:40',
		},
		{
			slotType: 'lesson',
			periodNumber: 9,
			label: 'Jam ke-9',
			startTime: '13:40',
			endTime: '14:15',
		},
		{
			slotType: 'lesson',
			periodNumber: 10,
			label: 'Jam ke-10',
			startTime: '14:15',
			endTime: '14:50',
		},
		{
			slotType: 'lesson',
			periodNumber: 11,
			label: 'Jam ke-11',
			startTime: '14:50',
			endTime: '15:25',
		},
		{
			slotType: 'activity',
			periodNumber: null,
			label: 'Kebersihan & Kerapian Kelas',
			startTime: '15:25',
			endTime: '15:30',
		},
	],
	thursday: TUESDAY_THURSDAY_SLOTS,
	friday: [
		{
			slotType: 'activity',
			periodNumber: null,
			label: 'Senam / Perwalian / Religi / Literasi / Kebersihan',
			startTime: '07:00',
			endTime: '07:45',
			note: 'Khusus Jalan sehat: Jam ke-1 Hilang',
		},
		{
			slotType: 'lesson',
			periodNumber: 1,
			label: 'Jam ke-1',
			startTime: '07:45',
			endTime: '08:25',
		},
		{
			slotType: 'lesson',
			periodNumber: 2,
			label: 'Jam ke-2',
			startTime: '08:25',
			endTime: '09:05',
		},
		{
			slotType: 'break',
			periodNumber: null,
			label: 'Istirahat 1',
			startTime: '09:05',
			endTime: '09:25',
		},
		{
			slotType: 'lesson',
			periodNumber: 3,
			label: 'Jam ke-3',
			startTime: '09:25',
			endTime: '10:05',
		},
		{
			slotType: 'lesson',
			periodNumber: 4,
			label: 'Jam ke-4',
			startTime: '10:05',
			endTime: '10:45',
		},
		{
			slotType: 'lesson',
			periodNumber: 5,
			label: 'Jam ke-5',
			startTime: '10:45',
			endTime: '11:15',
			note: 'Distribusi MBG',
		},
		{
			slotType: 'break',
			periodNumber: null,
			label: 'Istirahat 2',
			startTime: '11:15',
			endTime: '12:30',
			note: 'ISOMA',
		},
		{
			slotType: 'lesson',
			periodNumber: 6,
			label: 'Jam ke-6',
			startTime: '12:30',
			endTime: '13:15',
		},
		{
			slotType: 'lesson',
			periodNumber: 7,
			label: 'Jam ke-7',
			startTime: '13:15',
			endTime: '13:55',
		},
		{
			slotType: 'activity',
			periodNumber: null,
			label: 'Kebersihan & Kerapian Kelas',
			startTime: '13:55',
			endTime: '14:00',
		},
	],
};

const LESSON_ROWS: ReadonlyArray<{
	day: Weekday;
	startPeriod: number;
	endPeriod: number;
	subject: string;
	color: string;
	teacherUsername: string;
	room: string;
}> = [
	// Senin
	{
		day: 'monday',
		startPeriod: 1,
		endPeriod: 2,
		subject: 'Bahasa Inggris',
		color: '#ff9966',
		teacherUsername: 'yulirahayu',
		room: 'R 1',
	},
	{
		day: 'monday',
		startPeriod: 3,
		endPeriod: 5,
		subject: 'PABP',
		color: '#f58bea',
		teacherUsername: 'laely',
		room: 'R 1',
	},
	{
		day: 'monday',
		startPeriod: 6,
		endPeriod: 10,
		subject: 'KIK',
		color: '#f8bb99',
		teacherUsername: 'yunida',
		room: 'R 1',
	},

	// Selasa
	{
		day: 'tuesday',
		startPeriod: 1,
		endPeriod: 5,
		subject: 'RPL-PTGM',
		color: '#91ff60',
		teacherUsername: 'alfian',
		room: 'Lab RPL',
	},
	{
		day: 'tuesday',
		startPeriod: 6,
		endPeriod: 9,
		subject: 'RPL-PTGM',
		color: '#91ff60',
		teacherUsername: 'alfian',
		room: 'Lab RPL',
	},
	{
		day: 'tuesday',
		startPeriod: 10,
		endPeriod: 11,
		subject: 'Mapel Pilihan Desain Grafis',
		color: '#c9e3f0',
		teacherUsername: 'sigitpurnomo',
		room: 'Lab RPL',
	},

	// Rabu
	{
		day: 'wednesday',
		startPeriod: 1,
		endPeriod: 3,
		subject: 'RPL-PTGM',
		color: '#91ff60',
		teacherUsername: 'alfian',
		room: 'Lab RPL',
	},
	{
		day: 'wednesday',
		startPeriod: 4,
		endPeriod: 9,
		subject: 'RPL-PWeb',
		color: '#ad8bea',
		teacherUsername: 'abduladjis',
		room: 'Lab RPL',
	},
	{
		day: 'wednesday',
		startPeriod: 10,
		endPeriod: 11,
		subject: 'Mapel Pilihan Bahasa Jepang',
		color: '#ffffbf',
		teacherUsername: 'santi',
		room: 'Lab RPL',
	},

	// Kamis
	{
		day: 'thursday',
		startPeriod: 1,
		endPeriod: 3,
		subject: 'Bhs Indonesia',
		color: '#0bb7e8',
		teacherUsername: 'chanifahulfah',
		room: 'R 1',
	},
	{
		day: 'thursday',
		startPeriod: 4,
		endPeriod: 5,
		subject: 'Sejarah',
		color: '#743700',
		teacherUsername: 'solekha',
		room: 'R 1',
	},
	{
		day: 'thursday',
		startPeriod: 6,
		endPeriod: 7,
		subject: 'Pendidikan Pancasila',
		color: '#58b2df',
		teacherUsername: 'mariaulfa',
		room: 'R 1',
	},
	{
		day: 'thursday',
		startPeriod: 8,
		endPeriod: 9,
		subject: 'Bahasa Inggris',
		color: '#ff9966',
		teacherUsername: 'yulirahayu',
		room: 'R 1',
	},
	{
		day: 'thursday',
		startPeriod: 10,
		endPeriod: 11,
		subject: 'Bahasa Jawa',
		color: '#98ef8d',
		teacherUsername: 'suharti',
		room: 'R 1',
	},

	// Jumat
	{
		day: 'friday',
		startPeriod: 1,
		endPeriod: 2,
		subject: 'Pend. Jasmani Olahraga Kesehatan',
		color: '#c89bea',
		teacherUsername: 'anggaraindra',
		room: 'R 1',
	},
	{
		day: 'friday',
		startPeriod: 3,
		endPeriod: 5,
		subject: 'Matematika',
		color: '#a83539',
		teacherUsername: 'nuranisanikaismawati',
		room: 'R 1',
	},
	{
		day: 'friday',
		startPeriod: 6,
		endPeriod: 7,
		subject: 'Bimbingan Konseling',
		color: '#ffff00',
		teacherUsername: 'yenisri',
		room: 'R 1',
	},
];

const DUTY_BY_DAY: Record<Weekday, readonly string[]> = {
	monday: [
		'siti', // Fatimah
		'akmal', // Akmal
		'talita', // Talita
		'agustina', // Aulia
		'nafakhatul', // Nafa
		'rizka', // Rizka
		'fadhil', // Fadhil
		'viko', // Viko
	],
	tuesday: [
		'bambang', // Bambang
		'umi', // Dila
		'azalia', // Syifa
		'iqbal', // Iqbal
		'anggraeni', // Dwi
		'intan', // Intan
		'gading', // Gading
	],
	wednesday: [
		'khoirina', // Leny
		'aryshaputra', // Roichan
		'bunga', // Bunga
		'akbar', // Noval
		'septiani', // Tyas
		'dwiputra', // Arya
		'nazarani', // Nadia
	],
	thursday: [
		'fernanda', // Nanda
		'khansaa', // Khansa
		'afriani', // Ani
		'salsabila', // Salwa
		'fajri', // Fajri
		'nikmah', // Nikmah
		'tivano', // Tivano
	],
	friday: [
		'arfa', // Adit
		'fayakun', // Fayakun
		'sakha', // Sakha
		'natasya', // Natasya
		'yunita', // Yunita
		'sukasih', // Vina
		'raya', // Raya
	],
};

/**
 * Seeds official SMKN 1 Kandeman XI RPL schedule slots, lesson schedules, and duty schedules.
 * Used in both development and production.
 */
export async function seedSchedules(allUsers: User[] = []) {
	if (!process.env.DATABASE_URL) {
		throw new Error('DATABASE_URL is not configured.');
	}

	const admin = allUsers.find((u) => u.role === 'admin') ?? allUsers[0] ?? null;
	const updatedBy = admin?.id ?? null;

	const existingSlots = await db.query.scheduleSlots.findMany({
		columns: { id: true },
	});
	if (existingSlots.length === 0) {
		const slotRows: Array<typeof scheduleSlots.$inferInsert> = (
			Object.entries(SLOTS_BY_DAY) as Array<[Weekday, readonly SlotTemplate[]]>
		).flatMap(([day, slots]) =>
			slots.map((slot, index) => ({
				day,
				slotType: slot.slotType,
				periodNumber: slot.periodNumber,
				label: slot.label,
				startTime: slot.startTime,
				endTime: slot.endTime,
				note: slot.note ?? null,
				sortOrder: index,
				updatedBy,
			})),
		);
		await db.insert(scheduleSlots).values(slotRows);
		console.log(`Seeded ${slotRows.length} schedule_slots.`);
	} else {
		console.log('Skipped schedule_slots (already seeded).');
	}

	const existingLessons = await db.query.lessonSchedules.findMany({
		columns: { id: true },
	});
	const userIdByUsername = new Map(allUsers.map((u) => [u.username, u.id]));
	if (existingLessons.length === 0) {
		const rows: Array<typeof lessonSchedules.$inferInsert> = LESSON_ROWS.map(
			({ teacherUsername, ...row }) => ({
				...row,
				teacherId: userIdByUsername.get(teacherUsername) ?? null,
				updatedBy,
			}),
		);
		await db.insert(lessonSchedules).values(rows);
		console.log(`Seeded ${rows.length} lesson_schedules.`);
	} else {
		console.log('Skipped lesson_schedules (already seeded).');
	}

	const existingDuties = await db.query.dutySchedules.findMany({
		columns: { id: true },
	});
	if (existingDuties.length === 0) {
		const dutyRows: Array<typeof dutySchedules.$inferInsert> = (
			Object.entries(DUTY_BY_DAY) as Array<[Weekday, readonly string[]]>
		).flatMap(([day, usernames]) =>
			usernames.flatMap((username) => {
				const userId = userIdByUsername.get(username);
				if (!userId) return [];
				return [
					{
						day,
						userId,
						notes: null,
						updatedBy,
					},
				];
			}),
		);
		if (dutyRows.length > 0) {
			await db.insert(dutySchedules).values(dutyRows).onConflictDoNothing();
		}
		console.log(`Seeded ${dutyRows.length} duty_schedules.`);
	} else {
		console.log('Skipped duty_schedules (already seeded).');
	}
}

if (import.meta.main) {
	await seedSchedules();
	process.exit(0);
}
