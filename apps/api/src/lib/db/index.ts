import { drizzle } from 'drizzle-orm/bun-sql';
import { relations } from './relations';

const databaseUrl = process.env.DATABASE_URL ?? '';

export const db = drizzle(databaseUrl, { relations });
