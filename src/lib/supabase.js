import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://gxcyipiojpfeomrxvste.supabase.co';
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd4Y3lpcGlvanBmZW9tcnh2c3RlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE1MjkwMDgsImV4cCI6MjA4NzEwNTAwOH0.d4cTBAHeLcx-A10GKTyN3NeA6cGj16b_771n_oQ-Mb4';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

/** Get the current authenticated user */
export async function getCurrentUser() {
  const { data: { user } } = await supabase.auth.getUser();
  return user;
}

/** Log an action to the audit_log table */
export async function logAudit(action, entity, entityId, details = {}) {
  const user = await getCurrentUser();
  if (!user) return;
  await supabase.from('audit_log').insert({
    user_id: user.id,
    action,
    entity,
    entity_id: String(entityId),
    details,
    created_at: new Date().toISOString(),
  });
}
