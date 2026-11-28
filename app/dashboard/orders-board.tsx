"use client";

import { useEffect, useMemo, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { inr, parseItems, type Order } from "@/lib/types";

const COLUMNS: { key: Order["status"][]; label: string }[] = [
  { key: ["new"], label: "New" },
  { key: ["preparing"], label: "Preparing" },
  { key: ["ready"], label: "Ready" },
];

const NEXT_STATUS: Record<Order["status"], Order["status"]> = {
  new: "preparing",
  preparing: "ready",
  ready: "completed",
  completed: "completed",
};

export function OrdersBoard({
  outletId,
  initialOrders,
}: {
  outletId: string;
  initialOrders: Order[];
}) {
  const [orders, setOrders] = useState<Order[]>(
    initialOrders.map((o) => ({ ...o, items: parseItems(o.items) }))
  );
  const [toast, setToast] = useState<string | null>(null);

  // Realtime: new orders appear live
  useEffect(() => {
    const supabase = supabaseBrowser();
    const channel = supabase
      .channel(`orders-${outletId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "orders", filter: `outlet_id=eq.${outletId}` },
        (payload) => {
          const o = { ...(payload.new as Order), items: parseItems((payload.new as Order).items) };
          setOrders((prev) => [o, ...prev]);
          setToast(`New token #${o.token} · ${inr(o.total)} · ${o.pay === "counter" ? "pay at counter" : "paid · UPI"} · ${o.items.length} items`);
          setTimeout(() => setToast(null), 6000);
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "orders", filter: `outlet_id=eq.${outletId}` },
        (payload) => {
          const o = { ...(payload.new as Order), items: parseItems((payload.new as Order).items) };
          setOrders((prev) => prev.map((x) => (x.id === o.id ? o : x)));
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [outletId]);

  const open = useMemo(
    () => orders.filter((o) => o.status !== "completed"),
    [orders]
  );

  async function update(id: string, patch: Partial<Order>) {
    setOrders((prev) =>
      prev.map((o) => (o.id === id ? { ...o, ...patch, items: parseItems(patch.items ?? o.items) } : o))
    );
    const supabase = supabaseBrowser();
    await supabase.from("orders").update(patch).eq("id", id);
  }

  return (
    <div className="relative">
      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-ink px-5 py-3 text-sm font-medium text-white shadow-lg">
          {toast}
        </div>
      )}

      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-extrabold">Orders</h1>
        <span className="text-sm text-neutral-500">{open.length} open</span>
      </div>

      {open.length === 0 ? (
        <div className="rounded-2xl border border-line bg-white p-10 text-center text-sm text-neutral-500">
          No open orders yet. They appear here live as guests place them.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-3">
          {COLUMNS.map((col) => {
            const colOrders = open.filter((o) => col.key.includes(o.status));
            return (
              <div key={col.label}>
                <h2 className="mb-2 px-1 text-sm font-bold">
                  {col.label} · {colOrders.length}
                </h2>
                <div className="space-y-3">
                  {colOrders.map((o) => (
                    <article key={o.id} className="rounded-2xl border border-line bg-white p-4">
                      <div className="flex items-baseline justify-between">
                        <span className="text-xs font-bold tracking-widest text-neutral-400">
                          TOKEN
                        </span>
                        <span className="text-2xl font-extrabold">#{o.token}</span>
                      </div>
                      <p className="mt-1 text-sm font-semibold">
                        {o.customer_name}
                        {o.customer_phone ? (
                          <span className="font-normal text-neutral-500"> · {o.customer_phone}</span>
                        ) : null}
                      </p>
                      <p className="mt-1.5 text-sm">
                        <PayBadge order={o} />
                      </p>
                      <p className="mt-2 line-clamp-3 text-sm text-neutral-600">
                        {o.items
                          .map(
                            (l) =>
                              `${l.qty}× ${l.name}${l.notes ? ` (${l.notes})` : ""}`
                          )
                          .join(" · ")}
                      </p>
                      <div className="mt-3 flex gap-2">
                        {o.pay === "counter" && o.payment_status === "pending" && (
                          <button
                            onClick={() => update(o.id, { payment_status: "paid" })}
                            className="rounded-full border border-line px-3 py-1.5 text-xs font-semibold hover:bg-ground"
                          >
                            Mark paid
                          </button>
                        )}
                        {o.status !== "ready" && (
                          <button
                            onClick={() => update(o.id, { status: NEXT_STATUS[o.status] })}
                            className="rounded-full bg-ink px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                          >
                            {o.status === "new" ? "Start" : "Ready"}
                          </button>
                        )}
                        {o.status === "ready" && (
                          <button
                            onClick={() => update(o.id, { status: "completed" })}
                            className="rounded-full bg-paid px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                          >
                            Collected
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                  {colOrders.length === 0 && (
                    <p className="px-1 text-sm text-neutral-400">Nothing here</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function PayBadge({ order }: { order: Order }) {
  if (order.pay === "online" || order.payment_status === "paid") {
    return <span className="rounded-full bg-paid/10 px-2 py-0.5 text-xs font-semibold text-paid">Paid · UPI</span>;
  }
  return <span className="rounded-full bg-tray/10 px-2 py-0.5 text-xs font-semibold text-tray">Pay at counter</span>;
}
