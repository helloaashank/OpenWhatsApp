import { useEffect, type FormEvent } from "react";
import { Archive, ArrowLeft, Check, LockKeyhole, ShieldCheck } from "lucide-react";
import { Mark } from "@/components/chatvault/bits";
import { SiteFooter } from "@/components/chatvault/site";
import { bootGoogle, connectGoogle, useGoogle } from "@/lib/chatvault/google-drive";
import { Splash } from "@/components/chatvault/shell";

export default function LoginPage() {
  const google = useGoogle();
  useEffect(() => { bootGoogle(); }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try { await connectGoogle(); } catch { /* The shared auth state exposes a readable error. */ }
  };

  if (!google.ready) return <Splash label="Preparing secure Google connection…" />;
  const connected = Boolean(google.session);

  return (
    <main className="cv-login-page">
      <header className="cv-login-top"><a className="cv-site-brand" href="/" aria-label="ChatVault home"><Mark size={34} /><span>ChatVault</span></a><a className="cv-login-back" href="/"><ArrowLeft size={16} /> Back to home</a></header>
      <section className="cv-login-layout">
        <div className="cv-login-story"><p className="cv-site-kicker"><Archive size={15} /> Your archive, within reach</p><h1>Come back to the conversations that matter.</h1><p>Sign in with Google to choose an export from Drive, or to keep your Drive library in sync with this browser.</p><div className="cv-login-points"><p><Check size={17} /> Read chats in a familiar, read-only view</p><p><Check size={17} /> Browse supported media and search messages</p><p><Check size={17} /> Clear your local archive whenever you choose</p></div></div>
        <section className="cv-login-card" aria-labelledby="cv-login-title"><div className="cv-login-mark"><LockKeyhole size={22} /></div><p className="cv-site-kicker">Secure connection</p><h2 id="cv-login-title">{connected ? "You’re signed in" : "Sign in to ChatVault"}</h2><p className="cv-login-copy">{connected ? `Connected as ${google.session?.email || google.session?.name}.` : "Use your Google account to access chat exports in Google Drive."}</p><div className="cv-login-privacy"><ShieldCheck size={17} /><span>Parsed messages and media stay in this browser. ChatVault does not upload them to its own message server.</span></div>
          {google.error && <p className="cv-auth-error" role="alert">{google.error}</p>}
          {connected ? <a className="cv-site-button primary cv-login-submit" href="/app">Open your archive <Archive size={17} /></a> : <form onSubmit={(event) => void submit(event)}><button className="cv-site-button primary cv-login-submit" type="submit" disabled={google.busy}>{google.busy ? "Connecting to Google…" : "Continue with Google"}<span className="cv-google-g" aria-hidden="true">G</span></button></form>}
          <p className="cv-login-terms">By continuing, you agree to our <a href="/terms">Terms</a> and acknowledge our <a href="/privacy">Privacy Policy</a>.</p>
        </section>
      </section>
      <SiteFooter />
    </main>
  );
}
