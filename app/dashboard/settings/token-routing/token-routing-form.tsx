"use client";

import { useState } from "react";
import type { Routing } from "@/lib/types";

const CHANNELS: { key: keyof Routing; title: string; desc: string }[] = [
  { key: "push", title: "This phone", desc: "Notification with sound in the dashboard" },
  { key: "whatsapp", title: "WhatsApp", desc: "Kitchen group or manager number" },
  { key: "sms", title: "SMS", desc: "Text to the counter number" },
  { key: "printer", title: "Kitchen printer", desc: "Prints a slip over Bluetooth or Wi-Fi" },
  { key: "screen", title: "Kitchen screen", desc: "Open a live order board on any screen" },
];

export function TokenRoutingForm({ outletId, initial }: { outletId: string; initial: Routing }) {
  const [routing, setRouting] = useState<Routing>(initial);
  const [saved, setSaved] = useState(false);

  async function save(next: Routing) {
    setRouting(next);
    setSaved(false);
    await fetch("/api/outlets/routing", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ outletId, routing: next }),
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <div className="max-w-lg">
      <h1 className="text-xl font-extrabold">Where tokens go</h1>
      <p className="mt-1 text-sm text-neutral-500">
        Every new order creates a token. Pick one or more places to receive it.
      </p>

      <div className="mt-5 space-y-3">
        {CHANNELS.map(({ key, title, desc }) => (
          <label
            key={key}
            className="flex cursor-pointer items-center gap-4 rounded-2xl border border-line bg-white px-4 py-3.5"
          >
            <input
              type="checkbox"
              checked={Boolean(routing[key])}
              onChange={(e) => save({ ...routing, [key]: e.target.checked })}
              className="size-4"
            />
            <div>
              <p className="text-sm font-semibold">{title}</p>
              <p className="text-xs text-neutral-500">{desc}</p>
            </div>
          </label>
        ))}
      </div>

      {routing.whatsapp && (
        <div className="mt-4 rounded-2xl border border-line bg-white p-4">
          <label className="text-sm font-medium">WhatsApp number</label>
          <div className="mt-2 flex gap-2">
            <input
              type="tel"
              placeholder="91 90000 00000"
              defaultValue={routing.whatsapp_number ?? ""}
              onBlur={(e) => save({ ...routing, whatsapp_number: e.target.value })}
              className="flex-1 rounded-xl border border-line bg-ground px-3 py-2.5 text-sm outline-none focus:border-ink"
            />
            <button
              onClick={() => alert(`Test token queued for ${routing.whatsapp_number || "your number"}. Configure a WhatsApp provider to deliver it.`)}
              className="rounded-full bg-ink px-4 text-sm font-semibold text-white hover:opacity-90"
            >
              Send a test token
            </button>
          </div>
          <p className="mt-2 text-xs text-neutral-500">
            Delivery needs a WhatsApp provider — tokens always appear live on the Orders screen and
            the Kitchen screen.
          </p>
        </div>
      )}

      {saved && <p className="mt-3 text-sm font-medium text-paid">Saved</p>}
    </div>
  );
}
