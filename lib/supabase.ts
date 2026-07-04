/**
 * Supabase browser client. Returns null when the env keys are missing so the
 * app can keep running in demo mode (see lib/demo/data.ts).
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null | undefined;

export function getSupabase(): SupabaseClient | null {
  if (client !== undefined) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  client = url && key ? createClient(url, key) : null;
  return client;
}

export function supabaseConfigured(): boolean {
  return getSupabase() !== null;
}
