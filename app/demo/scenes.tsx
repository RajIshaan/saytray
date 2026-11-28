"use client";

import { useEffect, useState, type ReactNode } from "react";

/* ---------- shared bits ---------- */

function Stage({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden">
      <div className="d-blob absolute -left-48 top-1/4 size-[520px] rounded-full bg-tray/20 blur-[130px]" />
      <div
        className="d-blob absolute -right-48 bottom-1/4 size-[520px] rounded-full bg-voice/25 blur-[130px]"
        style={{ animationDelay: "-5s" }}
      />
      {children}
    </div>
  );
}

function Mic({ size = 40 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ width: size, height: size }}>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </svg>
  );
}

/** Counter that ticks up to `target`, respects pause, starts after `delay` ms. */
function useCount(target: number, dur = 1100, delay = 0, paused = false, initial = 0) {
  const [v, setV] = useState(initial);
  useEffect(() => {
    let armed = false;
    const step = Math.max(target / (dur / 30), 0.4);
    const to = setTimeout(() => (armed = true), delay);
    const iv = setInterval(() => {
      if (!armed || paused) return;
      setV((prev) => {
        const next = Math.min(target, prev + step);
        return next >= target ? target : next;
      });
    }, 30);
    return () => {
      clearTimeout(to);
      clearInterval(iv);
    };
  }, [target, dur, delay, paused]);
  return Math.round(v);
}

function Wordmark({ delay = 0, size = "text-8xl" }: { delay?: number; size?: string }) {
  const letters = "SayTray".split("");
  return (
    <h1 className={`${size} font-extrabold tracking-tight text-white`}>
      {letters.map((l, i) => (
        <span key={i} className="d-pop inline-block" style={{ animationDelay: `${delay + i * 70}ms` }}>
          {l}
        </span>
      ))}
      <span className="d-pop inline-block text-tray" style={{ animationDelay: `${delay + letters.length * 70}ms` }}>
        .
      </span>
    </h1>
  );
}

/* ---------- 1. intro (6s) ---------- */

export function IntroScene() {
  return (
    <Stage>
      <div className="flex flex-col items-center gap-6 text-center">
        <Wordmark delay={200} />
        <p className="d-up text-2xl font-medium text-white/70" style={{ animationDelay: "900ms" }}>
          Guests scan. Talk. <span className="text-tray">Order.</span>
        </p>
        <p className="d-up text-sm uppercase tracking-[0.35em] text-white/35" style={{ animationDelay: "1600ms" }}>
          Voice-first ordering for restaurants
        </p>
      </div>
    </Stage>
  );
}

/* ---------- 2. problem (8s) ---------- */

export function ProblemScene() {
  const lines = [
    { t: "Friday, 8 pm.", s: "The queue is out the door." },
    { t: "Diners wait in line.", s: "Staff juggle calls and table confusion." },
    { t: "Wrong orders. Lost tokens.", s: "Every mistake costs a table turn." },
  ];
  return (
    <Stage>
      <div className="flex max-w-4xl flex-col gap-9">
        {lines.map((l, i) => (
          <div key={i} className="d-l" style={{ animationDelay: `${400 + i * 2100}ms` }}>
            <p className="text-5xl font-extrabold text-white">{l.t}</p>
            <p className="mt-2 text-2xl text-white/50">{l.s}</p>
          </div>
        ))}
      </div>
    </Stage>
  );
}

/* ---------- 3. solution (7s) ---------- */

export function SolutionScene() {
  return (
    <Stage>
      <div className="flex flex-col items-center gap-8 text-center">
        <p className="d-up text-6xl font-extrabold text-white" style={{ animationDelay: "300ms" }}>
          One QR code.
        </p>
        <p className="d-up text-6xl font-extrabold text-tray" style={{ animationDelay: "1400ms" }}>
          One conversation.
        </p>
        <div className="d-up mt-2 flex items-center gap-4 text-white/50" style={{ animationDelay: "2600ms" }}>
          <span className="rounded-full border border-white/15 px-5 py-2 text-lg">No app</span>
          <span className="rounded-full border border-white/15 px-5 py-2 text-lg">No hardware</span>
          <span className="rounded-full border border-white/15 px-5 py-2 text-lg">No kiosk</span>
        </div>
      </div>
    </Stage>
  );
}

/* ---------- 4. menu builder (10s) ---------- */

const MENU_ROWS = [
  { name: "Masala Dosa", price: 95, chips: ["Main course", "Veg", "Spicy"], soldOut: false },
  { name: "Cold Coffee", price: 99, chips: ["Beverages", "Veg"], soldOut: false },
  { name: "Butter Chicken", price: 320, chips: ["Main course", "Bestseller"], soldOut: false },
  { name: "Gulab Jamun", price: 60, chips: ["Dessert", "Veg"], soldOut: true },
];

export function MenuScene() {
  return (
    <Stage>
      <div className="w-full max-w-2xl">
        <p className="d-up mb-5 text-center text-2xl font-bold text-white/70" style={{ animationDelay: "200ms" }}>
          Set up the menu in <span className="text-tray">minutes</span> — type a name and a price.
        </p>
        <div className="d-up rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur" style={{ animationDelay: "700ms" }}>
          {MENU_ROWS.map((r, i) => (
            <div
              key={r.name}
              className="d-r flex items-center justify-between border-b border-white/10 py-4 last:border-0"
              style={{ animationDelay: `${1400 + i * 1200}ms` }}
            >
              <div>
                <p className="text-xl font-bold text-white">
                  {r.name}
                  {r.soldOut && (
                    <span className="ml-3 rounded-full bg-white/10 px-2.5 py-0.5 align-middle text-xs font-semibold text-white/60">
                      Sold out today
                    </span>
                  )}
                </p>
                <p className="mt-1 flex gap-2">
                  {r.chips.map((c) => (
                    <span key={c} className="rounded-full bg-voice/20 px-2.5 py-0.5 text-xs font-medium text-voice">
                      {c}
                    </span>
                  ))}
                </p>
              </div>
              <p className="text-xl font-extrabold text-tray">₹{r.price}</p>
            </div>
          ))}
        </div>
        <p className="d-up mt-5 text-center text-lg text-paid" style={{ animationDelay: "6600ms" }}>
          ✓ Category, veg and spice level — suggested as you type. Live at every table instantly.
        </p>
      </div>
    </Stage>
  );
}

/* ---------- 5. QR (8s) ---------- */

function QrMock() {
  const N = 17;
  const cells: boolean[] = [];
  for (let i = 0; i < N * N; i++) cells.push(((i * 73) % 97) % 3 !== 0);
  const finder = (x: number, y: number) =>
    (x < 5 && y < 5) || (x > N - 6 && y < 5) || (x < 5 && y > N - 6);
  return (
    <div className="d-pop relative rounded-2xl bg-white p-5 shadow-2xl" style={{ animationDelay: "500ms" }}>
      <div className="grid gap-px" style={{ gridTemplateColumns: `repeat(${N}, 12px)` }}>
        {cells.map((on, i) => {
          const x = i % N;
          const y = Math.floor(i / N);
          return <div key={i} className={`size-3 ${finder(x, y) || on ? "bg-ink" : "bg-white"}`} />;
        })}
      </div>
      <div className="d-scan absolute inset-x-5 h-0.5 rounded bg-voice" />
    </div>
  );
}

export function QrScene() {
  return (
    <Stage>
      <div className="flex items-center gap-16">
        <QrMock />
        <div className="max-w-md">
          <p className="d-r text-5xl font-extrabold text-white" style={{ animationDelay: "1200ms" }}>
            One code.
            <br />
            <span className="text-tray">Every table.</span>
          </p>
          <p className="d-r mt-4 text-xl text-white/50" style={{ animationDelay: "2200ms" }}>
            Print it once. Stick it on the tables, the menu cards, the wall.
          </p>
          <p className="d-r mt-6 text-lg font-semibold text-voice" style={{ animationDelay: "3400ms" }}>
            A scan opens the ordering page instantly — no sign-in, no app store.
          </p>
        </div>
      </div>
    </Stage>
  );
}

/* ---------- 6. voice order (15s) ---------- */

const CHAT: { who: "user" | "bot"; text: string }[] = [
  { who: "bot", text: "Namaste! What would you like to eat?" },
  { who: "user", text: "Ek masala dosa, extra crispy. Pyaaz mat daalna." },
  { who: "bot", text: "Added 1 Masala Dosa · extra crispy · no onion — ₹95" },
  { who: "user", text: "Cold coffee aur ek chai bhi." },
  { who: "bot", text: "Added Cold Coffee ₹99 and Masala Chai ₹30. Total ₹224." },
  { who: "user", text: "Kya gulab jamun fresh hai?" },
  { who: "bot", text: "Yes — made this morning. Say \"place order\" when ready." },
];

export function VoiceScene() {
  return (
    <Stage>
      <div className="flex items-center gap-14">
        {/* phone */}
        <div className="d-pop relative h-[560px] w-[290px] rounded-[2.6rem] border-4 border-white/15 bg-black/60 p-3 shadow-2xl" style={{ animationDelay: "300ms" }}>
          <div className="mx-auto mb-2 h-1.5 w-20 rounded-full bg-white/20" />
          <div className="flex h-[480px] flex-col rounded-2xl bg-ground p-3">
            <p className="px-1 pb-2 text-sm font-extrabold text-ink">Ravi&apos;s Tiffin Room</p>
            <div className="flex flex-1 flex-col justify-end gap-2 overflow-hidden">
              {CHAT.map((m, i) => (
                <div key={i} className={`flex ${m.who === "user" ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`d-up max-w-[85%] rounded-2xl px-3 py-2 text-[13px] leading-snug ${
                      m.who === "user" ? "rounded-br-md bg-voice text-white" : "rounded-bl-md border border-black/5 bg-white text-ink"
                    }`}
                    style={{ animationDelay: `${600 + i * 1900}ms` }}
                  >
                    {m.text}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-2 flex items-center justify-center pb-1">
              <div className="d-pulse flex size-14 items-center justify-center rounded-full bg-voice text-white">
                <Mic size={26} />
              </div>
            </div>
          </div>
        </div>
        {/* kinetic captions */}
        <div className="max-w-lg">
          <p className="d-r text-5xl font-extrabold text-white" style={{ animationDelay: "900ms" }}>
            The guest just <span className="text-voice">talks.</span>
          </p>
          <p className="d-r mt-3 text-2xl text-white/55" style={{ animationDelay: "2200ms" }}>
            Hindi. Hinglish. English.
          </p>
          <p className="d-r mt-8 text-xl leading-relaxed text-white/70" style={{ animationDelay: "4200ms" }}>
            Cooking notes, customisations, questions — all by voice.
          </p>
          <p className="d-r mt-4 text-xl leading-relaxed text-white/70" style={{ animationDelay: "7600ms" }}>
            Grounded in the restaurant&apos;s live menu, so it <span className="text-tray font-semibold">never invents a dish.</span>
          </p>
          <p className="d-r mt-10 flex items-center gap-3 text-lg text-white/40" style={{ animationDelay: "10800ms" }}>
            <span className="d-pulse inline-flex size-10 items-center justify-center rounded-full bg-voice text-white">
              <Mic size={18} />
            </span>
            Speech-to-text tuned with the restaurant&apos;s own dish names.
          </p>
        </div>
      </div>
    </Stage>
  );
}

/* ---------- 7. cart + name (9s) ---------- */

const CART = [
  { name: "Masala Dosa", note: "extra crispy · no onion", price: 95 },
  { name: "Cold Coffee", note: "", price: 99 },
  { name: "Masala Chai", note: "less sweet", price: 30 },
];
const CART_TOTAL = CART.reduce((s, l) => s + l.price, 0);

export function CartScene({ paused, instant }: { paused: boolean; instant?: boolean }) {
  const [nameLen, setNameLen] = useState(instant ? 5 : 0);
  useEffect(() => {
    const iv = setInterval(() => {
      if (paused || instant) return;
      setNameLen((n) => (n >= 5 ? 5 : n + 1));
    }, 160);
    return () => clearInterval(iv);
  }, [paused, instant]);
  const total = useCount(CART_TOTAL, 1200, 2200, paused || !!instant, instant ? CART_TOTAL : 0);

  return (
    <Stage>
      <div className="d-up w-full max-w-xl" style={{ animationDelay: "200ms" }}>
        <div className="rounded-3xl border border-white/10 bg-white/5 p-7 backdrop-blur">
          <p className="text-2xl font-extrabold text-white">Your order</p>
          <div className="mt-4 space-y-3">
            {CART.map((l, i) => (
              <div key={l.name} className="d-r flex items-center justify-between rounded-2xl bg-white/10 px-5 py-3.5" style={{ animationDelay: `${600 + i * 500}ms` }}>
                <div>
                  <p className="text-lg font-bold text-white">{l.name}</p>
                  {l.note && <p className="text-sm text-white/45">{l.note}</p>}
                </div>
                <div className="flex items-center gap-4">
                  <span className="rounded-full bg-tray px-3 py-1 text-sm font-bold text-white">− 1 +</span>
                  <span className="text-lg font-bold text-white">₹{l.price}</span>
                </div>
              </div>
            ))}
          </div>
          <div className="d-up mt-5 flex items-center justify-between rounded-2xl bg-voice/15 px-5 py-4" style={{ animationDelay: "2300ms" }}>
            <span className="text-lg font-semibold text-white/70">Total</span>
            <span className="text-3xl font-extrabold text-white">₹{total}</span>
          </div>
          <div className="d-up mt-5" style={{ animationDelay: "3400ms" }}>
            <p className="text-sm font-semibold uppercase tracking-widest text-white/40">Who is this for? · asked once</p>
            <div className="mt-2 rounded-xl border border-voice/50 bg-black/30 px-4 py-3 text-2xl font-bold text-white">
              {"Aarav".slice(0, nameLen)}
              <span className="d-caret ml-1 inline-block h-6 w-1 translate-y-1 bg-voice" />
            </div>
          </div>
          <div className="d-up mt-5 grid grid-cols-2 gap-3" style={{ animationDelay: "4600ms" }}>
            <span className="rounded-full border border-white/15 py-3 text-center text-lg font-semibold text-white/40">
              Pay by UPI · soon
            </span>
            <span className="rounded-full bg-tray py-3 text-center text-lg font-bold text-white shadow-lg shadow-tray/40">
              Pay at counter
            </span>
          </div>
        </div>
      </div>
    </Stage>
  );
}

/* ---------- 8. token (9s) ---------- */

export function TokenScene({ paused, instant }: { paused: boolean; instant?: boolean }) {
  const token = useCount(14, 1400, 500, paused || !!instant, instant ? 14 : 0);
  const steps = ["Order placed", "Kitchen is preparing", "Ready — we call your token"];
  return (
    <Stage>
      <div className="flex items-center gap-16">
        <div className="text-center">
          <p className="d-up text-sm font-bold uppercase tracking-[0.3em] text-white/40" style={{ animationDelay: "200ms" }}>
            Your token
          </p>
          <p className="d-pop text-[9rem] font-extrabold leading-none tracking-tight text-white" style={{ animationDelay: "400ms" }}>
            <span className="text-tray">#{token}</span>
          </p>
          <p className="d-up mt-2 text-3xl font-bold text-white" style={{ animationDelay: "1400ms" }}>
            Aarav
          </p>
          <p className="d-up mt-4 inline-block rounded-full bg-paid/20 px-5 py-2 text-lg font-semibold text-paid" style={{ animationDelay: "2200ms" }}>
            Pay ₹224 at the counter
          </p>
        </div>
        <div className="space-y-5">
          {steps.map((s, i) => (
            <div key={s} className="d-r flex items-center gap-4" style={{ animationDelay: `${2800 + i * 1400}ms` }}>
              <span className="flex size-10 items-center justify-center rounded-full bg-paid text-lg font-bold text-white">✓</span>
              <span className="text-2xl font-semibold text-white">{s}</span>
            </div>
          ))}
          <p className="d-up pt-2 text-lg text-white/40" style={{ animationDelay: "7400ms" }}>
            The guest watches the status live — no hovering at the counter.
          </p>
        </div>
      </div>
    </Stage>
  );
}

/* ---------- 9. restaurant side (9s) ---------- */

const BOARD = [
  { token: "#11", name: "Meera", items: "2 Idli Sambar", status: "Preparing" },
  { token: "#12", name: "Kabir", items: "1 Thali, 1 Lassi", status: "Preparing" },
  { token: "#13", name: "Ishita", items: "3 Chole Bhature", status: "Ready" },
];
const NEW_ROW = { token: "#14", name: "Aarav", items: "1 Dosa, 1 Coffee, 1 Chai", status: "New" };

export function OrdersScene() {
  return (
    <Stage>
      <div className="w-full max-w-3xl">
        <p className="d-up mb-5 flex items-center gap-3 text-3xl font-extrabold text-white" style={{ animationDelay: "200ms" }}>
          Restaurant side
          <span className="d-flash rounded-full bg-paid px-3 py-1 text-sm font-bold">● LIVE</span>
        </p>
        <div className="rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur">
          {BOARD.map((r) => (
            <div key={r.token} className="d-r flex items-center justify-between border-b border-white/10 py-4" style={{ animationDelay: "700ms" }}>
              <p className="w-20 text-2xl font-extrabold text-white">{r.token}</p>
              <p className="w-28 text-lg font-semibold text-white/80">{r.name}</p>
              <p className="flex-1 text-lg text-white/50">{r.items}</p>
              <span className="rounded-full bg-voice/20 px-4 py-1 text-sm font-semibold text-voice">{r.status}</span>
            </div>
          ))}
          <div
            className="d-r flex items-center justify-between rounded-2xl bg-tray/15 py-4 pl-4 pr-3 ring-1 ring-tray/50"
            style={{ animationDelay: "3000ms" }}
          >
            <p className="w-20 text-2xl font-extrabold text-tray">{NEW_ROW.token}</p>
            <p className="w-28 text-lg font-semibold text-white">{NEW_ROW.name}</p>
            <p className="flex-1 text-lg text-white/70">{NEW_ROW.items}</p>
            <span className="d-flash rounded-full bg-tray px-4 py-1 text-sm font-bold text-white">NEW</span>
          </div>
        </div>
        <p className="d-up mt-5 text-center text-xl text-white/55" style={{ animationDelay: "5200ms" }}>
          Lands the <span className="font-bold text-white">second</span> it&apos;s placed — realtime, token, name, items.
        </p>
        <p className="d-up mt-2 text-center text-lg text-paid" style={{ animationDelay: "6600ms" }}>
          Plus a big-token kitchen screen for the line.
        </p>
      </div>
    </Stage>
  );
}

/* ---------- 10. billing (7s) ---------- */

export function BillingScene({ paused, instant }: { paused: boolean; instant?: boolean }) {
  const orders = useCount(412, 1600, 800, paused || !!instant, instant ? 412 : 0);
  const bill = useCount(1236, 1600, 2200, paused || !!instant, instant ? 1236 : 0);
  return (
    <Stage>
      <div className="flex flex-col items-center gap-8 text-center">
        <p className="d-up text-4xl font-bold text-white/70" style={{ animationDelay: "200ms" }}>
          No subscription. Pay <span className="text-tray">per order.</span>
        </p>
        <div className="d-pop flex items-baseline gap-3" style={{ animationDelay: "1000ms" }}>
          <span className="text-8xl font-extrabold text-tray">₹3</span>
          <span className="text-2xl text-white/50">/ order</span>
        </div>
        <div className="d-up flex items-center gap-4 text-3xl font-bold text-white" style={{ animationDelay: "2400ms" }}>
          <span>× {orders} orders</span>
          <span className="text-white/30">=</span>
          <span className="text-paid">₹{bill} / month</span>
        </div>
        <p className="d-up text-lg text-white/40" style={{ animationDelay: "4000ms" }}>
          That&apos;s it. Menu, QR, voice ordering, realtime board, kitchen screen — included.
        </p>
      </div>
    </Stage>
  );
}

/* ---------- 11. outro (7s) ---------- */

export function OutroScene() {
  return (
    <Stage>
      <div className="flex flex-col items-center gap-7 text-center">
        <Wordmark delay={200} size="text-9xl" />
        <p className="d-up text-3xl font-semibold text-white/80" style={{ animationDelay: "1100ms" }}>
          A <span className="text-tray">token</span>, not a queue.
        </p>
        <div className="d-up mt-2 flex items-center gap-5 text-lg text-white/40" style={{ animationDelay: "2300ms" }}>
          <span>Voice ordering</span>
          <span className="text-tray">·</span>
          <span>One QR</span>
          <span className="text-tray">·</span>
          <span>Realtime kitchen</span>
          <span className="text-tray">·</span>
          <span>Token + name</span>
        </div>
      </div>
    </Stage>
  );
}
