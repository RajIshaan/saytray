import { getOutlet } from "@/lib/get-outlet";
import { supabaseServer } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

const RATE = Number(process.env.NEXT_PUBLIC_BILLING_RATE ?? 3);

/** Billing window: month start + 7 days ago (kept out of the component to stay pure). */
function billingWindow() {
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const weekAgo = new Date(Date.now() - 7 * 24 * 3600 * 1000);
  return { monthStartIso: monthStart.toISOString(), weekAgoIso: weekAgo.toISOString(), nowMs: weekAgo.getTime() + 7 * 24 * 3600 * 1000 };
}

export default async function BillingPage() {
  const outlet = await getOutlet();
  if (!outlet) return <p className="text-sm text-neutral-600">Setting up…</p>;

  const supabase = await supabaseServer();
  const { monthStartIso, weekAgoIso, nowMs } = billingWindow();

  const [{ count: monthOrders }] = await Promise.all([
    supabase
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("outlet_id", outlet.id)
      .gte("created_at", monthStartIso),
  ]);

  const total = (monthOrders ?? 0) * RATE;

  // last 7 days sparkline data
  const { data: week } = await supabase
    .from("orders")
    .select("created_at")
    .eq("outlet_id", outlet.id)
    .gte("created_at", weekAgoIso);
  const perDay = new Array(7).fill(0) as number[];
  for (const row of week ?? []) {
    const d = new Date(row.created_at).getTime();
    const day = Math.floor((nowMs - d) / (24 * 3600 * 1000));
    if (day >= 0 && day < 7) perDay[6 - day]++;
  }
  const max = Math.max(1, ...perDay);

  return (
    <div>
      <h1 className="text-xl font-extrabold">Billing</h1>

      <div className="mt-5 max-w-md rounded-2xl border border-line bg-white p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-bold">This month so far</h2>
          <span className="rounded-full bg-ground px-2 py-0.5 text-xs text-neutral-500">
            Live data
          </span>
        </div>

        <div className="mt-5 flex items-end gap-2">
          <span className="text-4xl font-extrabold">{monthOrders ?? 0}</span>
          <span className="pb-1.5 text-sm text-neutral-500">orders this month</span>
        </div>

        <div className="mt-4 flex h-16 items-end gap-1.5">
          {perDay.map((v, i) => (
            <div
              key={i}
              className="flex-1 rounded-t bg-tray/80"
              style={{ height: `${Math.max(4, (v / max) * 100)}%` }}
              title={`${v} orders`}
            />
          ))}
        </div>
        <p className="mt-1 text-xs text-neutral-400">Last 7 days</p>

        <dl className="mt-6 space-y-3 text-sm">
          <div className="flex justify-between">
            <dt className="text-neutral-500">Orders this month</dt>
            <dd className="font-semibold">{monthOrders ?? 0}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-neutral-500">Rate per order</dt>
            <dd className="font-semibold">₹{RATE}</dd>
          </div>
          <div className="flex justify-between border-t border-line pt-3">
            <dt className="font-semibold">Estimated invoice</dt>
            <dd className="text-lg font-extrabold">₹{total}</dd>
          </div>
        </dl>
        <p className="mt-4 text-xs text-neutral-500">
          Your invoice is sent on the last day of the month and covers every order placed through
          your QR.
        </p>
      </div>

      <div className="mt-5 max-w-md rounded-2xl border border-line bg-white p-5">
        <h2 className="font-bold">Past invoices</h2>
        <p className="mt-2 text-sm text-neutral-500">
          Your first invoice arrives at the end of this month.
        </p>
      </div>
    </div>
  );
}
