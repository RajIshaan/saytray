import { getOutlet } from "@/lib/get-outlet";
import { supabaseServer } from "@/lib/supabase-server";
import { MenuManager } from "./menu-manager";

export const dynamic = "force-dynamic";

export default async function MenuPage() {
  const outlet = await getOutlet();
  if (!outlet) return <p className="text-sm text-neutral-600">Setting up…</p>;

  const supabase = await supabaseServer();
  const { data: items } = await supabase
    .from("menu_items")
    .select("*")
    .eq("outlet_id", outlet.id)
    .order("sort", { ascending: true });

  return <MenuManager outletId={outlet.id} initialItems={items ?? []} />;
}
