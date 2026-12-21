import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const EMAIL_FALLBACK_DOMAIN = "training-account.app";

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

    // Verify caller is admin
    const authHeader = req.headers.get("Authorization");
    if (authHeader) {
      const token = authHeader.replace("Bearer ", "");
      const { data: { user } } = await supabaseAdmin.auth.getUser(token);
      if (user) {
        const { data: profile } = await supabaseAdmin
          .from("profiles")
          .select("role")
          .eq("user_id", user.id)
          .single();
        if (!profile || !["admin", "super_admin"].includes(profile.role)) {
          return new Response(JSON.stringify({ error: "Unauthorized" }), {
            status: 403,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
      }
    }

    const body = await req.json();

    // Handle password update action
    if (body.action === "update-password") {
      const { userId, password } = body;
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

    // Create auth user with auto-confirm
    const { data: authData, error: authError } =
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

    if (authError) throw authError;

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
