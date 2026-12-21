import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const EMAIL_FALLBACK_DOMAIN = "training-account.app";
const SUPER_ADMIN_EMAIL = "klook@admin.com";

const isValidEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

const buildTrainingEmail = (username?: string) => {
  const slug = (username ?? "training")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ".")
    .replace(/^\.+|\.+$/g, "") || "training";

  return `${slug}.${crypto.randomUUID().slice(0, 8)}@${EMAIL_FALLBACK_DOMAIN}`;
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
    const { data: { user }, error: callerAuthError } = await supabaseAdmin.auth.getUser(token);
    if (callerAuthError || !user) {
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

    const body = await req.json();

    // Handle password update action
    if (body.action === "update-password") {
      const { userId, password } = body;
      const { data: targetProfile, error: targetError } = await supabaseAdmin
        .from("profiles")
        .select("is_training")
        .eq("user_id", userId)
        .maybeSingle();
      if (targetError) throw targetError;
      if (!targetProfile?.is_training) {
        return new Response(JSON.stringify({ error: "Only training account passwords can be updated here" }), {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const { error } = await supabaseAdmin.auth.admin.updateUserById(userId, {
        password,
      });
      if (error) throw error;
      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Create training account
    const {
      name,
      username,
      email: rawEmail,
      password,
      transactionPassword,
      membership,
      balance,
      referredBy,
      referralCommissionEnabled,
    } = body;

    const email = isValidEmail(String(rawEmail ?? "").trim())
      ? String(rawEmail).trim().toLowerCase()
      : buildTrainingEmail(username);
    if (email === SUPER_ADMIN_EMAIL) {
      return new Response(JSON.stringify({ error: "The Super Admin email cannot be used for a training account" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Create auth user with auto-confirm
    const { data: authData, error: createAuthError } =
      await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          name,
          username,
          transaction_password: transactionPassword || "000000",
          initial_balance: balance || 0,
        },
      });

    if (createAuthError) throw createAuthError;

    // Update the profile created by the trigger to add training-specific fields
    const { error: updateError } = await supabaseAdmin
      .from("profiles")
      .update({
        is_training: true,
        membership: membership || "normal",
        balance: balance || 0,
        referred_by: typeof referredBy === "string" ? referredBy.trim() : "",
        transaction_password: transactionPassword || "000000",
        referral_commission_enabled: !!referralCommissionEnabled,
      })
      .eq("user_id", authData.user.id);

    if (updateError) throw updateError;

    return new Response(
      JSON.stringify({ success: true, userId: authData.user.id }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
