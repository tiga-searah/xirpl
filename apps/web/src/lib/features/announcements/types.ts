import type { Treaty } from '@elysia/eden';
import type { api } from '#lib/api/client.js';

export type AnnouncementItem = Treaty.Data<
	typeof api.announcements.get
>['data'][number];

export type AnnouncementTodo = AnnouncementItem['todos'][number];

export type AnnouncementCreator = NonNullable<AnnouncementItem['creator']>;

export type AnnouncementDetail = Treaty.Data<
	ReturnType<typeof api.announcements>['get']
>['data'];

export type AnnouncementAttendee = AnnouncementDetail['attendees'][number];
