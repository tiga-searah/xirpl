import type { Treaty } from '@elysia/eden';
import type { api } from '#lib/api/client.js';

export type JournalDetail = Treaty.Data<
	ReturnType<typeof api.journals>['get']
>['data'];

export type JournalCheckinInfo = NonNullable<JournalDetail['checkin']>;

export type JournalWorshipEntry = JournalDetail['worshipEntries'][number];

export type JournalExerciseEntry = NonNullable<JournalDetail['exerciseEntry']>;

export type JournalStudyEntry = NonNullable<JournalDetail['studyEntry']>;

export type UserJournalSummary = Treaty.Data<
	ReturnType<typeof api.users>['journals']['summary']['get']
>['data'];

export type JournalSummaryModules = UserJournalSummary['totalModules'];

export type JournalUserRef = UserJournalSummary['user'];

export type JournalDaySummary = NonNullable<UserJournalSummary['days']>[number];

export type ClassJournalSummary = Treaty.Data<
	typeof api.journals.summary.get
>['data'];

export type ClassJournalStudent = ClassJournalSummary['students'][number];
