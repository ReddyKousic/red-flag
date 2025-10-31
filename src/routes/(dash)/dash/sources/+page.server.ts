import { db } from '$lib/server/db';
import { sources, SourceType } from '$lib/server/db/schema';
import { desc } from 'drizzle-orm';
import type { PageServerLoad } from './$types';
import { fail, redirect } from '@sveltejs/kit';

export const load = (async () => {
    const allSources = await db.select().from(sources).orderBy(desc(sources.createdAt));
    return { allSources };
}) satisfies PageServerLoad;

export const actions = {
    default: async ({ request }) => {
        const formData = await request.formData();
        const sourceName = formData.get('source_name');
        const sourceType = formData.get('source_type');

        // Basic validation
        if (typeof sourceName !== 'string' || typeof sourceType !== 'string') {
            return fail(400, {
                success: false,
                error: 'Invalid form data',
                message: 'Source name and type are required'
            });
        }

        // Trim and validate source name
        const trimmedName = sourceName.trim();
        if (!trimmedName) {
            return fail(400, {
                success: false,
                error: 'Invalid source name',
                message: 'Source name cannot be empty'
            });
        }

        // Validate enum value
        if (!SourceType.enumValues.includes(sourceType as any)) {
            return fail(400, {
                success: false,
                error: 'Invalid source type',
                message: `Source type must be one of: ${SourceType.enumValues.join(', ')}`
            });
        }

        try {
            // Insert the validated data
            await db.insert(sources).values({
                name: trimmedName,
                type: sourceType as typeof SourceType.enumValues[number],
                description: '' // Add if you have this field in form
            });

            // Redirect on success
            throw redirect(303, '/dash/sources');

        } catch (error) {
            console.error('Failed to create source:', error);
            return fail(500, {
                success: false,
                error: 'Database error',
                message: 'Failed to create source. Please try again.'
            });
        }
    }
}