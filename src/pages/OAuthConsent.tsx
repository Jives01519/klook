import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import logoDark from "@/assets/logo.png";

type OAuthNamespace = {
  getAuthorizationDetails: (id: string) => Promise<{ data: any; error: { message: string } | null }>;
  approveAuthorization: (id: string) => Promise<{ data: any; error: { message: string } | null }>;
  denyAuthorization: (id: string) => Promise<{ data: any; error: { message: string } | null }>;
};

function oauth(): OAuthNamespace {
  return (supabase.auth as unknown as { oauth: OAuthNamespace }).oauth;
}

export default function OAuthConsent() {
  const [params] = useSearchParams();
  const authorizationId = params.get("authorization_id") ?? "";
  const [details, setDetails] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!authorizationId) {
        setError("Missing authorization_id");
        return;
      }
      const { data: sess } = await supabase.auth.getSession();
      if (!sess.session) {
        const next = window.location.pathname + window.location.search;
        window.location.href = "/signin?next=" + encodeURIComponent(next);
        return;
      }
      const { data, error: detailsError } = await oauth().getAuthorizationDetails(authorizationId);
      if (!active) return;
      if (detailsError) {
        setError(detailsError.message);
        return;
      }
      const immediate = data?.redirect_url ?? data?.redirect_to;
      if (immediate && !data?.client) {
        window.location.href = immediate;
        return;
      }
      setDetails(data);
    })();
    return () => {
      active = false;
    };
  }, [authorizationId]);

  async function decide(approve: boolean) {
    setBusy(true);
    const { data, error: decideError } = approve
      ? await oauth().approveAuthorization(authorizationId)
      : await oauth().denyAuthorization(authorizationId);
    if (decideError) {
      setBusy(false);
      setError(decideError.message);
      return;
    }
    const target = data?.redirect_url ?? data?.redirect_to;
    if (!target) {
      setBusy(false);
      setError("No redirect returned by the authorization server.");
      return;
    }
    window.location.href = target;
  }

  const clientName = details?.client?.name ?? "this app";

  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-background px-4">
      <div className="w-full max-w-md rounded-2xl border-2 border-border bg-card shadow-xl p-8 space-y-6 text-center">
        <img src={logoDark} alt="BlueTuskr" className="h-14 object-contain mx-auto" />
        {error ? (
          <>
            <h1 className="text-xl font-black text-foreground">Authorization failed</h1>
            <p className="text-sm font-semibold text-muted-foreground">{error}</p>
          </>
        ) : !details ? (
          <p className="text-sm font-bold text-muted-foreground">Loading authorization request…</p>
        ) : (
          <>
            <h1 className="text-xl font-black text-foreground">Connect {clientName}</h1>
            <p className="text-sm font-semibold text-muted-foreground">
              {clientName} is asking to access your BlueTuskr account and act on your behalf. It will only see the
              data your account can see.
            </p>
            <div className="flex gap-3 pt-2">
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => decide(false)}
                className="flex-1 h-12 font-black rounded-xl"
              >
                Deny
              </Button>
              <Button
                disabled={busy}
                onClick={() => decide(true)}
                className="flex-1 h-12 font-black rounded-xl"
              >
                {busy ? "Working…" : "Approve"}
              </Button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
