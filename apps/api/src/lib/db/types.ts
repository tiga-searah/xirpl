import { createSelectSchema } from 'drizzle-orm/typebox';
import { sessions, users } from './schema/auth';
import { userDecorations } from './schema/gamification';

export const userSelectSchema = createSelectSchema(users);
export const sessionSelectSchema = createSelectSchema(sessions);
export const userDecorationSelectSchema = createSelectSchema(userDecorations);

export type User = typeof users.$inferSelect;
export type Session = typeof sessions.$inferSelect;
export type UserDecoration = typeof userDecorations.$inferSelect;
