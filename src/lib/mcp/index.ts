import { auth, defineMcp } from "@lovable.dev/mcp-js";
import getMyAccount from "./tools/get-my-account";
import listMySubmissions from "./tools/list-my-submissions";
import listMyTransactions from "./tools/list-my-transactions";
import listMyWallets from "./tools/list-my-wallets";

const projectRef = import.meta.env.VITE_SUPABASE_PROJECT_ID ?? "project-ref-unset";

export default defineMcp({
  name: "bluetuskr",
  title: "Bluetuskr",
  version: "0.1.0",
  instructions:
    "Tools for the BlueTuskr platform. Every tool acts as the signed-in user. Use `get_my_account` for membership level and balances, `list_my_submissions` for task submission history, `list_my_transactions` for deposits/withdrawals/upgrades, and `list_my_wallets` for saved withdrawal wallets.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [getMyAccount, listMySubmissions, listMyTransactions, listMyWallets],
});
