import { db } from '$lib/server/db';
import { users } from '$lib/server/db/schema';
import { and, eq } from 'drizzle-orm';
import type { PageServerLoad, Actions } from './$types';
import { fail, redirect } from '@sveltejs/kit';


export const load: PageServerLoad = async () => {
    return {};
};

export const actions: Actions = {
    default: async ({ request, cookies }) => {
        const formData = await request.formData();
        const email = formData.get('email') as string;
        const password = formData.get('password') as string;

        const accountData = await db
            .select()
            .from(users)
            .where(and(eq(users.email, email), eq(users.password, password)))
            .limit(1)
            .then(res => res[0]);
        if (!accountData) {
            return fail(400, { success: false, error: 'Invalid email or password', message: '' });
        }

        const sessionToken = crypto.randomUUID();
        const sessionEod = new Date();
        sessionEod.setDate(sessionEod.getDate() + 1);

        await db
            .update(users)
            .set({ sessionToken, sessionEod })
            .where(eq(users.id, accountData.id));

        cookies.set('sessionToken', sessionToken, {
            path: '/',
            httpOnly: true,
            sameSite: 'lax',
            secure: false,
            expires: sessionEod
        });

        return redirect(303, '/dash');
    }
};
