import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const auth = req.headers.get("Authorization");
    if (!auth) throw new Error("AUTH_REQUIRED");

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: auth } } }
    );
    const { data: { user }, error: ue } = await supabase.auth.getUser();
    if (ue || !user) throw new Error("AUTH_REQUIRED");

    const body = await req.json();
    const { orderId, orderNumber, email, name, total, items = [] } = body;
    if (!orderId || !orderNumber || !email || !total) throw new Error("INVALID_PAYMENT_REQUEST");

    const { data: order, error: oe } = await supabase
      .from("orders")
      .select("id,order_number,user_id,total,payment_status,currency")
      .eq("id", orderId).eq("user_id", user.id).single();
    if (oe || !order) throw new Error("ORDER_NOT_FOUND");
    if (order.payment_status === "paid") throw new Error("ORDER_ALREADY_PAID");

    const publicKey = Deno.env.get("OPAY_PUBLIC_KEY");
    const merchantId = Deno.env.get("OPAY_MERCHANT_ID");
    const secretKey = Deno.env.get("OPAY_SECRET_KEY");
    if (!publicKey || !merchantId || !secretKey) throw new Error("OPAY_SECRETS_NOT_CONFIGURED");

    // OPay Cashier uses the merchant Public Key for this create request.
    // Keep all OPay credentials server-side.
    const base = Deno.env.get("OPAY_BASE_URL") || "https://sandboxapi.opaycheckout.com";
    const siteUrl = Deno.env.get("SITE_URL") || new URL(req.url).origin;
    const reference = order.order_number;
    const amount = Math.round(Number(order.total) * 100);

    const payload = {
      country: "NG",
      reference,
      amount: { total: amount, currency: "NGN" },
      returnUrl: `${siteUrl}/opay-return.html?reference=${encodeURIComponent(reference)}`,
      cancelUrl: `${siteUrl}/opay-return.html?reference=${encodeURIComponent(reference)}&cancelled=1`,
      callbackUrl: Deno.env.get("OPAY_CALLBACK_URL") || `${siteUrl}/functions/v1/opay-callback`,
      expireAt: 30,
      userInfo: { userId: user.id, userName: name || "Customer", userEmail: email },
      productList: (items.length ? items : [{ name: "THUGWANNABE Order", description: reference, price: amount, quantity: 1, productId: reference }]).map((x: any) => ({
        productId: String(x.productId || reference),
        name: String(x.name || "THUGWANNABE Product"),
        description: "THUGWANNABE order",
        price: Math.round(Number(x.price || 0) * 100),
        quantity: Number(x.quantity || 1)
      }))
    };

    // OPay requires an API signature for create-payment calls in some merchant configurations.
    // This starter intentionally does not guess the signing algorithm. Configure it according to
    // the current OPay merchant documentation before enabling production payments.
    const response = await fetch(`${base}/api/v1/international/cashier/create`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "Authorization": `Bearer ${publicKey}`,
        "MerchantId": merchantId,
      },
      body: JSON.stringify(payload),
    });
    const result = await response.json();
    if (!response.ok || !result?.cashierUrl) {
      console.error("OPay create response", result);
      throw new Error(result?.message || "OPAY_CREATE_FAILED");
    }

    await supabase.from("orders").update({
      payment_reference: reference,
      payment_status: "pending",
      payment_method: "opay",
      updated_at: new Date().toISOString(),
    }).eq("id", orderId).eq("user_id", user.id);

    return new Response(JSON.stringify({ cashierUrl: result.cashierUrl, reference }), {
      headers: { ...cors, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : String(e) }), {
      status: 400,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }
});
