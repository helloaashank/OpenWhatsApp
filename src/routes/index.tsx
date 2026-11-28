import { useEffect, type FormEvent } from "react";
import { CircleDashed, LockKeyhole, MessageSquare, ShieldCheck, Users } from "lucide-react";
import { App, Splash } from "@/components/chatvault/shell";
import { bootGoogle, connectGoogle, useGoogle } from "@/lib/chatvault/google-drive";
import { Mark } from "@/components/chatvault/bits";

export default function Home() {
  const google = useGoogle();
  const params = new URLSearchParams(window.location.search);
  const samplePreview = import.meta.env.DEV && params.has("ui-preview");
  const theme = params.get("theme");
  const previewTheme = theme === "dark" || theme === "light" ? theme : undefined;
  const previewOpenThread = params.get("thread") === "1";

  useEffect(() => {
    if (!samplePreview) bootGoogle();
  }, [samplePreview]);

  if (samplePreview) return <App devSamplePreview devPreviewTheme={previewTheme} devPreviewOpenThread={previewOpenThread} />;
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
      <header className="cv-auth-topbar">
        <div className="cv-auth-brand"><Mark size={34} /><span>ChatVault</span></div>
        <span className="cv-auth-product-label">Private archive reader</span>
      </header>
      <section className="cv-auth-card" aria-labelledby="cv-auth-title">
        <div className="cv-auth-showcase">
          <div className="cv-auth-lede">
            <p className="cv-auth-kicker">YOUR ARCHIVE, ON THIS DEVICE</p>
            <h1 id="cv-auth-title">Your conversations, in a familiar view.</h1>
            <p className="cv-auth-copy">Open a WhatsApp export stored in Google Drive. ChatVault keeps the messages and media in this browser.</p>
          </div>
          <div className="cv-auth-preview" aria-hidden>
            <div className="cv-auth-preview-rail">
              <span className="active"><MessageSquare size={17} /></span>
              <span><CircleDashed size={17} /></span>
              <span><Users size={17} /></span>
            </div>
            <div className="cv-auth-preview-list">
              <div className="cv-auth-preview-title">Chats</div>
              <div className="cv-auth-preview-search">Search chats</div>
              <div className="cv-auth-preview-row">
                <span className="cv-auth-preview-avatar">MC</span>
                <span><b>Maya Chen</b><small>On my way.</small></span>
              </div>
              <div className="cv-auth-preview-row">
                <span className="cv-auth-preview-avatar alt">WP</span>
                <span><b>Weekend plans</b><small>See you there.</small></span>
              </div>
            </div>
            <div className="cv-auth-preview-thread">
              <div className="cv-auth-preview-head">
                <span className="cv-auth-preview-avatar">MC</span>
                <span><b>Maya Chen</b><small>Chat export</small></span>
              </div>
              <div className="cv-auth-preview-messages">
                <span className="cv-auth-preview-bubble incoming">Are we still on for tonight?</span>
                <span className="cv-auth-preview-bubble outgoing">Yes, see you there.</span>
              </div>
            </div>
          </div>
        </div>
        <div className="cv-auth-access">
          <div className="cv-auth-mark" aria-hidden><LockKeyhole size={23} /></div>
          <p className="cv-auth-kicker">PRIVATE BY DESIGN</p>
          <h2>Open ChatVault</h2>
          <p className="cv-auth-copy">Sign in with Google to choose archived chats from your Drive.</p>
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
            <div className="cv-auth-notice" role="status">
              Google sign-in hasn’t been configured by the ChatVault owner yet. No ID is needed from you.
            </div>
          )}
          <p className="cv-auth-foot">No password or other sign-in provider. Revoke Google access or clear this browser’s archive at any time.</p>
        </div>
      </section>
      <footer className="cv-auth-footer">CHATVAULT · PRIVATE ARCHIVE READER</footer>
    </main>
  );
}
