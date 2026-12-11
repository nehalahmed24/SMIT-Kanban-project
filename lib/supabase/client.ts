import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseEnv } from "./env";

/** Create a Supabase browser client for Client Components. */
export function createClient() {
  const { url, key } = getSupabaseEnv();
  return createBrowserClient(url, key);
}
