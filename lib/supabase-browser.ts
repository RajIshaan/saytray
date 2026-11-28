"use client";

import { createBrowserClient } from "@supabase/ssr";

/** True when real Supabase env vars are present (else the app runs in degraded mode). */
export const supabaseConfigured = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

/**
 * Browser client. When env vars are missing we build the client against
 * placeholder values so the app still boots (queries fail softly) instead of
 * crashing at import time.
 */
export function supabaseBrowser() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co",
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "public-anon-key-placeholder"
  );
}
