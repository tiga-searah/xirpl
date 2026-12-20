import { createSelectSchema } from 'drizzle-orm/typebox';
import {
	type AssignmentAttachment,
	assignmentSubmissions,
	assignments,
} from './schema/assignments';
import { sessions, users } from './schema/auth';
import { checkins, holidays } from './schema/checkins';
import { userDecorations, xpLogs } from './schema/gamification';
import {
	journalExerciseEntries,
	journalStudyEntries,
	journals,
	journalWorshipEntries,
} from './schema/journals';

export const userSelectSchema = createSelectSchema(users);
export const sessionSelectSchema = createSelectSchema(sessions);
export const userDecorationSelectSchema = createSelectSchema(userDecorations);
export const holidaySelectSchema = createSelectSchema(holidays);
export const checkinSelectSchema = createSelectSchema(checkins);
export const xpLogSelectSchema = createSelectSchema(xpLogs);
export const journalSelectSchema = createSelectSchema(journals);
export const journalWorshipEntrySelectSchema = createSelectSchema(
	journalWorshipEntries,
);
export const journalExerciseEntrySelectSchema = createSelectSchema(
	journalExerciseEntries,
);
export const journalStudyEntrySelectSchema =
	createSelectSchema(journalStudyEntries);
export const assignmentSelectSchema = createSelectSchema(assignments);
export const assignmentSubmissionSelectSchema = createSelectSchema(
	assignmentSubmissions,
);

export type User = typeof users.$inferSelect;
export type Session = typeof sessions.$inferSelect;
export type UserDecoration = typeof userDecorations.$inferSelect;
export type Holiday = typeof holidays.$inferSelect;
export type Checkin = typeof checkins.$inferSelect;
export type XpLog = typeof xpLogs.$inferSelect;
export type Journal = typeof journals.$inferSelect;
export type JournalWorshipEntry = typeof journalWorshipEntries.$inferSelect;
export type JournalExerciseEntry = typeof journalExerciseEntries.$inferSelect;
export type JournalStudyEntry = typeof journalStudyEntries.$inferSelect;
export type Assignment = typeof assignments.$inferSelect;
export type AssignmentSubmission = typeof assignmentSubmissions.$inferSelect;
export type { AssignmentAttachment };
