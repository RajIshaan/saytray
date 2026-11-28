import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-server";

/**
 * POST multipart/form-data: { outletId, images: File[] }
 * OCR of printed menus via Groq's vision model (optional feature: needs GROQ_API_KEY).
 * Returns candidate items for the Scan review screen.
 */
export async function POST(req: NextRequest) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Menu scan needs GROQ_API_KEY. Add items by hand meanwhile." },
      { status: 501 }
    );
  }

  try {
    const form = await req.formData();
    const outletId = form.get("outletId") as string | null;
    const files = form.getAll("images").filter((f): f is File => f instanceof File);
    if (!outletId || files.length === 0) {
      return NextResponse.json({ error: "Missing outlet or images" }, { status: 400 });
    }

    const baseUrl = process.env.GROQ_BASE_URL || "https://api.groq.com/openai/v1";
    const model = process.env.GROQ_VISION_MODEL || "meta-llama/llama-4-scout-17b-16e-instruct";

    const images = await Promise.all(
      files.slice(0, 5).map(async (f) => ({
        type: "image_url" as const,
        image_url: {
          url: `data:${f.type || "image/jpeg"};base64,${Buffer.from(await f.arrayBuffer()).toString("base64")}`,
        },
      }))
    );

    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              'You read photos of restaurant menus. Extract every item. Respond ONLY as JSON: {"items":[{"name":"","price":0,"category":"","veg":true,"spice":"Mild|Medium|Spicy","description":""}]}. Guess category from section headers; mark "needsLook":true on any row where the name or price is unclear.',
          },
          { role: "user", content: [{ type: "text", text: "Extract all menu items from these photos." }, ...images] },
        ],
      }),
    });

    if (!res.ok) throw new Error(`OCR error ${res.status}`);
    const data = await res.json();
    const parsed = JSON.parse(data.choices[0].message.content);
    return NextResponse.json({ items: parsed.items ?? [] });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Scan failed" },
      { status: 500 }
    );
  }
}

export const runtime = "nodejs";

// keep supabaseAdmin import used for symmetry with other routes
void supabaseAdmin;
