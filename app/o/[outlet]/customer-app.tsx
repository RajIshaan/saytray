"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { inr, type CartLine, type MenuItem, type Outlet } from "@/lib/types";
import { useRecorder } from "@/lib/use-recorder";

type View = "home" | "menu" | "voice" | "cart";
type Msg = { who: "bot" | "user"; text: string };

const FILTERS = ["All", "Veg", "Spicy", "Under ₹150", "Drinks"] as const;

export function CustomerApp({ outlet, menu }: { outlet: Outlet; menu: MenuItem[] }) {
  const router = useRouter();
  const [view, setView] = useState<View>("home");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");

  // voice agent state
  const [messages, setMessages] = useState<Msg[]>([
    { who: "bot", text: "Namaste! What would you like to eat?" },
  ]);
  const [thinking, setThinking] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [typed, setTyped] = useState("");
  const recorder = useRecorder();

  // checkout state
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [upsell, setUpsell] = useState<MenuItem | null>(null);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState("");
  const [payNotice, setPayNotice] = useState(false);

  const total = cart.reduce((s, l) => s + l.price * l.qty, 0);
  const cartCount = cart.reduce((s, l) => s + l.qty, 0);

  const filtered = useMemo(() => {
    return menu.filter((m) => {
      if (filter === "Veg") return m.veg;
      if (filter === "Spicy") return m.spice === "Spicy";
      if (filter === "Under ₹150") return m.price < 150;
      if (filter === "Drinks")
        return /drink|beverage|coffee|chai|tea|lassi|juice|shake/i.test(`${m.category} ${m.name}`);
      return true;
    });
  }, [menu, filter]);

  const dictionary = useMemo(
    () => Array.from(new Set([outlet.name, ...menu.map((m) => m.name), ...menu.map((m) => m.category)])),
    [menu, outlet.name]
  );

  const categories = useMemo(() => {
    const map = new Map<string, MenuItem[]>();
    for (const m of filtered) {
      if (!map.has(m.category)) map.set(m.category, []);
      map.get(m.category)!.push(m);
    }
    return Array.from(map.entries());
  }, [filtered]);

  function addToCart(m: MenuItem) {
    setCart((prev) => {
      const line = prev.find((l) => l.name === m.name && !l.notes);
      if (line) return prev.map((l) => (l === line ? { ...l, qty: l.qty + 1 } : l));
      return [...prev, { name: m.name, qty: 1, price: Number(m.price) }];
    });
  }

  function step(name: string, notes: string | undefined, delta: number) {
    setCart((prev) =>
      prev
        .map((l) =>
          l.name === name && (l.notes ?? "") === (notes ?? "") ? { ...l, qty: l.qty + delta } : l
        )
        .filter((l) => l.qty > 0)
    );
  }

  async function sendToAgent(text: string) {
    if (!text.trim()) return;
    setMessages((prev) => [...prev, { who: "user", text }]);
    setThinking(true);
    try {
      const res = await fetch("/api/voice/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ outletSlug: outlet.slug, text, cart }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Assistant unavailable");
      setCart(data.cart);
      setMessages((prev) => [...prev, { who: "bot", text: data.reply }]);
    } catch (e) {
      setMessages((prev) => [
        ...prev,
        { who: "bot", text: e instanceof Error ? e.message : "Sorry, could you repeat that?" },
      ]);
    } finally {
      setThinking(false);
    }
  }

  async function toggleMic() {
    if (recorder.recording) {
      setTranscribing(true);
      setView("voice");
      const wav = await recorder.stop();
      if (!wav) {
        setTranscribing(false);
        return;
      }
      const form = new FormData();
      form.append("audio", wav);
      form.append("dictionary", JSON.stringify(dictionary));
      try {
        const res = await fetch("/api/voice/transcribe", { method: "POST", body: form });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Could not hear you");
        setTranscribing(false);
        await sendToAgent(data.text);
      } catch (e) {
        setTranscribing(false);
        setMessages((prev) => [
          ...prev,
          { who: "bot", text: e instanceof Error ? e.message : "Could not hear you" },
        ]);
      }
    } else {
      try {
        await recorder.start();
      } catch {
        alert("Please allow microphone access to order by voice.");
      }
    }
  }

  function openCart() {
    // suggest a pairing once
    if (!upsell && menu.length > 0) {
      const dessert = menu.find((m) => /dessert|jamun|halwa|kulfi|ice/i.test(`${m.category} ${m.name}`));
      setUpsell(dessert ?? null);
    }
    setPayNotice(false);
    setView("cart");
  }

  async function placeOrder(pay: "online" | "counter") {
    if (!name.trim()) return;
    setPlacing(true);
    setError("");
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ outletSlug: outlet.slug, name, phone, items: cart, pay }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not place order");
      router.push(`/o/${outlet.slug}/order/${data.order.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not place order");
      setPlacing(false);
    }
  }

  const micActive = recorder.recording || transcribing || thinking;

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col bg-ground">
      {/* Header */}
      <header className="px-4 pb-2 pt-5">
        <h1 className="text-lg font-extrabold">{outlet.name}</h1>
        <p className="text-xs text-neutral-500">
          {view === "home" ? "No sign-in. Just say what you want." : "Browse or just tap the mic"}
        </p>
      </header>

      {/* ---------- HOME (scan lands here) ---------- */}
      {view === "home" && (
        <div className="flex flex-1 flex-col items-center justify-center px-6 pb-24 text-center">
          <MicButton active={micActive} level={recorder.level} onClick={toggleMic} size="lg" />
          <p className="mt-6 text-xl font-bold">{transcribing ? "Transcribing…" : recorder.recording ? "Listening…" : "Tap the mic and order"}</p>
          <p className="mt-2 text-sm text-neutral-500">
            Talk in Hindi, Kannada, Tamil, Marathi, Hinglish or English.
          </p>
          <div className="mt-6 w-full space-y-2">
            <p className="text-xs font-semibold text-neutral-400">TRY SAYING</p>
            {['"Ek masala dosa aur cold coffee"', '"Ek chai aur two samosa, less spicy"'].map((s) => (
              <button
                key={s}
                onClick={() => {
                  setView("voice");
                  sendToAgent(s.replace(/"/g, ""));
                }}
                className="w-full rounded-2xl border border-line bg-white px-4 py-3 text-sm text-neutral-700"
              >
                {s}
              </button>
            ))}
          </div>
          <button onClick={() => setView("menu")} className="mt-6 text-sm font-semibold text-voice">
            Or browse the menu →
          </button>
        </div>
      )}

      {/* ---------- MENU ---------- */}
      {view === "menu" && (
        <div className="flex-1 px-4 pb-32">
          <div className="mb-3 flex flex-wrap gap-2">
            {FILTERS.map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                  filter === f ? "bg-ink text-white" : "border border-line bg-white text-neutral-600"
                }`}
              >
                {f}
              </button>
            ))}
          </div>
          {categories.map(([cat, list]) => (
            <section key={cat} className="mb-5">
              <h2 className="mb-2 text-xs font-bold tracking-wide text-neutral-400">
                {cat.toUpperCase()} · {list.length}
              </h2>
              <div className="space-y-2">
                {list.map((m) => (
                  <div key={m.id} className="flex items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1.5 text-sm font-semibold">
                        <span className={`inline-block size-2 rounded-sm ${m.veg ? "bg-paid" : "bg-tray"}`} />
                        {m.name}
                      </p>
                      <p className="truncate text-xs text-neutral-500">{m.description}</p>
                      <p className="text-sm font-bold">{inr(m.price)}</p>
                    </div>
                    <CartStepper line={cart.find((l) => l.name === m.name && !l.notes)} onAdd={() => addToCart(m)} onStep={(d) => step(m.name, undefined, d)} />
                  </div>
                ))}
              </div>
            </section>
          ))}
          {menu.length === 0 && (
            <p className="rounded-2xl border border-line bg-white p-8 text-center text-sm text-neutral-500">
              The menu is being set up. Please check back soon!
            </p>
          )}
        </div>
      )}

      {/* ---------- VOICE AGENT ---------- */}
      {view === "voice" && (
        <div className="flex flex-1 flex-col px-4 pb-32">
          <div className="flex-1 space-y-3 overflow-y-auto py-2">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.who === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                    m.who === "user" ? "bg-voice text-white" : "border border-line bg-white"
                  }`}
                >
                  {m.who === "bot" && <p className="mb-0.5 text-[10px] font-bold text-tray">SayTray</p>}
                  {m.text}
                </div>
              </div>
            ))}
            {thinking && <p className="text-xs text-neutral-400">SayTray is thinking…</p>}
          </div>
          <div className="flex flex-wrap gap-2 py-2">
            {["What's popular?", "Less spicy", "Remove chai"].map((q) => (
              <button key={q} onClick={() => sendToAgent(q)} className="rounded-full border border-line bg-white px-3 py-1.5 text-xs text-neutral-600">
                {q}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ---------- CART + PAY ---------- */}
      {view === "cart" && (
        <div className="flex-1 px-4 pb-32">
          <h2 className="mb-1 text-lg font-extrabold">Your order</h2>
          <p className="mb-4 text-xs text-neutral-500">Change by voice — tap the mic below.</p>
          <div className="space-y-2">
            {cart.map((l) => (
              <div key={l.name + (l.notes ?? "")} className="rounded-2xl border border-line bg-white px-4 py-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">{l.name}</p>
                    {l.notes && <p className="text-xs text-neutral-500">{l.notes}</p>}
                    <p className="text-sm font-bold">{inr(l.price * l.qty)}</p>
                  </div>
                  <CartStepper line={l} onAdd={() => step(l.name, l.notes, 1)} onStep={(d) => step(l.name, l.notes, d)} />
                </div>
              </div>
            ))}
          </div>

          {upsell && !cart.some((l) => l.name === upsell.name) && (
            <div className="mt-4 rounded-2xl border border-dashed border-tray/40 bg-tray/5 p-4">
              <p className="text-xs font-semibold text-neutral-500">GOES WELL WITH YOUR ORDER</p>
              <div className="mt-2 flex items-center justify-between">
                <p className="text-sm font-semibold">
                  {upsell.name} · {inr(upsell.price)}
                </p>
                <div className="flex gap-2">
                  <button onClick={() => setUpsell(null)} className="rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold">
                    No
                  </button>
                  <button
                    onClick={() => {
                      addToCart(upsell);
                      setUpsell(null);
                    }}
                    className="rounded-full bg-tray px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Yes
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="mt-5 rounded-2xl border border-line bg-white p-4">
            <p className="text-sm font-bold">Who is this for? <span className="font-normal text-neutral-400">Asked once.</span></p>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name (e.g., Aarav)"
              className="mt-3 w-full rounded-xl border border-line bg-ground px-3 py-2.5 text-sm outline-none focus:border-ink"
            />
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Phone (for token updates, optional)"
              type="tel"
              className="mt-2 w-full rounded-xl border border-line bg-ground px-3 py-2.5 text-sm outline-none focus:border-ink"
            />
          </div>

          <div className="mt-4 flex items-center justify-between rounded-2xl border border-line bg-white px-4 py-3">
            <span className="text-sm font-semibold">Total</span>
            <span className="text-lg font-extrabold">{inr(total)}</span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <button
              onClick={() => setPayNotice(true)}
              className="rounded-full border border-line bg-white py-3 text-sm font-semibold text-neutral-400"
            >
              Pay by UPI now
            </button>
            <button
              onClick={() => placeOrder("counter")}
              disabled={placing || !name.trim()}
              className="rounded-full bg-tray py-3 text-sm font-semibold text-white hover:bg-tray-dark disabled:opacity-50"
            >
              Pay at counter
            </button>
          </div>
          {payNotice && (
            <p className="mt-3 rounded-xl bg-ground px-3 py-2.5 text-center text-xs text-neutral-500">
              💳 Online payment is under development — for now, please pay at the counter when
              you collect your order.
            </p>
          )}
          {!name.trim() && <p className="mt-2 text-center text-xs text-neutral-400">Add your name to place the order</p>}
          {error && <p className="mt-2 text-center text-sm text-red-600">{error}</p>}
        </div>
      )}

      {/* ---------- BOTTOM BAR ---------- */}
      <div className="sticky bottom-0 mt-auto border-t border-line bg-white/95 px-4 py-3 backdrop-blur">
        {view === "menu" && cartCount > 0 ? (
          <button
            onClick={openCart}
            className="flex w-full items-center justify-between rounded-full bg-tray px-5 py-3 text-sm font-semibold text-white"
          >
            <span>View cart</span>
            <span>{cartCount} item{cartCount > 1 ? "s" : ""} · {inr(total)}</span>
          </button>
        ) : view === "cart" ? (
          <button onClick={() => setView("voice")} className="w-full rounded-full border border-line py-3 text-sm font-semibold">
            Back to assistant
          </button>
        ) : (
          <div className="flex items-center gap-3">
            <MicButton active={micActive} level={recorder.level} onClick={toggleMic} />
            <p className="flex-1 text-sm text-neutral-500">
              {transcribing ? "Transcribing…" : recorder.recording ? "Listening… tap to stop" : thinking ? "Thinking…" : "Tap and tell us what you want"}
            </p>
            {view === "home" && (
              <button onClick={() => setView("menu")} className="text-sm font-semibold text-voice">
                Menu
              </button>
            )}
            {view === "voice" && cartCount > 0 && (
              <button onClick={openCart} className="rounded-full bg-tray px-4 py-2.5 text-sm font-semibold text-white">
                Cart · {cartCount}
              </button>
            )}
            {view === "voice" && cartCount === 0 && (
              <button onClick={() => setView("menu")} className="text-sm font-semibold text-voice">
                Menu
              </button>
            )}
          </div>
        )}
        {view === "voice" && !micActive && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendToAgent(typed);
              setTyped("");
            }}
            className="mt-2 flex gap-2"
          >
            <input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder="…or type below"
              className="flex-1 rounded-full border border-line bg-ground px-4 py-2.5 text-sm outline-none focus:border-ink"
            />
            <button type="submit" className="rounded-full bg-voice px-4 py-2.5 text-sm font-semibold text-white">
              Send
            </button>
          </form>
        )}
      </div>

      {/* nav dots (home/menu/voice) */}
      <nav className="sticky bottom-0 flex border-t border-line bg-white px-4 py-2 text-[11px] font-semibold text-neutral-400">
        <button onClick={() => setView("home")} className={`flex-1 py-1 ${view === "home" ? "text-tray" : ""}`}>Talk</button>
        <button onClick={() => setView("menu")} className={`flex-1 py-1 ${view === "menu" ? "text-tray" : ""}`}>Menu</button>
        <button onClick={() => setView("voice")} className={`flex-1 py-1 ${view === "voice" ? "text-tray" : ""}`}>Assistant</button>
      </nav>
    </div>
  );
}

function MicButton({
  active,
  level,
  onClick,
  size = "sm",
}: {
  active: boolean;
  level: number;
  onClick: () => void;
  size?: "sm" | "lg";
}) {
  const big = size === "lg";
  const scale = 1 + Math.min(0.18, level * 0.5);
  return (
    <button
      onClick={onClick}
      className={`flex items-center justify-center rounded-full text-white transition-transform ${
        active ? "bg-tray" : "bg-voice hover:opacity-90"
      } ${big ? "size-24" : "size-14"}`}
      style={active ? { transform: `scale(${scale})` } : undefined}
      aria-label={active ? "Stop" : "Talk"}
    >
      <MicIcon className={big ? "size-10" : "size-6"} />
    </button>
  );
}

function MicIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={className}>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </svg>
  );
}

function CartStepper({
  line,
  onAdd,
  onStep,
}: {
  line?: { qty: number };
  onAdd: () => void;
  onStep: (delta: number) => void;
}) {
  if (!line || line.qty === 0) {
    return (
      <button onClick={onAdd} className="rounded-full border border-tray px-4 py-1.5 text-xs font-bold text-tray hover:bg-tray/5">
        ADD
      </button>
    );
  }
  return (
    <div className="flex items-center gap-3 rounded-full bg-tray px-3 py-1.5 text-sm font-bold text-white">
      <button onClick={() => onStep(-1)} aria-label="Less">−</button>
      <span className="w-4 text-center">{line.qty}</span>
      <button onClick={onAdd} aria-label="More">+</button>
    </div>
  );
}
