import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "get_my_account",
  title: "Get my account",
  description:
    "Get the signed-in user's BlueTuskr account overview: name, username, membership level, balance, on-hold balance, credit score and lifetime submissions.",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (_input, ctx) => {
    if (!ctx.isAuthenticated()) throw new ToolError("Not authenticated.");
    const supabase = supabaseForUser(ctx);
    const { data, error } = await supabase
      .from("profiles")
      .select(
        "name,username,email,membership,role,status,balance,on_hold_balance,credit_score,lifetime_submissions,invitation_code,joined_at"
      )
      .eq("user_id", ctx.getUserId())
      .maybeSingle();
    if (error) throw new ToolError(error.message);
    if (!data) throw new ToolError("No profile found for the signed-in user.");
    return {
      content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      structuredContent: { account: data },
    };
  },
});
