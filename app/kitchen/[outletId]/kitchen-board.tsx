"use client";

import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { inr, parseItems, type Order } from "@/lib/types";

export function KitchenBoard({
  outletId,
  outletName,
  initialOrders,
}: {
  outletId: string;
  outletName: string;
  initialOrders: Order[];
}) {
  const [orders, setOrders] = useState<Order[]>(
    initialOrders.map((o) => ({ ...o, items: parseItems(o.items) }))
  );

  useEffect(() => {
    const supabase = supabaseBrowser();
    const channel = supabase
      .channel(`kitchen-${outletId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders", filter: `outlet_id=eq.${outletId}` },
        () => {
          // simplest correct refresh: re-fetch open orders
          supabase
            .from("orders")
            .select("*")
            .eq("outlet_id", outletId)
            .in("status", ["new", "preparing", "ready"])
            .order("created_at", { ascending: true })
            .then(({ data }) =>
              setOrders(((data as Order[]) ?? []).map((o) => ({ ...o, items: parseItems(o.items) })))
            );
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [outletId]);

  async function advance(o: Order) {
    const next = o.status === "new" ? "preparing" : "ready";
    setOrders((prev) => prev.map((x) => (x.id === o.id ? { ...x, status: next } : x)));
    await supabaseBrowser().from("orders").update({ status: next }).eq("id", o.id);
  }

  const cols: { label: string; match: Order["status"][] }[] = [
    { label: "NEW", match: ["new"] },
    { label: "PREPARING", match: ["preparing"] },
    { label: "READY", match: ["ready"] },
  ];

  return (
    <main className="min-h-screen bg-ink p-6 text-white">
      <header className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-extrabold">
          {outletName} <span className="ml-2 text-sm font-medium text-white/50">Kitchen screen</span>
        </h1>
        <span className="rounded-full bg-paid px-3 py-1 text-xs font-bold">LIVE</span>
      </header>
      <div className="grid gap-4 md:grid-cols-3">
        {cols.map((col) => {
          const list = orders.filter((o) => col.match.includes(o.status));
          return (
            <section key={col.label}>
              <h2 className="mb-3 text-sm font-bold tracking-widest text-white/50">
                {col.label} · {list.length}
              </h2>
              <div className="space-y-3">
                {list.map((o) => (
                  <article key={o.id} className="rounded-2xl bg-white p-5 text-ink">
                    <div className="flex items-baseline justify-between">
                      <span className="text-3xl font-extrabold">#{o.token}</span>
                      <span className="text-xs font-semibold text-neutral-500">
                        {o.pay === "counter" && o.payment_status === "pending"
                          ? "Pay at counter"
                          : "Paid · UPI"}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-semibold">{o.customer_name}</p>
                    <ul className="mt-3 space-y-1 text-sm">
                      {o.items.map((l) => (
                        <li key={l.name + (l.notes ?? "")}>
                          <span className="font-bold">{l.qty}×</span> {l.name}
                          {l.notes && <span className="text-tray"> — {l.notes}</span>}
                        </li>
                      ))}
                    </ul>
                    <p className="mt-2 text-xs text-neutral-500">{inr(o.total)}</p>
                    {o.status !== "ready" && (
                      <button
                        onClick={() => advance(o)}
                        className="mt-4 w-full rounded-full bg-ink py-2.5 text-sm font-bold text-white"
                      >
                        {o.status === "new" ? "Start preparing" : "Mark ready"}
                      </button>
                    )}
                  </article>
                ))}
                {list.length === 0 && <p className="text-sm text-white/30">—</p>}
              </div>
            </section>
          );
        })}
      </div>
    </main>
  );
}
