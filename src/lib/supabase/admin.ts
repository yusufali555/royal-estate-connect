import { createClient } from "@supabase/supabase-js";
import { getSupabasePublicEnv } from "./config";

/**
 * Server-only Supabase client with Service Role privileges.
 * NEVER import this file in Client Components or expose SUPABASE_SERVICE_ROLE_KEY.
 */
export function createAdminClient() {
  const { url } = getSupabasePublicEnv();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey || serviceRoleKey.includes("your-supabase-service-role-key")) {
    throw new Error("Server-side SUPABASE_SERVICE_ROLE_KEY is not configured.");
  }

  return createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

export function tryCreateAdminClient() {
  try {
    return createAdminClient();
  } catch {
    return null;
  }
}
