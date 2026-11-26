import { useEffect, type FormEvent } from "react";
import { LockKeyhole, ShieldCheck } from "lucide-react";
import { App, Splash } from "@/components/chatvault/shell";
import { bootGoogle, connectGoogle, useGoogle } from "@/lib/chatvault/google-drive";

export default function Home() {
  const google = useGoogle();
  useEffect(() => bootGoogle(), []);
  if (!google.ready) return <Splash label="Preparing secure Google connection…" />;
  if (!google.session) return <GoogleGate />;
  return <App />;
}

function GoogleGate() {
  const { clientId, error, busy } = useGoogle();

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      await connectGoogle();
    } catch {
      // The connection hook publishes a readable error for the page.
    }
  };

  return (
    <main className="cv-auth-page">
      <section className="cv-auth-card">
        <div className="cv-auth-mark" aria-hidden><LockKeyhole size={25} /></div>
        <p className="cv-auth-kicker">Private archive reader</p>
        <h1>Open ChatVault</h1>
        <p className="cv-auth-copy">Sign in with Google to read exports stored in your Drive. ChatVault never receives your messages or media.</p>
        <div className="cv-auth-promises">
          <div><ShieldCheck size={18} /><span>Your Drive is the source of truth</span></div>
          <div><LockKeyhole size={18} /><span>Parsed chat data stays in this browser</span></div>
        </div>
        {clientId ? (
          <form onSubmit={(event) => void submit(event)}>
            {error && <p className="cv-auth-error" role="alert">{error}</p>}
            <button className="cv-btn primary wide" type="submit" disabled={busy}>
              {busy ? "Connecting to Google…" : "Continue with Google"}
            </button>
          </form>
        ) : (
          <p className="cv-auth-copy" role="status">
            Google sign-in hasn’t been configured by the ChatVault owner yet. No ID is needed from you.
          </p>
        )}
        <p className="cv-auth-foot">No password or other sign-in provider. You can revoke Google access or clear this browser’s archive at any time.</p>
      </section>
    </main>
  );
}
