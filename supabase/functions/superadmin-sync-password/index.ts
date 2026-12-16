import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Super admin password management.
//
// Modes:
//  - mode: "bootstrap" → only creates the auth user if it does NOT exist.
//    Never overwrites an existing password. Safe to call on first run.
//  - mode: "change"    → requires `currentPassword` to match the existing
//    Supabase auth password before updating to `newPassword`. This is the
//    ONLY way to change the super admin password and guarantees the old
//    password stops working once a new one is set.
const SUPER_ADMIN_EMAIL = "admin@bluetuskr.com";
const DEFAULT_BOOTSTRAP_PASSWORD = "Worth$30M";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  try {
    const body = await req.json().catch(() => ({}));
    const mode = body.mode === "change" ? "change" : "bootstrap";
    const email = body.email;
    if (email !== SUPER_ADMIN_EMAIL) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const admin = createClient(supabaseUrl, serviceRoleKey);

    if (mode === "bootstrap") {
      const { data: existingProfile } = await admin
        .from("profiles")
        .select("user_id")
        .eq("email", SUPER_ADMIN_EMAIL)
        .maybeSingle();

      if (existingProfile?.user_id) {
        return new Response(JSON.stringify({ success: true, alreadyExists: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Try to create the account without listing every auth user. If it
      // already exists, leave its password untouched and continue.
      const { error } = await admin.auth.admin.createUser({
        email: SUPER_ADMIN_EMAIL,
        password: DEFAULT_BOOTSTRAP_PASSWORD,
        email_confirm: true,
        user_metadata: { name: "Super Admin", username: "Superadmin" },
      });
      if (error) {
        const message = String(error.message || "").toLowerCase();
        const alreadyExists =
          message.includes("already") ||
          message.includes("registered") ||
          message.includes("exists") ||
          (error as any).status === 422;
        if (!alreadyExists) throw error;
      }
    } else {
      // change mode → verify current password by attempting sign-in with anon client
      const { currentPassword, newPassword } = body;
      if (!currentPassword || !newPassword || typeof newPassword !== "string" || newPassword.length < 4) {
        return new Response(JSON.stringify({ error: "currentPassword and newPassword required" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const verifyClient = createClient(supabaseUrl, anonKey);
      const { data: verified, error: verifyErr } = await verifyClient.auth.signInWithPassword({
        email: SUPER_ADMIN_EMAIL,
        password: currentPassword,
      });
      if (verifyErr) {
        return new Response(JSON.stringify({ error: "Current password is incorrect" }), {
          status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (!verified.user?.id) {
        return new Response(JSON.stringify({ error: "Super admin not bootstrapped" }), {
          status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const { error: updErr } = await admin.auth.admin.updateUserById(verified.user.id, {
        password: newPassword,
        email_confirm: true,
      });
      if (updErr) throw updErr;
    }

    // Always ensure the profile row is flagged as admin
    const { data: prof } = await admin
      .from("profiles")
      .select("user_id")
      .eq("email", SUPER_ADMIN_EMAIL)
      .maybeSingle();
    if (prof) {
      await admin.from("profiles").update({ role: "admin" }).eq("user_id", prof.user_id);
    }

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e: any) {
    console.error("superadmin-sync-password error", e);
    return new Response(JSON.stringify({ error: e?.message || "Internal error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});