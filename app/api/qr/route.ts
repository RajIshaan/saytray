import { NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";

/** GET /api/qr?url=...&size=1024 -> PNG of the outlet QR */
export async function GET(req: NextRequest) {
  const url = req.nextUrl.searchParams.get("url");
  const size = Math.min(2048, Math.max(256, Number(req.nextUrl.searchParams.get("size") ?? 1024)));
  if (!url || !/^https?:\/\//.test(url)) {
    return NextResponse.json({ error: "Missing or invalid url" }, { status: 400 });
  }
  const png = await QRCode.toBuffer(url, {
    type: "png",
    width: size,
    margin: 2,
    errorCorrectionLevel: "M",
    color: { dark: "#101216", light: "#ffffff" },
  });
  return new NextResponse(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Content-Disposition": `attachment; filename="saytray-qr.png"`,
    },
  });
}
