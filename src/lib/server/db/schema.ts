import {
	pgTable,
	serial,
	uuid,
	varchar,
	text,
	timestamp,
	pgEnum,
	index,
} from 'drizzle-orm/pg-core';


export const SourceType = pgEnum('source_type', ['API Service', 'Full Stack App']);

export const EventType = pgEnum('event_type', [
	'Login',
	'Logout',
	'Forced Logout',
	'Session Mismatch',
	'Invalid Credentials',
	'Token Expired',
	'Access Attempt',
	'Permission Denied',
	'Session Created',
	'Session Ended',
	'API Request',
	'API Response',
	'Heartbeat',
	'System Error',
]);

export const users = pgTable('users', {
	id: serial('id').primaryKey(),
	firstName: varchar('first_name', { length: 100 }).notNull(),
	lastName: varchar('last_name', { length: 100 }).notNull(),
	email: varchar('email', { length: 255 }).notNull().unique(),
	password: text('password').notNull(),
	sessionToken: text('session_token'),
	sessionEod: timestamp('session_eod', { withTimezone: true }),
});

export const sources = pgTable(
	'sources',
	{
		id: serial('id').primaryKey(),
		uuid: uuid('uuid').notNull().unique().defaultRandom(),
		name: varchar('name', { length: 150 }).notNull(),
		type: SourceType('type').notNull(),
		description: text('description'),
		createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
		updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
	},
	(table) => ([
		index('idx_sources_uuid').on(table.uuid),
	])
);


export const events = pgTable('events', {
	id: uuid('id').primaryKey().notNull().defaultRandom(),
	sourceUUID: uuid('source_uuid')
		.notNull()
		.references(() => sources.uuid, { onDelete: 'cascade' }),
	eventName: varchar('event_name', { length: 150 }).notNull(),
	eventType: EventType('event_type').notNull(),
	ipAddress: varchar('ip_address', { length: 45 }),
	ownerEmail: varchar('owner_email', { length: 255 }),
	userAgent: text('user_agent'),
	sessionId: varchar('session_id', { length: 255 }),
	deviceId: varchar('device_id', { length: 255 }),
	createdAt: timestamp('created_at', { withTimezone: true }).defaultNow()
});