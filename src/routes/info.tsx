import { ArrowLeft, ArrowUpRight, Heart, ShieldCheck } from "lucide-react";
import { Mark } from "@/components/chatvault/bits";

type PageKind = "privacy" | "terms" | "note";

const pageCopy: Record<PageKind, { title: string; intro: string }> = {
  privacy: { title: "Privacy, plainly put.", intro: "ChatVault is a small, read-only viewer for WhatsApp chat exports. Your conversations belong to you; this page explains what the app does with them." },
  terms: { title: "A few clear ground rules.", intro: "These terms explain the limits and responsibilities that come with using ChatVault. Please read them before connecting an account or opening an archive." },
  note: { title: "A note from the developer", intro: "I made ChatVault for a simple reason: old conversations can matter, and opening an export shouldn’t mean handing it to another service." },
};

export function InfoPage({ kind }: { kind: PageKind }) {
  const copy = pageCopy[kind];
  return (
    <main className="cv-info-page">
      <header className="cv-info-nav">
        <a href="/" className="cv-info-brand" aria-label="ChatVault home"><Mark size={36} /><span>ChatVault</span></a>
        <nav aria-label="Information pages">
          <a href="/privacy">Privacy</a>
          <a href="/terms">Terms</a>
          <a href="/note">Developer’s note</a>
        </nav>
      </header>
      <article className={`cv-info-article ${kind === "note" ? "is-note" : ""}`}>
        <a href="/" className="cv-info-back"><ArrowLeft size={16} /> Back to ChatVault</a>
        <div className="cv-info-title-row">
          <div className="cv-info-symbol">{kind === "privacy" ? <ShieldCheck size={23} /> : kind === "note" ? <Heart size={23} /> : <span>§</span>}</div>
          <p className="cv-info-updated">{kind === "note" ? "A personal note" : "Effective December 1, 2026"}</p>
        </div>
        <h1>{copy.title}</h1>
        <p className="cv-info-intro">{copy.intro}</p>
        {kind === "privacy" ? <PrivacyContent /> : kind === "terms" ? <TermsContent /> : <DeveloperNote />}
        <footer className="cv-info-footer">
          <span>Made with care for your conversations.</span>
          <div><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="https://github.com/helloaashank/OpenWhatsApp" target="_blank" rel="noreferrer">Project on GitHub <ArrowUpRight size={13} /></a></div>
        </footer>
      </article>
    </main>
  );
}

function PrivacyContent() {
  return <div className="cv-info-body">
    <section><h2>What ChatVault handles</h2><p>ChatVault lets you sign in with Google to browse chat-export files in your Google Drive. It requests Google sign-in identity and Google Drive access so you can select, read, and add export files to the app’s Drive library. Google processes sign-in and Drive access under its own terms and privacy disclosures.</p><p>When an export is opened, ChatVault parses its text and supported media in your browser. Parsed conversations and media are stored in this browser’s IndexedDB so they remain available on this device. A small preference (theme) and per-account file-sync markers are stored in local storage. The Google access token is held in session storage for the active browser session.</p></section>
    <section><h2>Where your content goes</h2><p>ChatVault’s app code does not upload parsed chat messages or media to a ChatVault server. When you add an export using the upload action, the original file is uploaded to your Google Drive ChatVault folder; when you open an existing Drive export, it is read from Drive and parsed on your device. Your original Drive files remain under your Google account and Google’s retention controls.</p><p>ChatVault does not use analytics in this project. The site is hosted by Cloudflare, and Google provides authentication and Drive storage; those providers may process technical information as part of delivering their services.</p></section>
    <section><h2>Your choices and deletion</h2><p>You can revoke ChatVault’s Google access in your Google Account’s third-party connections. “Sign out of Google” clears the local archive and session connection in ChatVault. “Clear all chats” removes local archive data and asks Drive to clear the app’s ChatVault library; it does not delete unrelated files in your Drive. You can also clear this site’s browser storage through your browser settings. Clearing browser storage is device-specific.</p></section>
    <section><h2>Children, changes, and contact</h2><p>ChatVault is not designed to collect personal information from children. This notice may be updated when the app changes; the effective date above identifies this version. For privacy questions or requests, use the project’s GitHub repository to contact the developer. Do not send private chat exports or sensitive conversation contents in a public issue.</p></section>
    <p className="cv-info-caution">ChatVault is an independent project and is not affiliated with, endorsed by, or sponsored by WhatsApp or Google.</p>
  </div>;
}

function TermsContent() {
  return <div className="cv-info-body">
    <section><h2>What the service is</h2><p>ChatVault is provided as a read-only viewer for WhatsApp chat exports. It is not WhatsApp, does not send messages, and does not provide messaging, backup, or account-recovery services. Features may change, be unavailable, or be discontinued.</p></section>
    <section><h2>Your files and permissions</h2><p>You are responsible for having the right to access and use the chat exports and media you open. By connecting Google, you authorize the app to use the Google sign-in and Drive permissions shown in Google’s consent flow to select, read, and add files to its library. You can revoke that access through your Google Account. Your use of Google services is also governed by Google’s terms.</p></section>
    <section><h2>Privacy and local data</h2><p>Our data practices are described in the <a href="/privacy">Privacy Policy</a>. Parsed chat data is kept in browser storage on the device where you open it. You are responsible for the security of that device and its browser profile. Clearing browser data, changing devices, or using private browsing may remove or prevent access to the local archive.</p></section>
    <section><h2>Acceptable use and availability</h2><p>Use ChatVault only for lawful purposes and do not attempt to disrupt, abuse, or gain unauthorized access to the app, Google services, or another person’s data. The app is provided “as is” and “as available,” without warranties to the extent permitted by law. To the extent permitted by law, the developer is not liable for indirect or consequential loss, loss of data, or interruptions arising from use of the app. Nothing in these terms excludes rights that cannot legally be excluded.</p></section>
    <section><h2>Updates and contact</h2><p>These terms may be updated as ChatVault evolves. Continued use after an updated effective date means you accept the revised terms. Questions can be raised through the project’s GitHub repository; do not publish private chat content or personal data in public issues.</p></section>
    <p className="cv-info-caution">ChatVault is an independent project, not affiliated with or endorsed by WhatsApp, Google, or their respective owners. WhatsApp is a trademark of its owner.</p>
  </div>;
}

function DeveloperNote() {
  return <div className="cv-note-body">
    <p>Some conversations are more than a list of messages. They’re family stories, friendships, plans, and little moments you may want to revisit years later.</p>
    <p>I wanted a quieter way to read a WhatsApp export: familiar enough to feel comfortable, useful without trying to become another social network, and private by design. ChatVault reads your export in your browser and leaves the original file in your Google Drive.</p>
    <p>This is an independent project, built with care and still being improved. It is deliberately modest: no new messaging, no analytics, and no claim to own the memories inside your archive. You bring the conversation; ChatVault simply gives it a place to be read.</p>
    <p className="cv-note-signoff">Thank you for giving it a try.<br /><span>The developer</span></p>
    <a href="/" className="cv-note-cta">Back to your archive <ArrowUpRight size={16} /></a>
  </div>;
}
