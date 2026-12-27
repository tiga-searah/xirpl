import { sql } from 'drizzle-orm';
import { db } from '#lib/db/index';
import { seedAll } from './index';

/**
 * Resets the development database:
 * 1. Drops and recreates the `public` schema
 * 2. Drops the `drizzle` migrations schema
 * 3. Runs `drizzle-kit migrate`
 * 4. Runs all seeders
 */
async function resetDevDatabase() {
	if (process.env.NODE_ENV === 'production') {
		throw new Error('Refusing to reset database when NODE_ENV=production.');
	}
	if (!process.env.DATABASE_URL) {
		throw new Error('DATABASE_URL is not configured.');
	}

	console.log('Dropping public and drizzle schemas...');
	await db.execute(sql`DROP SCHEMA IF EXISTS public CASCADE`);
	await db.execute(sql`CREATE SCHEMA public`);
	await db.execute(sql`DROP SCHEMA IF EXISTS drizzle CASCADE`);

	console.log('Running migrations...');
	const migrate = Bun.spawnSync(['bun', 'run', 'db', 'migrate'], {
		stdio: ['inherit', 'inherit', 'inherit'],
	});
	if (migrate.exitCode !== 0) {
		throw new Error(`Migration failed with exit code ${migrate.exitCode}.`);
	}

	console.log('Running seeders...');
	await seedAll();
	console.log('Development database reset complete.');
}

if (import.meta.main) {
	await resetDevDatabase();
	process.exit(0);
}
