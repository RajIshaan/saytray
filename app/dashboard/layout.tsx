import Link from "next/link";
import { getOutlet } from "@/lib/get-outlet";
import { supabaseConfigured } from "@/lib/supabase-server";

const tabs = [
  ["/dashboard", "Orders"],
  ["/dashboard/menu", "Menu"],
  ["/dashboard/qr", "QR"],
  ["/dashboard/billing", "Billing"],
];

export default async function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  const outlet = await getOutlet();

  return (
    <div className="flex min-h-screen flex-col">
      {!supabaseConfigured && (
        <div className="border-b border-amber-200 bg-amber-50 px-5 py-2.5 text-center text-sm text-amber-800">
          <strong>Setup mode.</strong> Supabase is not configured — add your keys to{" "}
          <code>.env.local</code> and restart to enable menus, orders and auth.
        </div>
      )}
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
          <div>
            <Link href="/dashboard" className="text-base font-extrabold">
              {outlet?.name ?? "SayTray"}
            </Link>
            {outlet && (
              <span className="ml-2 rounded-full bg-ground px-2 py-0.5 text-xs text-neutral-500">
                /o/{outlet.slug}
              </span>
            )}
          </div>
          <div className="flex items-center gap-4 text-sm">
            <Link
              href={`/dashboard/settings/token-routing`}
              className="text-neutral-500 hover:text-ink"
            >
              Token routing
            </Link>
            <Link href={`/kitchen/${outlet?.id ?? ""}`} className="text-neutral-500 hover:text-ink">
              Kitchen screen
            </Link>
          </div>
        </div>
        <nav className="mx-auto flex max-w-5xl gap-1 px-5">
          {tabs.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              className="rounded-t-lg px-4 py-2.5 text-sm font-medium text-neutral-600 hover:bg-ground hover:text-ink"
            >
              {label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-6">{children}</main>
    </div>
  );
}
