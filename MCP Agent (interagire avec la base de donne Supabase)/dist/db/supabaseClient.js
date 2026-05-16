import { createClient } from "@supabase/supabase-js";
import { env } from "../config/env.js";
/**
 * Creates a scoped Supabase client using the patient's JWT to enforce Row Level Security.
 * DO NOT bypass RLS by using a Service Role Key.
 *
 * @param authToken A valid Supabase JWT for the authenticated user/patient.
 */
export function getAuthenticatedClient(authToken) {
    return createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
        global: {
            headers: {
                Authorization: `Bearer ${authToken}`
            }
        }
    });
}
