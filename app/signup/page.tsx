"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase-browser";

export default function SignupPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    city: "",
    phone: "",
    menuLanguage: "Hinglish",
    email: "",
    password: "",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm({ ...form, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const supabase = supabaseBrowser();
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!supabaseUrl) {
      setError(
        "Supabase is not configured in this server session. Restart the dev server so .env.local is loaded (npm run dev)."
      );
      setBusy(false);
      return;
    }
    let data: Awaited<ReturnType<typeof supabase.auth.signUp>>["data"];
    try {
      const result = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
      });
      if (result.error) {
        setError(result.error.message);
        setBusy(false);
        return;
      }
      data = result.data;
    } catch (fetchErr) {
      const cause = (fetchErr as Error & { cause?: { code?: string } }).cause?.code;
      setError(
        `Could not reach Supabase (${supabaseUrl}). ${cause ? `Reason: ${cause}. ` : ""}Check the URL, your network, or browser extensions blocking the request.`
      );
      setBusy(false);
      return;
    }
    const user = data.user;
    if (!user) {
      setError("Check your email to confirm the account, then log in.");
      setBusy(false);
      return;
    }
    const slug =
      form.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || `outlet-${Date.now()}`;

    const { error: insertError } = await supabase.from("outlets").insert({
      owner: user.id,
      name: form.name,
      slug,
      city: form.city,
      phone: form.phone,
      menu_language: form.menuLanguage,
    });
    if (insertError) {
      setError(insertError.message);
      setBusy(false);
      return;
    }
    router.push("/dashboard");
  }

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <Link href="/" className="text-lg font-bold">
            SayTray
          </Link>
          <h1 className="mt-4 text-2xl font-extrabold">Set up your outlet</h1>
          <p className="mt-2 text-sm text-neutral-600">
            Free to start. You pay at the end of each month, based on orders taken through
            SayTray.
          </p>
        </div>

        <form onSubmit={submit} className="space-y-4 rounded-2xl border border-line bg-white p-6">
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          <Field label="Restaurant or chain name" value={form.name} onChange={set("name")} required />
          <Field label="Outlet location" value={form.city} onChange={set("city")} />
          <Field label="Mobile number" value={form.phone} onChange={set("phone")} type="tel" />
          <div>
            <label className="mb-1.5 block text-sm font-medium">Menu language</label>
            <select
              value={form.menuLanguage}
              onChange={set("menuLanguage")}
              className="w-full rounded-xl border border-line bg-ground px-3 py-2.5 text-sm outline-none focus:border-ink"
            >
              {["Hinglish", "Hindi", "English", "Kannada", "Tamil", "Marathi", "Telugu"].map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </div>
          <Field label="Email" value={form.email} onChange={set("email")} type="email" required />
          <Field
            label="Password"
            value={form.password}
            onChange={set("password")}
            type="password"
            required
            minLength={6}
          />
          <p className="text-xs text-neutral-500">
            No hardware to buy. Your guests use their own phones.
          </p>
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-full bg-tray py-3 font-semibold text-white hover:bg-tray-dark disabled:opacity-50"
          >
            {busy ? "Setting up…" : "Create outlet"}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-neutral-600">
          Already on SayTray?{" "}
          <Link href="/login" className="font-semibold text-voice hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </main>
  );
}

function Field(props: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  const { label, ...rest } = props;
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium">{label}</label>
      <input
        {...rest}
        className="w-full rounded-xl border border-line bg-ground px-3 py-2.5 text-sm outline-none focus:border-ink"
      />
    </div>
  );
}
