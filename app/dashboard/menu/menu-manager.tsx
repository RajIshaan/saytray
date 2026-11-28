"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { inr, type MenuItem } from "@/lib/types";

type Draft = {
  name: string;
  price: string;
  category: string;
  veg: boolean;
  spice: "Mild" | "Medium" | "Spicy";
  description: string;
};

const emptyDraft: Draft = { name: "", price: "", category: "", veg: true, spice: "Mild", description: "" };

const FILTERS = ["All", "Veg", "Non-veg", "Spicy", "Under ₹150"] as const;

export function MenuManager({ outletId, initialItems }: { outletId: string; initialItems: MenuItem[] }) {
  const [items, setItems] = useState<MenuItem[]>(initialItems);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const [scanItems, setScanItems] = useState<MenuItem[] | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const categories = useMemo(() => {
    const map = new Map<string, MenuItem[]>();
    for (const it of items) {
      if (!map.has(it.category)) map.set(it.category, []);
      map.get(it.category)!.push(it);
    }
    return Array.from(map.entries());
  }, [items]);

  const visible = (list: MenuItem[]) =>
    list.filter((it) => {
      if (filter === "Veg") return it.veg;
      if (filter === "Non-veg") return !it.veg;
      if (filter === "Spicy") return it.spice === "Spicy";
      if (filter === "Under ₹150") return it.price < 150;
      return true;
    });

  async function addItem(e: React.FormEvent) {
    e.preventDefault();
    const price = Number(draft.price);
    if (!draft.name.trim() || !price) return;
    const category = draft.category.trim() || guessCategory(draft.name);
    const res = await fetch("/api/menu/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        outlet_id: outletId,
        name: draft.name.trim(),
        price,
        category,
        veg: draft.veg,
        spice: draft.spice,
        description: draft.description.trim(),
      }),
    });
    const { item } = await res.json();
    if (item) {
      setItems((prev) => [...prev, item]);
      setDraft(emptyDraft);
    }
  }

  async function toggleAvailable(item: MenuItem) {
    const available = !item.available;
    setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, available } : x)));
    await fetch("/api/menu/items", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, available }),
    });
  }

  async function removeItem(id: string) {
    setItems((prev) => prev.filter((x) => x.id !== id));
    await fetch(`/api/menu/items?id=${id}`, { method: "DELETE" });
  }

  async function scanMenu(files: FileList) {
    setScanning(true);
    setScanError("");
    const form = new FormData();
    form.append("outletId", outletId);
    Array.from(files)
      .slice(0, 5)
      .forEach((f) => form.append("images", f));
    const res = await fetch("/api/menu/scan", { method: "POST", body: form });
    const data = await res.json();
    if (!res.ok) {
      setScanError(data.error ?? "Scan failed");
      setScanning(false);
      return;
    }
    const found: MenuItem[] = (data.items ?? []).map(
      (x: Partial<MenuItem>, i: number): MenuItem => ({
        id: `scan-${i}`,
        outlet_id: outletId,
        name: x.name ?? "",
        description: x.description ?? "",
        price: Number(x.price) || 0,
        category: x.category || guessCategory(x.name ?? ""),
        veg: x.veg ?? true,
        spice: x.spice ?? "Mild",
        tags: [],
        available: true,
        sort: i,
      })
    );
    setScanItems(found);
    setScanning(false);
  }

  async function createFromScan() {
    if (!scanItems) return;
    for (const it of scanItems) {
      const { id, ...body } = it;
      void id;
      const res = await fetch("/api/menu/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const { item } = await res.json();
      if (item) setItems((prev) => [...prev, item]);
    }
    setScanItems(null);
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-extrabold">
          Menu <span className="text-sm font-medium text-neutral-500">{items.length} items · sorted automatically</span>
        </h1>
        <Link
          href="/dashboard/qr"
          className="rounded-full bg-tray px-4 py-2 text-sm font-semibold text-white hover:bg-tray-dark"
        >
          Get your QR code
        </Link>
      </div>

      {/* Filter chips */}
      <div className="mb-5 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${
              filter === f ? "bg-ink text-white" : "border border-line bg-white text-neutral-600 hover:bg-ground"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        {/* Items grouped by category */}
        <div className="space-y-5">
          {categories.map(([cat, list]) => (
            <section key={cat}>
              <h2 className="mb-2 text-sm font-bold text-neutral-500">
                {cat} · {visible(list).length}
              </h2>
              <div className="space-y-2">
                {visible(list).map((it) => (
                  <div
                    key={it.id}
                    className="flex items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className={`text-sm font-semibold ${it.available ? "" : "text-neutral-400 line-through"}`}>
                        {it.name}
                      </p>
                      <p className="text-xs text-neutral-500">
                        {inr(it.price)} · {it.spice} · {it.veg ? "Veg" : "Non-veg"}
                        {!it.available && " · sold out today"}
                      </p>
                    </div>
                    <button
                      onClick={() => toggleAvailable(it)}
                      className="rounded-full border border-line px-3 py-1 text-xs font-medium hover:bg-ground"
                    >
                      {it.available ? "Sold out" : "Back on"}
                    </button>
                    <button
                      onClick={() => removeItem(it.id)}
                      className="text-xs text-neutral-400 hover:text-red-600"
                    >
                      Delete
                    </button>
                  </div>
                ))}
                {visible(list).length === 0 && <p className="text-sm text-neutral-400">No items match this filter</p>}
              </div>
            </section>
          ))}
          {items.length === 0 && (
            <div className="rounded-2xl border border-line bg-white p-10 text-center text-sm text-neutral-500">
              No items yet. Add your first dish on the right, or scan your printed menu.
            </div>
          )}
        </div>

        {/* Add / scan panel */}
        <div className="space-y-4">
          <form onSubmit={addItem} className="space-y-3 rounded-2xl border border-line bg-white p-4">
            <h2 className="font-bold">Add items by hand</h2>
            <input
              required
              placeholder="Dish name"
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              className="w-full rounded-xl border border-line bg-ground px-3 py-2.5 text-sm outline-none focus:border-ink"
            />
            <input
              required
              type="number"
              min={1}
              placeholder="Price ₹"
              value={draft.price}
              onChange={(e) => setDraft({ ...draft, price: e.target.value })}
              className="w-full rounded-xl border border-line bg-ground px-3 py-2.5 text-sm outline-none focus:border-ink"
            />
            <input
              placeholder="Category (suggested as you type)"
              value={draft.category}
              onChange={(e) => setDraft({ ...draft, category: e.target.value })}
              className="w-full rounded-xl border border-line bg-ground px-3 py-2.5 text-sm outline-none focus:border-ink"
            />
            <input
              placeholder="Short description (optional)"
              value={draft.description}
              onChange={(e) => setDraft({ ...draft, description: e.target.value })}
              className="w-full rounded-xl border border-line bg-ground px-3 py-2.5 text-sm outline-none focus:border-ink"
            />
            <div className="flex items-center gap-2 text-sm">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={draft.veg}
                  onChange={(e) => setDraft({ ...draft, veg: e.target.checked })}
                />
                Veg
              </label>
              <select
                value={draft.spice}
                onChange={(e) => setDraft({ ...draft, spice: e.target.value as Draft["spice"] })}
                className="ml-auto rounded-lg border border-line bg-ground px-2 py-1.5 text-sm"
              >
                {["Mild", "Medium", "Spicy"].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>
            <button type="submit" className="w-full rounded-full bg-ink py-2.5 text-sm font-semibold text-white hover:opacity-90">
              Add item
            </button>
          </form>

          <div className="rounded-2xl border border-line bg-white p-4">
            <h2 className="font-bold">Scan your menu</h2>
            <p className="mt-1 text-xs text-neutral-500">
              Take photos of your printed menu or upload them. We read the names, prices and sections.
            </p>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={(e) => e.target.files && scanMenu(e.target.files)}
            />
            <button
              onClick={() => fileRef.current?.click()}
              disabled={scanning}
              className="mt-3 w-full rounded-full border border-ink py-2.5 text-sm font-semibold hover:bg-ground disabled:opacity-50"
            >
              {scanning ? "Reading menu…" : "Camera / photo"}
            </button>
            {scanError && <p className="mt-2 text-xs text-red-600">{scanError}</p>}
          </div>
        </div>
      </div>

      {/* Scan review overlay */}
      {scanItems && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-6">
          <div className="max-h-[85vh] w-full max-w-lg overflow-auto rounded-t-2xl bg-white p-5 sm:rounded-2xl">
            <h2 className="text-lg font-extrabold">We found {scanItems.length} items</h2>
            <p className="mt-1 text-sm text-neutral-500">
              Check the rows, then create your menu. You can fix them later too.
            </p>
            <div className="my-4 space-y-2">
              {scanItems.map((it, i) => (
                <div key={i} className="flex items-center gap-2 rounded-xl border border-line px-3 py-2">
                  <input
                    value={it.name}
                    onChange={(e) =>
                      setScanItems((prev) =>
                        prev!.map((x, j) => (j === i ? { ...x, name: e.target.value } : x))
                      )
                    }
                    className={`min-w-0 flex-1 bg-transparent text-sm font-medium outline-none ${
                      it.name ? "" : "bg-red-50"
                    }`}
                  />
                  <input
                    type="number"
                    value={it.price || ""}
                    onChange={(e) =>
                      setScanItems((prev) =>
                        prev!.map((x, j) => (j === i ? { ...x, price: Number(e.target.value) } : x))
                      )
                    }
                    className={`w-20 rounded-lg border border-line bg-ground px-2 py-1 text-sm ${
                      it.price ? "" : "border-red-400"
                    }`}
                  />
                  <input
                    value={it.category}
                    onChange={(e) =>
                      setScanItems((prev) =>
                        prev!.map((x, j) => (j === i ? { ...x, category: e.target.value } : x))
                      )
                    }
                    className="w-24 rounded-lg border border-line bg-ground px-2 py-1 text-xs"
                  />
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setScanItems(null)}
                className="flex-1 rounded-full border border-line py-2.5 text-sm font-semibold hover:bg-ground"
              >
                Cancel
              </button>
              <button
                onClick={createFromScan}
                className="flex-1 rounded-full bg-tray py-2.5 text-sm font-semibold text-white hover:bg-tray-dark"
              >
                Create menu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function guessCategory(name: string) {
  const n = name.toLowerCase();
  if (/dosa|idli|vada|uttapam|sambar/.test(n)) return "South Indian";
  if (/roll|wrap|shawarma|kathi/.test(n)) return "Rolls and wraps";
  if (/coffee|chai|tea|lassi|juice|cola|soda|shake/.test(n)) return "Drinks";
  if (/biryani|rice|pulao/.test(n)) return "Rice";
  if (/pav|misal|vada pav|samosa|chaat/.test(n)) return "Street food";
  if (/jamun|halwa|kulfi|ice|gulab|payasam/.test(n)) return "Desserts";
  return "Others";
}
