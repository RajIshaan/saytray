"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase-browser";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const { error } = await supabaseBrowser().auth.signInWithPassword({ email, password });
    if (error) {
      setError(error.message);
      setBusy(false);
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <Link href="/" className="text-lg font-bold">
            SayTray
          </Link>
          <h1 className="mt-4 text-2xl font-extrabold">Log in</h1>
        </div>
        <form onSubmit={submit} className="space-y-4 rounded-2xl border border-line bg-white p-6">
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          <input
            type="email"
            required
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-line bg-ground px-3 py-2.5 text-sm outline-none focus:border-ink"
          />
          <input
            type="password"
            required
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-line bg-ground px-3 py-2.5 text-sm outline-none focus:border-ink"
          />
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-full bg-tray py-3 font-semibold text-white hover:bg-tray-dark disabled:opacity-50"
          >
            {busy ? "Logging in…" : "Log in"}
          </button>
        </form>
        <p className="mt-5 text-center text-sm text-neutral-600">
          New here?{" "}
          <Link href="/signup" className="font-semibold text-voice hover:underline">
            Set up your outlet
          </Link>
        </p>
      </div>
    </main>
  );
}
