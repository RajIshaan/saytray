import { redirect } from "next/navigation";
import { supabaseServer, supabaseConfigured } from "@/lib/supabase-server";
import type { Outlet } from "@/lib/types";

/** Fetch the logged-in user's outlet, or null. */
export async function getOutlet(): Promise<Outlet | null> {
  // degraded mode: let the dashboard render its setup banner instead of bouncing to /login
  if (!supabaseConfigured) return null;
  const supabase = await supabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data } = await supabase.from("outlets").select("*").eq("owner", user.id).maybeSingle();
  return (data as Outlet) ?? null;
}
