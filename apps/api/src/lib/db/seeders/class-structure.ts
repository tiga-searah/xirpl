import { DEFAULT_USER_SETTINGS } from '#lib/constants';
import { db } from '#lib/db/index';
import { classPositions, userPermissions, userSettings } from '#lib/db/schema/auth';
import type { User } from '#lib/db/types';

/**
 * Seeds official XI RPL class organization structure, role overrides, and default user settings.
 * Used in both development and production.
 */
export async function seedClassStructure(allUsers: User[]) {
	const existingPositions = await db.query.classPositions.findMany({
		columns: { id: true },
	});

	const byUsername = (username: string) =>
		allUsers.find((u) => u.username === username)?.id ?? null;

	if (existingPositions.length === 0) {
		const [ketuaJurusan] = await db
			.insert(classPositions)
			.values({
				title: 'Kepala Jurusan',
				userId: byUsername('alfian'),
				parentId: null,
				order: 0,
			})
			.returning({ id: classPositions.id });

		const [, waliKelas] = await db
			.insert(classPositions)
			.values([
				{
					title: 'Guru BK',
					userId: byUsername('yenisri'),
					parentId: ketuaJurusan?.id ?? null,
					order: 0,
				},
				{
					title: 'Wali Kelas',
					userId: byUsername('satrianur'),
					parentId: ketuaJurusan?.id ?? null,
					order: 1,
				},
			])
			.returning({ id: classPositions.id });

		const [ketuaKelas] = await db
			.insert(classPositions)
			.values({
				title: 'Ketua Kelas',
				userId: byUsername('fayakun'),
				parentId: waliKelas?.id ?? null,
				order: 0,
			})
			.returning({ id: classPositions.id });

		await db.insert(classPositions).values([
			{
				title: 'Wakil Ketua',
				userId: byUsername('bunga'),
				parentId: ketuaKelas?.id ?? null,
				order: 0,
			},
			{
				title: 'Sekretaris 1',
				userId: byUsername('salsabila'),
				parentId: ketuaKelas?.id ?? null,
				order: 1,
			},
			{
				title: 'Sekretaris 2',
				userId: byUsername('akbar'),
				parentId: ketuaKelas?.id ?? null,
				order: 2,
			},
			{
				title: 'Bendahara 1',
				userId: byUsername('khoirina'),
				parentId: ketuaKelas?.id ?? null,
				order: 3,
			},
			{
				title: 'Bendahara 2',
				userId: byUsername('anggraeni'),
				parentId: ketuaKelas?.id ?? null,
				order: 4,
			},
		]);
		console.log('Seeded class_positions (9 nodes).');
	} else {
		console.log('Skipped class_positions (already seeded).');
	}

	const treasurerIds = [byUsername('khoirina'), byUsername('anggraeni')].filter(
		(id): id is string => id !== null,
	);
	const secretaryIds = [byUsername('salsabila'), byUsername('akbar')].filter(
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
