// ============================================================================
// Supabase Environment Configuration
// ============================================================================
// Replace these placeholders with your Supabase Project URL and anon public key.
// NEVER place your Supabase service_role key in frontend code!
// ============================================================================

export const SUPABASE_CONFIG = {
  URL: 'https://dhydlnjgrjlqboamqedz.supabase.co',
  ANON_KEY: 'sb_publishable_4aePJm8ZxzziEMIXp2NzRQ_nA4gw3El',
};

export function isSupabaseConfigured() {
  return (
    Boolean(SUPABASE_CONFIG.URL) &&
    Boolean(SUPABASE_CONFIG.ANON_KEY) &&
    !SUPABASE_CONFIG.URL.includes('YOUR_SUPABASE_URL') &&
    !SUPABASE_CONFIG.ANON_KEY.includes('YOUR_SUPABASE_ANON_KEY')
  );
}
