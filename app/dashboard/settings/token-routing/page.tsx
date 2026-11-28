import { getOutlet } from "@/lib/get-outlet";
import { TokenRoutingForm } from "./token-routing-form";

export const dynamic = "force-dynamic";

export default async function TokenRoutingPage() {
  const outlet = await getOutlet();
  if (!outlet) return <p className="text-sm text-neutral-600">Setting up…</p>;
  return <TokenRoutingForm outletId={outlet.id} initial={outlet.routing ?? {}} />;
}
