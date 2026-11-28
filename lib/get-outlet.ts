import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase-server";
import type { Outlet } from "@/lib/types";

/** Fetch the logged-in user's outlet, or null. */
export async function getOutlet(): Promise<Outlet | null> {
  const supabase = await supabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data } = await supabase.from("outlets").select("*").eq("owner", user.id).maybeSingle();
  return (data as Outlet) ?? null;
}
