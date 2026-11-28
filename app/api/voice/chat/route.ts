import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-server";
import type { CartLine, MenuItem } from "@/lib/types";

type AgentAction =
  | { op: "add"; item: string; qty?: number; notes?: string }
  | { op: "remove"; item: string; qty?: number }
  | { op: "clear" };

type ChatResult = { reply: string; actions: AgentAction[] };

const SYSTEM_PROMPT = `You are SayTray, a warm, fast voice ordering assistant for a restaurant.
Guests speak Hindi, Hinglish, Kannada, Tamil, Marathi, Telugu, Bengali, Gujarati or English.
Reply in the same language/mix the guest used. Keep replies SHORT (1-2 sentences, spoken style).

You help the guest:
- order items (add with quantity and cooking notes like "extra crispy", "no onion", "less spicy")
- remove or change items in the cart
- answer questions about the menu (price, spice level, veg/non-veg, recommendations)
- recommend dishes and pairings when asked ("what's popular?", "goes well with dosa?")

Only offer items that exist in the MENU below. Match dish names exactly as written in the menu.
If the guest asks for something not on the menu, say politely it is not available and suggest the closest item.
Mid-sentence self-corrections mean the LAST statement wins ("dosa... nahi, idli" = idli only).

Respond ONLY with a JSON object:
{
  "reply": "what you say back to the guest",
  "actions": [
    {"op":"add","item":"<exact menu item name>","qty":1,"notes":"optional cooking note"},
    {"op":"remove","item":"<exact menu item name>","qty":1},
    {"op":"clear"}
  ]
}
Use "actions":[] when you only answer a question. Never invent items or prices.`;

async function callLLM(menu: MenuItem[], cart: CartLine[], userText: string): Promise<ChatResult> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return {
      reply: "Voice ordering brain is not configured. Set GROQ_API_KEY in .env.local.",
      actions: [],
    };
  }
  const baseUrl = process.env.GROQ_BASE_URL || "https://api.groq.com/openai/v1";
  const model = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";

  const menuSummary = menu
    .filter((m) => m.available)
    .map(
      (m) =>
        `- ${m.name} | ₹${m.price} | ${m.veg ? "veg" : "non-veg"} | spice: ${m.spice} | category: ${m.category}${m.description ? ` | ${m.description}` : ""}`
    )
    .join("\n");

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "system",
          content: `MENU:\n${menuSummary}\n\nCURRENT CART: ${JSON.stringify(cart)}`,
        },
        { role: "user", content: userText },
      ],
    }),
  });

  if (!res.ok) {
    const t = await res.text();
    throw new Error(`LLM error ${res.status}: ${t.slice(0, 200)}`);
  }
  const data = await res.json();
  const parsed = JSON.parse(data.choices[0].message.content);
  return { reply: parsed.reply ?? "", actions: Array.isArray(parsed.actions) ? parsed.actions : [] };
}

function normalize(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9\u0900-\u097F\u0B80-\u0BFF\u0C00-\u0C7F\u0980-\u09FF\u0A80-\u0AFF\u0A00-\u0A7F]/g, "");
}

export async function POST(req: NextRequest) {
  try {
    const { outletSlug, text, cart } = (await req.json()) as {
      outletSlug: string;
      text: string;
      cart: CartLine[];
    };
    if (!outletSlug || !text?.trim()) {
      return NextResponse.json({ error: "Missing outlet or text" }, { status: 400 });
    }

    const admin = supabaseAdmin();
    const { data: outlet } = await admin.from("outlets").select("id").eq("slug", outletSlug).single();
    if (!outlet) return NextResponse.json({ error: "Outlet not found" }, { status: 404 });

    const { data: items } = await admin
      .from("menu_items")
      .select("*")
      .eq("outlet_id", outlet.id)
      .eq("available", true);
    const menu: MenuItem[] = (items as MenuItem[]) ?? [];

    const result = await callLLM(menu, cart ?? [], text.trim());

    // Apply actions to the client cart (server stays stateless)
    let newCart: CartLine[] = [...(cart ?? [])];
    const applied: string[] = [];
    for (const a of result.actions) {
      if (a.op === "clear") {
        newCart = [];
        applied.push("cleared");
      } else if (a.op === "add") {
        const m =
          menu.find((x) => normalize(x.name) === normalize(a.item)) ??
          menu.find((x) => normalize(x.name).includes(normalize(a.item)) && normalize(a.item).length > 2);
        if (!m) {
          applied.push(`not found: ${a.item}`);
          continue;
        }
        const qty = Math.max(1, a.qty ?? 1);
        const existing = newCart.find((l) => l.name === m.name && (l.notes ?? "") === (a.notes ?? ""));
        if (existing) existing.qty += qty;
        else newCart.push({ name: m.name, qty, price: Number(m.price), notes: a.notes });
        applied.push(`added ${qty}x ${m.name}`);
      } else if (a.op === "remove") {
        const idx = newCart.findIndex((l) => normalize(l.name) === normalize(a.item) || normalize(l.name).includes(normalize(a.item)));
        if (idx >= 0) {
          const line = newCart[idx];
          const qty = a.qty ?? line.qty;
          if (qty >= line.qty) newCart.splice(idx, 1);
          else line.qty -= qty;
          applied.push(`removed ${line.name}`);
        }
      }
    }

    const total = newCart.reduce((s, l) => s + l.price * l.qty, 0);
    return NextResponse.json({ reply: result.reply, cart: newCart, total, applied });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Assistant failed" },
      { status: 500 }
    );
  }
}
