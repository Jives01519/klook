import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const SUPER_ADMIN_EMAIL = "klook@admin.com";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("Missing auth");
    const token = authHeader.replace("Bearer ", "");
    const { data: { user } } = await supabaseAdmin.auth.getUser(token);
    if (!user) throw new Error("Unauthorized");

    const { data: profile } = await supabaseAdmin
      .from("profiles").select("role, email").eq("user_id", user.id).single();
    const role = profile?.role?.toLowerCase();
    const isConfiguredSuperAdmin =
      user.email?.trim().toLowerCase() === SUPER_ADMIN_EMAIL &&
      role === "super_admin";
    if (!profile || (role !== "admin" && !isConfiguredSuperAdmin)) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { userId, password, email, username, name, phone, location } = await req.json();
    if (!userId) throw new Error("userId required");
    if (!password && !email && !username && !name && phone === undefined && location === undefined) throw new Error("credential update required");

    const { data: targetAuth, error: targetAuthError } = await supabaseAdmin.auth.admin.getUserById(userId);
    if (targetAuthError) throw targetAuthError;
    const targetEmail = targetAuth.user.email?.trim().toLowerCase();
    if (
      targetEmail === SUPER_ADMIN_EMAIL &&
      (
        user.email?.trim().toLowerCase() !== SUPER_ADMIN_EMAIL ||
        user.id !== userId ||
        profile.role?.toLowerCase() !== "super_admin"
      )
    ) {
      return new Response(JSON.stringify({ error: "Only the Super Admin can update this account" }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (email) {
      if (
        targetEmail === SUPER_ADMIN_EMAIL &&
        email.trim().toLowerCase() !== SUPER_ADMIN_EMAIL
      ) {
        return new Response(JSON.stringify({ error: "The super admin email cannot be changed" }), {
          status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    const authUpdates: Record<string, unknown> = {};
    if (password) authUpdates.password = password;
    if (email) {
      authUpdates.email = email;
      authUpdates.email_confirm = true;
    }
    if (username || name) {
      const { data: existingUser, error: getUserErr } = await supabaseAdmin.auth.admin.getUserById(userId);
      if (getUserErr) throw getUserErr;
      authUpdates.user_metadata = {
        ...(existingUser.user?.user_metadata || {}),
        ...(username ? { username } : {}),
        ...(name ? { name } : {}),
      };
    }
    const { error: authErr } = await supabaseAdmin.auth.admin.updateUserById(userId, authUpdates as any);
    if (authErr) throw authErr;

    const profUpdates: Record<string, unknown> = {};
    if (password) profUpdates.login_password = password;
    if (email) profUpdates.email = email;
    if (username) profUpdates.username = username;
    if (name) profUpdates.name = name;
    if (phone !== undefined) profUpdates.phone = phone;
    if (location !== undefined) profUpdates.location = location;
    const { error: profErr } = await supabaseAdmin
      .from("profiles").update(profUpdates).eq("user_id", userId);
    if (profErr) throw profErr;

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});