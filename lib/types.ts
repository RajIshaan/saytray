export type CartLine = {
  name: string;
  qty: number;
  price: number;
  notes?: string;
};

export type Outlet = {
  id: string;
  owner: string;
  name: string;
  slug: string;
  city: string | null;
  phone: string | null;
  menu_language: string;
  upi_id: string | null;
  routing: Routing;
  created_at: string;
};

export type Routing = {
  push?: boolean;
  whatsapp?: boolean;
  sms?: boolean;
  printer?: boolean;
  screen?: boolean;
  whatsapp_number?: string;
};

export type MenuItem = {
  id: string;
  outlet_id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  veg: boolean;
  spice: "Mild" | "Medium" | "Spicy" | string;
  tags: string[];
  available: boolean;
  sort: number;
};

export type Order = {
  id: string;
  outlet_id: string;
  token: number;
  order_day: string;
  customer_name: string;
  customer_phone: string | null;
  items: CartLine[];
  total: number;
  pay: "online" | "counter";
  payment_status: "pending" | "paid";
  status: "new" | "preparing" | "ready" | "completed";
  created_at: string;
};

export const inr = (n: number) => `₹${Math.round(n)}`;

/** Orders created before the jsonb double-encoding fix store items as a string. */
export function parseItems(items: unknown): CartLine[] {
  if (Array.isArray(items)) return items;
  if (typeof items === "string") {
    try {
      const parsed = JSON.parse(items);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}
