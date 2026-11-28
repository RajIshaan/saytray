import Link from "next/link";
import { supabaseConfigured } from "@/lib/supabase-server";

function SetupBanner() {
  if (supabaseConfigured) return null;
  return (
    <div className="border-b border-amber-200 bg-amber-50 px-5 py-2.5 text-center text-sm text-amber-800">
      <strong>Setup mode.</strong> Supabase is not configured — pages load, but accounts, menus and
      orders won&apos;t work. Copy <code>.env.example</code> to <code>.env.local</code> and add your keys.
    </div>
  );
}

const steps = [
  ["1", "Sign up with outlet details and phone"],
  ["2", "Add items by hand or scan the menu (OCR)"],
  ["3", "Review what the scan found"],
  ["4", "Menu is sorted and filtered automatically"],
  ["5", "One QR generated for the whole outlet"],
  ["6", "Orders arrive with a token and a name"],
  ["7", "Choose where tokens are sent"],
  ["8", "Pay at month end by order count"],
];

const customerFlow = [
  ["C1", "Scan opens already listening. No sign-in, no table number"],
  ["C2", "Plain menu with filters, mic always in reach"],
  ["C3", "Talk to the agent: order, edit the cart, ask questions"],
  ["C4", "One screen: name and phone once, pay choice, Place order"],
  ["C5", "Token issued in order per outlet, shown and sent to the kitchen"],
];

export default function Home() {
  return (
    <main className="flex-1">
      <SetupBanner />
      <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5">
        <span className="text-lg font-bold tracking-tight">SayTray</span>
        <div className="flex items-center gap-3 text-sm">
          <Link href="/login" className="text-neutral-600 hover:text-ink">
            Log in
          </Link>
          <Link
            href="/signup"
            className="rounded-full bg-tray px-4 py-2 font-semibold text-white hover:bg-tray-dark"
          >
            Set up your outlet
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-5xl px-5 pb-14 pt-10 text-center">
        <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
          Guests scan, <span className="text-tray">talk</span>, and order.
          <br />
          You get a token, not a queue.
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-neutral-600">
          A restaurant signs up, builds a menu by typing or scanning it, and prints one QR.
          Guests scan, talk to the voice agent in Hindi, Hinglish or English, and pay online
          or at the counter with a token.
        </p>
        <div className="mt-7 flex items-center justify-center gap-3">
          <Link
            href="/signup"
            className="rounded-full bg-tray px-6 py-3 font-semibold text-white hover:bg-tray-dark"
          >
            Set up your outlet
          </Link>
          <span className="text-sm text-neutral-500">Free to start · pay per order, monthly</span>
        </div>
      </section>

      <section className="mx-auto grid max-w-5xl gap-4 px-5 pb-16 sm:grid-cols-2">
        <div className="rounded-2xl border border-line bg-white p-6">
          <h2 className="font-bold">Business app flow</h2>
          <ol className="mt-4 space-y-2.5 text-sm text-neutral-700">
            {steps.map(([n, s]) => (
              <li key={n} className="flex gap-3">
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-ink text-[11px] font-bold text-white">
                  {n}
                </span>
                {s}
              </li>
            ))}
          </ol>
        </div>
        <div className="rounded-2xl border border-line bg-white p-6">
          <h2 className="font-bold">Customer web flow</h2>
          <ol className="mt-4 space-y-2.5 text-sm text-neutral-700">
            {customerFlow.map(([n, s]) => (
              <li key={n} className="flex gap-3">
                <span className="mt-0.5 flex h-5 shrink-0 items-center justify-center rounded-full bg-voice px-2 text-[11px] font-bold text-white">
                  {n}
                </span>
                {s}
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-5 pb-20">
        <div className="flex flex-wrap gap-3 text-xs text-neutral-500">
          {[
            ["Ink", "#101216"],
            ["Tray", "#D63F08"],
            ["Voice", "#2442F5"],
            ["Paid", "#0B7A4B"],
            ["Ground", "#F6F6F4"],
          ].map(([name, hex]) => (
            <span key={hex} className="flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5">
              <span className="size-3 rounded-full" style={{ background: hex }} />
              {name} {hex}
            </span>
          ))}
        </div>
      </section>
    </main>
  );
}
