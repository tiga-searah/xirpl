import { SQL } from 'bun';
import { drizzle } from 'drizzle-orm/bun-sql';
import { relations } from './relations';

const databaseUrl = process.env.DATABASE_URL ?? '';
const client = new SQL(databaseUrl, {
	max: Number(process.env.DB_POOL_MAX) || 15,
	idleTimeout: 30,
	maxLifetime: 1800,
});

export const db = drizzle({ client, relations });
