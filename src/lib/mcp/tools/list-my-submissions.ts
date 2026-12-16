import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_my_submissions",
  title: "List my task submissions",
  description:
    "List the signed-in user's most recent product task submissions, including product name, cost, commission, profit and rating.",
  inputSchema: {
    limit: z.number().int().min(1).max(100).default(20).describe("How many submissions to return (newest first)."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ limit }, ctx) => {
    if (!ctx.isAuthenticated()) throw new ToolError("Not authenticated.");
    const supabase = supabaseForUser(ctx);
    const { data, error } = await supabase
      .from("submissions")
      .select("id,product_name,group,cost,commission,profit,rating,review,is_premium,submitted_at,created_at")
      .eq("user_id", ctx.getUserId())
      .order("created_at", { ascending: false })
      .limit(limit ?? 20);
    if (error) throw new ToolError(error.message);
    const rows = data ?? [];
    return {
      content: [{ type: "text", text: JSON.stringify(rows, null, 2) }],
      structuredContent: { count: rows.length, submissions: rows },
    };
  },
});
