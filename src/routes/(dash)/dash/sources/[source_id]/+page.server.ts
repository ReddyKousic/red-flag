import { desc, eq } from 'drizzle-orm';
import type { PageServerLoad } from './$types';
import { events, sources } from '$lib/server/db/schema';
import { db } from '$lib/server/db';

export const load = (async ({ params }) => {

    const { source_id } = params;
    const [sourceDetails] = await db.select().from(sources).where(eq(sources.id, Number(source_id))).limit(1);

    const sourceEvents = await db
        .select()
        .from(events)
        .where(eq(events.sourceUUID, sourceDetails.uuid)).orderBy(desc(events.createdAt));

    return { sourceDetails, sourceEvents };
}) satisfies PageServerLoad;