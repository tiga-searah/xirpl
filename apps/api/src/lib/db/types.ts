import { createSelectSchema } from 'drizzle-orm/typebox';
import { sessions, users } from './schema/auth';

export const userSelectSchema = createSelectSchema(users);
export const sessionSelectSchema = createSelectSchema(sessions);

export type User = typeof users.$inferSelect;
export type Session = typeof sessions.$inferSelect;
