import { db } from '../index';
import { users } from '../schema/auth';

export async function seedUsers() {
	if (!process.env.DATABASE_URL) {
		throw new Error('DATABASE_URL is not configured.');
	}

	const seedRows = [
		{
			email: 'admin@xirpl.example.com',
			username: 'admin',
			displayName: 'Admin XI RPL',
			role: 'admin',
		},
		{
			email: 'teacher@xirpl.example.com',
			username: 'teacher',
			displayName: 'Wali Kelas XI RPL',
			role: 'teacher',
		},
		{
			email: 'student@xirpl.example.com',
			username: 'student',
			displayName: 'Siswa XI RPL',
			role: 'student',
		},
	] as const;

	if (process.env.NODE_ENV === 'production' && !process.env.SEED_PASSWORD) {
		throw new Error('SEED_PASSWORD is required when NODE_ENV=production.');
	}

	const passwordHash = await Bun.password.hash(
		process.env.SEED_PASSWORD ?? 'Password123!',
	);

	const inserted = await db
		.insert(users)
		.values(
			seedRows.map((entry) => ({
				...entry,
				passwordHash,
			})),
		)
		.onConflictDoNothing()
		.returning({
			id: users.id,
			email: users.email,
			role: users.role,
		});

	console.log(
		`Seeded ${inserted.length}/${seedRows.length} users (${seedRows.length - inserted.length} skipped).`,
	);

	return inserted;
}

if (import.meta.main) {
	await seedUsers();
	process.exit(0);
}
