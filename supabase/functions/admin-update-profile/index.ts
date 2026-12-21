import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const SUPER_ADMIN_EMAIL = "klook@admin.com";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Authentication required" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const token = authHeader.slice("Bearer ".length);
    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token);
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const { data: profile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();
    if (profileError) throw profileError;
    const role = profile?.role?.toLowerCase();
    const isConfiguredSuperAdmin =
      user.email?.trim().toLowerCase() === SUPER_ADMIN_EMAIL &&
      role === "super_admin";
    if (!profile || (role !== "admin" && !isConfiguredSuperAdmin)) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { userId, updates } = await req.json();
    if (typeof userId !== "string" || !userId || !updates || typeof updates !== "object" || Array.isArray(updates)) {
      return new Response(JSON.stringify({ error: "A target training account and updates are required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const allowedFields = new Set([
      "name",
      "username",
      "email",
      "membership",
      "balance",
      "transaction_password",
      "referred_by",
      "referral_commission_enabled",
    ]);
    if (Object.keys(updates).some((field) => !allowedFields.has(field))) {
      return new Response(JSON.stringify({ error: "Unsupported training profile field" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const { data: targetProfile, error: targetError } = await supabaseAdmin
      .from("profiles")
      .select("is_training")
      .eq("user_id", userId)
      .maybeSingle();
    if (targetError) throw targetError;
    if (!targetProfile?.is_training) {
      return new Response(JSON.stringify({ error: "Only training profiles can be updated here" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { error } = await supabaseAdmin
      .from("profiles")
      .update(updates)
      .eq("user_id", userId);

    if (error) throw error;

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
