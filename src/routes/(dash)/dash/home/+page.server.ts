import { db } from '$lib/server/db';
import { events, sources, users, type EventType, type SourceType } from '$lib/server/db/schema';
import { desc, sql, count, and, gte } from 'drizzle-orm';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	// Get data for the last 30 days
	const thirtyDaysAgo = new Date();
	thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

	// 1. Basic metrics
	const [totalEvents, todayEvents, totalSources, totalUsers] = await Promise.all([
		db.select({ count: count() }).from(events),
		db.select({ count: count() }).from(events).where(
			gte(events.createdAt, new Date(new Date().setHours(0, 0, 0, 0)))
		),
		db.select({ count: count() }).from(sources),
		db.select({ count: count() }).from(users)
	]);

	// 2. Events by type (for pie chart)
	const eventsByType = await db
		.select({
			eventType: events.eventType,
			count: count()
		})
		.from(events)
		.where(gte(events.createdAt, thirtyDaysAgo))
		.groupBy(events.eventType);

	// 3. Events by source (for bar chart)
	const eventsBySource = await db
		.select({
			sourceName: sources.name,
			sourceType: sources.type,
			count: count()
		})
		.from(events)
		.innerJoin(sources, sql`${events.sourceUUID} = ${sources.uuid}`)
		.where(gte(events.createdAt, thirtyDaysAgo))
		.groupBy(sources.id, sources.name, sources.type);

	// 4. Daily events timeline (last 30 days for line chart)
	const dailyEvents = await db
		.select({
			date: sql<string>`DATE(${events.createdAt})`,
			count: count()
		})
		.from(events)
		.where(gte(events.createdAt, thirtyDaysAgo))
		.groupBy(sql`DATE(${events.createdAt})`)
		.orderBy(sql`DATE(${events.createdAt})`);

	// 5. Security events (for alert metrics)
	const securityEvents = await db
		.select({
			eventType: events.eventType,
			count: count()
		})
		.from(events)
		.where(
			and(
				gte(events.createdAt, thirtyDaysAgo),
				sql`${events.eventType} IN ('Invalid Credentials', 'Permission Denied', 'Forced Logout', 'Session Mismatch')`
			)
		)
		.groupBy(events.eventType);

	// 6. Recent events for table
	const recentEvents = await db
		.select({
			id: events.id,
			eventName: events.eventName,
			eventType: events.eventType,
			sourceName: sources.name,
			ownerEmail: events.ownerEmail,
			ipAddress: events.ipAddress,
			createdAt: events.createdAt
		})
		.from(events)
		.innerJoin(sources, sql`${events.sourceUUID} = ${sources.uuid}`)
		.orderBy(desc(events.createdAt))
		.limit(10);

	return {
		metrics: {
			totalEvents: totalEvents[0]?.count || 0,
			todayEvents: todayEvents[0]?.count || 0,
			totalSources: totalSources[0]?.count || 0,
			totalUsers: totalUsers[0]?.count || 0,
			securityEvents: securityEvents.reduce((acc, curr) => acc + curr.count, 0)
		},
		charts: {
			eventsByType,
			eventsBySource,
			dailyEvents,
			securityEvents
		},
		recentEvents
	};
};