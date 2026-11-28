import { getOutlet } from "@/lib/get-outlet";
import { OrdersBoard } from "./orders-board";
import { supabaseServer } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const outlet = await getOutlet();
  if (!outlet) {
    return <p className="text-sm text-neutral-600">Creating your outlet… refresh in a moment.</p>;
  }
  const supabase = await supabaseServer();
  const { data: orders } = await supabase
    .from("orders")
    .select("*")
    .eq("outlet_id", outlet.id)
    .order("created_at", { ascending: false })
    .limit(60);

  return <OrdersBoard outletId={outlet.id} initialOrders={orders ?? []} />;
}
