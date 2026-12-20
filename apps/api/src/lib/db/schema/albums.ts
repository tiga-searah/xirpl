import {
	index,
	snakeCase as pg,
	text,
	timestamp,
	uuid,
} from 'drizzle-orm/pg-core';
import { users } from './auth';
import { mediaTypeEnum } from './enums';

export const albums = pg.table('albums', {
	id: uuid().defaultRandom().primaryKey(),
	title: text().notNull(),
	description: text(),
	coverKey: text(),
	createdBy: uuid().references(() => users.id, { onDelete: 'set null' }),
	createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
	updatedAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
});

export const albumMedia = pg.table(
	'album_media',
	{
		id: uuid().defaultRandom().primaryKey(),
		albumId: uuid()
			.references(() => albums.id, { onDelete: 'cascade' })
			.notNull(),
		type: mediaTypeEnum().notNull(),
		objectKey: text().notNull(),
		caption: text(),
		uploadedBy: uuid().references(() => users.id, { onDelete: 'set null' }),
		createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [
		index('album_media_album_created_at_idx').on(
			table.albumId,
			table.createdAt,
		),
	],
);
