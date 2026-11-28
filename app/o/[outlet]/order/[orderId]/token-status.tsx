"use client";

import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase-browser";
import type { Order } from "@/lib/types";

const STEPS = [
  { key: "placed", label: "Order placed" },
  { key: "preparing", label: "Kitchen is preparing" },
  { key: "ready", label: "Ready, we will call your token" },
] as const;

export function TokenStatus({ orderId, initialStatus }: { orderId: string; initialStatus: Order["status"] }) {
  const [status, setStatus] = useState(initialStatus);

  useEffect(() => {
    const supabase = supabaseBrowser();
    const channel = supabase
      .channel(`order-${orderId}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "orders", filter: `id=eq.${orderId}` },
        (payload) => setStatus((payload.new as Order).status)
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [orderId]);

  const stage = status === "completed" ? 3 : status === "ready" ? 2 : status === "preparing" ? 1 : 0;

  return (
    <ol className="mt-5 space-y-3">
      {STEPS.map((s, i) => (
        <li key={s.key} className="flex items-center gap-3">
          <span
            className={`flex size-6 items-center justify-center rounded-full text-xs font-bold ${
              i <= stage ? "bg-paid text-white" : "border border-line bg-white text-neutral-400"
            }`}
          >
            {i < stage ? "✓" : i + 1}
          </span>
          <span className={`text-sm ${i <= stage ? "font-semibold" : "text-neutral-400"}`}>{s.label}</span>
        </li>
      ))}
    </ol>
  );
}
