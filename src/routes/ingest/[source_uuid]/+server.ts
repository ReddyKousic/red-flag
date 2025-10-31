import { json, error } from '@sveltejs/kit';
import { db } from '$lib/server/db';
import { events, sources } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ params, request }) => {
    try {
        const uuid = params.source_uuid;
        if (!uuid) throw error(400, 'Missing source UUID');


        const source = await db.select().from(sources).where(eq(sources.uuid, uuid)).limit(1);
        if (source.length === 0) throw error(404, 'Unknown source');

        const body = await request.json();

        const {
            eventName,
            eventType,
            ipAddress,
            ownerEmail,
            userAgent,
            sessionId,
            deviceId
        } = body;

        if (!eventName || !eventType)
            throw error(400, 'Missing required fields: eventName, eventType');

        const inserted = await db
            .insert(events)
            .values({
                sourceUUID: uuid,
                eventName,
                eventType,
                ipAddress,
                ownerEmail,
                userAgent,
                sessionId,
                deviceId
            })
            .returning();

        return json({ success: true, data: inserted[0] });
    } catch (err) {
        console.error('Error uploading event:', err);
        if (err instanceof Response) throw err;
        throw error(500, 'Failed to record event');
    }
};
