import { supabaseServer } from "@/lib/supabase-server";
import { KitchenBoard } from "./kitchen-board";

export const dynamic = "force-dynamic";

export default async function KitchenPage({ params }: PageProps<"/kitchen/[outletId]">) {
  const { outletId } = await params;
  const supabase = await supabaseServer();
  const { data: outlet } = await supabase
    .from("outlets")
    .select("id, name")
    .eq("id", outletId)
    .single<{ id: string; name: string }>();
  if (!outlet) {
    return <p className="p-8 text-sm text-neutral-600">Kitchen screen not found. Open it from the dashboard.</p>;
  }
  const { data: orders } = await supabase
    .from("orders")
    .select("*")
    .eq("outlet_id", outlet.id)
    .in("status", ["new", "preparing", "ready"])
    .order("created_at", { ascending: true });

  return <KitchenBoard outletId={outlet.id} outletName={outlet.name} initialOrders={orders ?? []} />;
}
