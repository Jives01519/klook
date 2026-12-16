import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_my_transactions",
  title: "List my transactions",
  description:
    "List the signed-in user's deposits, withdrawals and upgrade payments with amount, crypto, status and tracking reference.",
  inputSchema: {
    type: z
      .enum(["all", "deposit", "withdrawal", "upgrade"])
      .default("all")
      .describe("Filter by transaction type, or 'all'."),
    limit: z.number().int().min(1).max(100).default(20).describe("How many transactions to return (newest first)."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ type, limit }, ctx) => {
    if (!ctx.isAuthenticated()) throw new ToolError("Not authenticated.");
    const supabase = supabaseForUser(ctx);
    let query = supabase
      .from("transactions")
      .select("id,type,amount,crypto,status,tracking,tx_hash,wallet_address,upgrade_to,date,created_at")
      .eq("user_id", ctx.getUserId());
    if (type && type !== "all") query = query.eq("type", type);
    const { data, error } = await query.order("created_at", { ascending: false }).limit(limit ?? 20);
    if (error) throw new ToolError(error.message);
    const rows = data ?? [];
    return {
      content: [{ type: "text", text: JSON.stringify(rows, null, 2) }],
      structuredContent: { count: rows.length, transactions: rows },
    };
  },
});
