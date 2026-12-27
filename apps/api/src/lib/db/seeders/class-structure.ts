import { db } from '../index';
import { classPositions, userPermissions, userSettings } from '../schema/auth';
import { DEFAULT_USER_SETTINGS } from '../../constants';
import type { User } from '../types';

/**
 * Seeds class organization positions, role overrides, and default user settings.
 * Idempotent: skips when class_positions already exist, and uses onConflictDoNothing for unique tables.
 */
export async function seedClassStructure(allUsers: User[]) {
	const existingPositions = await db.query.classPositions.findMany({
		columns: { id: true },
	});

	const students = allUsers.filter((u) => u.role === 'student');
	const teachers = allUsers.filter((u) => u.role === 'teacher');

	const byUsername = (username: string) =>
		allUsers.find((u) => u.username === username)?.id ?? null;

	if (existingPositions.length === 0 && students.length >= 6) {
		const [waliKelas] = await db
			.insert(classPositions)
			.values({
				title: 'Wali Kelas',
				userId: byUsername('alfian') ?? teachers[0]?.id ?? null,
				parentId: null,
				order: 0,
			})
			.returning({ id: classPositions.id });

		const [ketua] = await db
			.insert(classPositions)
			.values({
				title: 'Ketua Kelas',
				userId: byUsername('dwiputra') ?? students[0]?.id ?? null,
				parentId: waliKelas?.id ?? null,
				order: 0,
			})
			.returning({ id: classPositions.id });

		await db.insert(classPositions).values([
			{
				title: 'Wakil Ketua',
				userId: byUsername('akmal') ?? students[1]?.id ?? null,
				parentId: ketua?.id ?? null,
				order: 0,
			},
			{
				title: 'Sekretaris 1',
				userId: byUsername('agustina') ?? students[2]?.id ?? null,
				parentId: ketua?.id ?? null,
				order: 1,
			},
			{
				title: 'Sekretaris 2',
				userId: byUsername('bunga') ?? students[3]?.id ?? null,
				parentId: ketua?.id ?? null,
				order: 2,
			},
			{
				title: 'Bendahara 1',
				userId: byUsername('intan') ?? students[4]?.id ?? null,
				parentId: ketua?.id ?? null,
				order: 3,
			},
			{
				title: 'Bendahara 2',
				userId: byUsername('khansaa') ?? students[5]?.id ?? null,
				parentId: ketua?.id ?? null,
				order: 4,
			},
			{
				title: 'Seksi Kebersihan',
				userId: byUsername('bambang') ?? null,
				parentId: ketua?.id ?? null,
				order: 5,
			},
			{
				title: 'Seksi Keamanan',
				userId: byUsername('fajri') ?? null,
				parentId: ketua?.id ?? null,
				order: 6,
			},
		]);
		console.log('Seeded class_positions (9 nodes).');
	} else {
		console.log('Skipped class_positions (already seeded).');
	}

	const treasurerIds = [byUsername('intan'), byUsername('khansaa')].filter(
		(id): id is string => id !== null,
	);
	const secretaryIds = [byUsername('agustina'), byUsername('bunga')].filter(
		(id): id is string => id !== null,
	);

	const permissionRows: Array<typeof userPermissions.$inferInsert> = [
		...treasurerIds.map((userId) => ({
			userId,
			scope: 'treasury.*',
			allowed: true,
		})),
		...secretaryIds.flatMap((userId) => [
			{ userId, scope: 'announcements.*', allowed: true },
			{ userId, scope: 'schedules.*', allowed: true },
		]),
	];

	if (permissionRows.length > 0) {
		const insertedPerms = await db
			.insert(userPermissions)
			.values(permissionRows)
			.onConflictDoNothing()
			.returning({ id: userPermissions.id });
		console.log(`Seeded ${insertedPerms.length} user_permissions.`);
	}

	const settingsRows: Array<typeof userSettings.$inferInsert> = allUsers.map(
		(u) => ({
			userId: u.id,
			...DEFAULT_USER_SETTINGS,
		}),
	);

	const insertedSettings = await db
		.insert(userSettings)
		.values(settingsRows)
		.onConflictDoNothing()
		.returning({ userId: userSettings.userId });
	console.log(`Seeded ${insertedSettings.length} user_settings.`);
}
