import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": Deno.env.get("ALLOWED_ORIGIN") ?? "null",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

function reply(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers: cors });
}

Deno.serve(async (req: Request) => {
  const allowedOrigin = Deno.env.get("ALLOWED_ORIGIN");
  const requestOrigin = req.headers.get("Origin");
  if (!allowedOrigin || !requestOrigin || requestOrigin !== allowedOrigin) {
    return reply(403, { error: "Asal permintaan tidak diizinkan." });
  }
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply(405, { error: "Metode tidak diizinkan." });

  try {
    const body = await req.json();
    const customer = body?.customer;
    const items = body?.items;
    const captchaToken = String(body?.captchaToken ?? "");
    if (!customer || !Array.isArray(items) || !captchaToken) {
      return reply(400, { error: "Data pesanan atau verifikasi keamanan belum lengkap." });
    }
    const secret = Deno.env.get("TURNSTILE_SECRET_KEY");
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!secret || !supabaseUrl || !serviceKey) {
      return reply(503, { error: "Checkout online belum dikonfigurasi. Silakan gunakan WhatsApp." });
    }

    const form = new URLSearchParams();
    form.set("secret", secret);
    form.set("response", captchaToken);
    const forwardedFor = req.headers.get("CF-Connecting-IP");
    if (forwardedFor) form.set("remoteip", forwardedFor);
    const captchaResponse = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form,
    });
    const captcha = await captchaResponse.json();
    if (!captcha.success) return reply(400, { error: "Verifikasi keamanan gagal. Silakan coba lagi." });

    const supabase = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await supabase.rpc("create_guest_order", {
      p_customer_name: String(customer.name ?? ""),
      p_customer_phone: String(customer.phone ?? ""),
      p_customer_email: customer.email ? String(customer.email) : null,
      p_customer_notes: customer.notes ? String(customer.notes) : null,
      p_items: items,
    });
    if (error) {
      console.error("create_guest_order failed", error.message);
      return reply(400, { error: "Pesanan belum dapat disimpan. Periksa kembali produk dan jumlahnya." });
    }
    const order = Array.isArray(data) ? data[0] : data;
    return reply(201, { orderNumber: order.order_number, total: order.order_total });
  } catch (error) {
    console.error("guest checkout error", error);
    return reply(400, { error: "Permintaan checkout tidak valid." });
  }
});
