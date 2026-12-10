import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Method Not Allowed", { status: 405 });
  try {
    const payload = await req.json();
    const p = payload?.payload || payload;
    const reference = p?.reference;
    if (!reference) return new Response("OK");

    // IMPORTANT: verify the callback signature and/or query OPay payment status before
    // marking an order paid. Do not trust an arbitrary callback body.
    // The current starter records the reference only; payment status remains pending
    // until the verification step is configured.
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );
    console.log("OPay callback received", { reference, status: p?.status });
    await supabase.from("orders").update({
      payment_reference: reference,
      payment_status: "pending",
      payment_method: "opay",
      updated_at: new Date().toISOString(),
    }).eq("order_number", reference);

    return new Response("OK", { status: 200 });
  } catch (e) {
    console.error(e);
    return new Response("OK", { status: 200 });
  }
});
