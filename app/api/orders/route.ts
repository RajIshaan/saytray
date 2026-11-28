import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-server";
import type { CartLine } from "@/lib/types";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { outletSlug, name, phone, items, pay } = body as {
      outletSlug: string;
      name: string;
      phone?: string;
      items: CartLine[];
      pay: "online" | "counter";
    };

    if (!outletSlug || !name?.trim() || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: "Missing outlet, name or items" }, { status: 400 });
    }
    if (pay !== "online" && pay !== "counter") {
      return NextResponse.json({ error: "Invalid payment method" }, { status: 400 });
    }

    const admin = supabaseAdmin();

    const { data: outlet } = await admin
      .from("outlets")
      .select("id, name")
      .eq("slug", outletSlug)
      .single();
    if (!outlet) return NextResponse.json({ error: "Outlet not found" }, { status: 404 });

    const total = items.reduce((s, l) => s + l.price * l.qty, 0);

    const { data: order, error } = await admin.rpc("place_order", {
      p_outlet: outlet.id,
      p_name: name.trim(),
      p_phone: (phone ?? "").trim(),
      // jsonb param: pass the array itself, not a string (double-encoding bug)
      p_items: items,
      p_total: total,
      p_pay: pay,
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({ order });
  } catch {
    return NextResponse.json({ error: "Could not place order" }, { status: 500 });
  }
}

// Customer token page: read a single order by its unguessable id
export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
  const { data: order } = await supabaseAdmin()
    .from("orders")
    .select("*")
    .eq("id", id)
    .single();
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  return NextResponse.json({ order });
}
