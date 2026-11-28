import Link from "next/link";
import { notFound } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabase-server";
import { parseItems, type Order } from "@/lib/types";
import { TokenStatus } from "./token-status";

export const dynamic = "force-dynamic";

export default async function OrderStatusPage({
  params,
}: PageProps<"/o/[outlet]/order/[orderId]">) {
  const { outlet: slug, orderId } = await params;
  const admin = supabaseAdmin();

  const { data: outlet } = await admin
    .from("outlets")
    .select("name, slug")
    .eq("slug", slug)
    .single<{ name: string; slug: string }>();
  if (!outlet) notFound();

  const { data: raw } = await admin.from("orders").select("*").eq("id", orderId).single<Order>();
  const order = raw ? { ...raw, items: parseItems(raw.items) } : null;
  if (!order) notFound();

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col bg-ground px-5 py-8">
      <div className="flex-1">
        <p className="text-xs font-bold tracking-widest text-neutral-400">YOUR TOKEN</p>
        <p className="text-7xl font-extrabold tracking-tight">#{order.token}</p>
        <h1 className="mt-4 text-lg font-extrabold">Order sent to the kitchen</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Thanks, {order.customer_name}.
          {order.customer_phone ? ` Your token is also sent to ${order.customer_phone}.` : ""}
        </p>

        <p className="mt-5 rounded-2xl border border-line bg-white px-4 py-3 text-sm font-semibold">
          {order.pay === "counter" && order.payment_status === "pending"
            ? `Pay ₹${Math.round(order.total)} at the counter`
            : `Paid ₹${Math.round(order.total)} · UPI`}
        </p>

        <TokenStatus orderId={order.id} initialStatus={order.status} />

        <div className="mt-6 rounded-2xl border border-line bg-white p-4">
          <p className="text-sm text-neutral-600">
            {order.items
              .map((l) => `${l.qty} ${l.name}${l.notes ? ` (${l.notes})` : ""}`)
              .join(" · ")}
          </p>
        </div>
      </div>

      <Link
        href={`/o/${outlet.slug}`}
        className="mt-8 rounded-full border border-line bg-white py-3 text-center text-sm font-semibold hover:bg-white/60"
      >
        Order something else
      </Link>
    </main>
  );
}
