import { createSelectSchema } from 'drizzle-orm/typebox';
import { sessions, users } from './schema/auth';
import { checkins, holidays } from './schema/checkins';
import { userDecorations, xpLogs } from './schema/gamification';

export const userSelectSchema = createSelectSchema(users);
export const sessionSelectSchema = createSelectSchema(sessions);
export const userDecorationSelectSchema = createSelectSchema(userDecorations);
export const holidaySelectSchema = createSelectSchema(holidays);
export const checkinSelectSchema = createSelectSchema(checkins);
export const xpLogSelectSchema = createSelectSchema(xpLogs);

export type User = typeof users.$inferSelect;
export type Session = typeof sessions.$inferSelect;
export type UserDecoration = typeof userDecorations.$inferSelect;
export type Holiday = typeof holidays.$inferSelect;
export type Checkin = typeof checkins.$inferSelect;
export type XpLog = typeof xpLogs.$inferSelect;
