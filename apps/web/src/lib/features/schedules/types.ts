import type { Treaty } from '@elysia/eden';
import type { api } from '#lib/api/client.js';

export type ScheduleSlot = Treaty.Data<
	typeof api.schedules.slots.get
>['data'][number];

export type DayOfWeek = ScheduleSlot['day'];

export type ScheduleLesson = Treaty.Data<
	typeof api.schedules.lessons.get
>['data'][number];

export type ScheduleDutyItem = Treaty.Data<
	typeof api.schedules.duty.get
>['data'][number];

export type SimpleMemberOption = NonNullable<ScheduleDutyItem['user']>;
