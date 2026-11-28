import { headers } from "next/headers";
import { getOutlet } from "@/lib/get-outlet";
import QRCode from "qrcode";

export const dynamic = "force-dynamic";

export default async function QrPage() {
  const outlet = await getOutlet();
  if (!outlet) return <p className="text-sm text-neutral-600">Setting up…</p>;

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const url = `${proto}://${host}/o/${outlet.slug}`;

  const dataUrl = await QRCode.toDataURL(url, {
    width: 640,
    margin: 2,
    color: { dark: "#101216", light: "#ffffff" },
  });

  return (
    <div>
      <h1 className="text-xl font-extrabold">Your QR is ready</h1>
      <p className="mt-1 text-sm text-neutral-500">
        One code for the whole outlet. Paste it on tables and menu cards.
      </p>

      <div className="mt-6 grid gap-5 lg:grid-cols-[320px_1fr]">
        <div className="rounded-2xl border border-line bg-white p-6 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={dataUrl} alt={`SayTray QR for ${outlet.name}`} className="mx-auto w-full max-w-64 rounded-xl" />
          <p className="mt-4 break-all text-sm font-semibold text-voice">{url}</p>
          <a
            href={`/api/qr?url=${encodeURIComponent(url)}&size=1024`}
            download={`${outlet.slug}-qr.png`}
            className="mt-4 block w-full rounded-full bg-ink py-2.5 text-sm font-semibold text-white hover:opacity-90"
          >
            Download PNG
          </a>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-line bg-white p-5">
            <h2 className="font-bold">Print sheet</h2>
            <ol className="mt-3 space-y-3 text-sm text-neutral-700">
              <li className="flex gap-3">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-ground font-bold">1</span>
                <div>
                  <p className="font-semibold">Table stickers</p>
                  <p className="text-neutral-500">Sheet of round stickers, 6 to a page — print the PNG at 4 cm per sticker.</p>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-ground font-bold">2</span>
                <div>
                  <p className="font-semibold">Menu card corner</p>
                  <p className="text-neutral-500">Small square for printed menus — 2 cm with the words &ldquo;Scan &amp; order by voice&rdquo;.</p>
                </div>
              </li>
            </ol>
          </div>
          <div className="rounded-2xl border border-line bg-white p-5">
            <h2 className="font-bold">Test it</h2>
            <p className="mt-1 text-sm text-neutral-600">
              Scan the code with your phone, or open <span className="font-semibold">{url}</span> to see
              exactly what your guests see.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
