import { asc, isNull } from 'drizzle-orm';
import { db } from '#lib/db/index';
import { users } from '#lib/db/schema/auth';
import { seedAcademics } from './academics';
import { seedActivity } from './activity';
import { seedClassStructure } from './class-structure';
import { seedFinanceAndGamification } from './finance-gamification';
import { seedSchedules } from './schedules';
import { seedUsers } from './users';

/**
 * Runs all seeders in dependency order.
 * Users and official schedules run in both development and production;
 * other development content seeders only run outside production.
 */
export async function seedAll() {
	if (!process.env.DATABASE_URL) {
		throw new Error('DATABASE_URL is not configured.');
	}

	await seedUsers();

	const allUsers = await db
		.select()
		.from(users)
		.where(isNull(users.deletedAt))
		.orderBy(asc(users.username));

	await seedSchedules(allUsers);
	await seedClassStructure(allUsers);

	if (process.env.NODE_ENV === 'production') {
		console.log('Skipping development content seeders in production.');
		return;
	}

	await seedAcademics(allUsers);
	await seedActivity(allUsers);
	await seedFinanceAndGamification(allUsers);

	console.log('All development seeders completed.');
}

if (import.meta.main) {
	await seedAll();
	process.exit(0);
}
