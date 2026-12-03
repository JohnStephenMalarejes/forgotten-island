// ============================================================================
// Supabase Client Wrapper
// Loads @supabase/supabase-js v2 cleanly when configured, or degrades
// transparently to Local Preview Mode when credentials are not yet set.
// ============================================================================

import { SUPABASE_CONFIG, isSupabaseConfigured } from './supabase-env.js';

let supabaseClient = null;
let initPromise = null;

/**
 * Initializes and returns the Supabase client (or null if unconfigured).
 */
export async function getSupabaseClient() {
  if (!isSupabaseConfigured()) {
    return null;
  }

  if (supabaseClient) return supabaseClient;

  if (!initPromise) {
    initPromise = (async () => {
      try {
        const mod = await import('https://esm.sh/@supabase/supabase-js@2');
        supabaseClient = mod.createClient(SUPABASE_CONFIG.URL, SUPABASE_CONFIG.ANON_KEY, {
          auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true,
          },
        });
        return supabaseClient;
      } catch (err) {
        console.warn('[Supabase] Could not load Supabase SDK from CDN:', err);
        return null;
      }
    })();
  }

  return initPromise;
}

/**
 * Helper to invoke a Supabase Edge Function with the current user's JWT.
 */
export async function invokeEdgeFunction(functionName, body) {
  const client = await getSupabaseClient();
  if (!client) return null;

  const { data, error } = await client.functions.invoke(functionName, { body });
  if (error) {
    throw error;
  }
  return data;
}

export { isSupabaseConfigured };
