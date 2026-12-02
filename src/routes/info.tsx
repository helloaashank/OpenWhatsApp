import { ArrowUpRight, Heart, ShieldCheck } from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/chatvault/site";

type PageKind = "privacy" | "terms" | "note";
const pageCopy: Record<PageKind, { title: string; intro: string }> = {
  privacy: { title: "Your conversations stay yours.", intro: "This policy explains what ChatVault does with your Google sign-in, Drive exports, and local archive data." },
  terms: { title: "Clear terms for a simple tool.", intro: "These terms describe what ChatVault is, what it is not, and what to know when you open an export." },
  note: { title: "A note from the developer.", intro: "A few words about why ChatVault exists, what it is trying to do, and the care I hope it gives the conversations entrusted to it." },
};

export function InfoPage({ kind }: { kind: PageKind }) {
  const copy = pageCopy[kind];
  return (
    <main className="cv-info-page">
      <SiteHeader />
      <article className={`cv-info-article ${kind === "note" ? "is-note" : ""}`}>
        <div className="cv-info-title-row"><div className="cv-info-symbol">{kind === "privacy" ? <ShieldCheck size={23} /> : kind === "note" ? <Heart size={23} /> : <span>§</span>}</div><p className="cv-info-updated">{kind === "note" ? "A personal note" : "Effective December 2, 2026"}</p></div>
        <h1>{copy.title}</h1><p className="cv-info-intro">{copy.intro}</p>
        {kind === "privacy" ? <PrivacyContent /> : kind === "terms" ? <TermsContent /> : <DeveloperNote />}
        <SiteFooter />
      </article>
    </main>
  );
}

function PrivacyContent() {
  return <div className="cv-info-body">
    <section><h2>What ChatVault handles</h2><p>ChatVault is an independent, read-only viewer for WhatsApp chat exports. If you choose Google sign-in, Google provides your identity and Drive access through its own consent flow. ChatVault uses Google Drive so you can select, read, and add chat-export files to the app’s library. Google processes sign-in and Drive access under its own terms and privacy disclosures.</p><p>When an export is opened, the app parses its text and supported media in your browser. Parsed conversations and media are stored in this browser’s IndexedDB so they remain available on this device. A small preference (such as theme) and per-account file-sync markers are stored in local storage. The Google access token is held in session storage for the active browser session.</p></section>
    <section><h2>Where your content goes</h2><p>ChatVault’s app code does not upload parsed chat messages or media to a ChatVault server. When you add an export using the upload action, the original file is uploaded to your Google Drive ChatVault folder; when you open an existing Drive export, it is read from Drive and parsed on your device. Your original Drive files remain under your Google account and Google’s retention controls.</p><p>ChatVault does not use analytics in this project. The site is hosted by Cloudflare, and Google provides authentication and Drive storage; those providers may process technical information as part of delivering their services.</p></section>
    <section><h2>Your choices and deletion</h2><p>You can revoke ChatVault’s Google access in your Google Account’s third-party connections. Signing out of Google in ChatVault clears the local archive and session connection in this browser. “Clear all chats” removes local archive data and asks Drive to clear the app’s ChatVault library; it does not delete unrelated files in your Drive. You can also clear this site’s browser storage through your browser settings. Clearing browser storage is device-specific.</p></section>
    <section><h2>Children, changes, and contact</h2><p>ChatVault is not designed to collect personal information from children. This notice may be updated when the app changes; the effective date above identifies this version. For privacy questions or requests, use the project’s GitHub repository to contact the developer. Do not send private chat exports or sensitive conversation contents in a public issue.</p></section>
    <p className="cv-info-caution">ChatVault is an independent project and is not affiliated with, endorsed by, or sponsored by WhatsApp or Google.</p>
  </div>;
}

function TermsContent() {
  return <div className="cv-info-body">
    <section><h2>What the service is</h2><p>ChatVault is provided as a read-only viewer for WhatsApp chat exports. It is not WhatsApp, does not send messages, and does not provide messaging, backup, or account-recovery services. Features may change, be unavailable, or be discontinued. The Withinsta page describes an early concept only, not an available service or promised release.</p></section>
    <section><h2>Your files and permissions</h2><p>You are responsible for having the right to access and use the chat exports and media you open. By connecting Google, you authorize the app to use the Google sign-in and Drive permissions shown in Google’s consent flow to select, read, and add files to its library. You can revoke that access through your Google Account. Your use of Google services is also governed by Google’s terms.</p></section>
    <section><h2>Privacy and local data</h2><p>Our data practices are described in the <a href="/privacy">Privacy Policy</a>. Parsed chat data is kept in browser storage on the device where you open it. You are responsible for the security of that device and its browser profile. Clearing browser data, changing devices, or using private browsing may remove or prevent access to the local archive.</p></section>
    <section><h2>Acceptable use and availability</h2><p>Use ChatVault only for lawful purposes and do not attempt to disrupt, abuse, or gain unauthorized access to the app, Google services, or another person’s data. The app is provided “as is” and “as available,” without warranties to the extent permitted by law. To the extent permitted by law, the developer is not liable for indirect or consequential loss, loss of data, or interruptions arising from use of the app. Nothing in these terms excludes rights that cannot legally be excluded.</p></section>
    <section><h2>Updates and contact</h2><p>These terms may be updated as ChatVault evolves. Continued use after an updated effective date means you accept the revised terms. Questions can be raised through the project’s GitHub repository; do not publish private chat content or personal data in public issues.</p></section>
    <p className="cv-info-caution">ChatVault is an independent project, not affiliated with or endorsed by WhatsApp, Google, or their respective owners. WhatsApp is a trademark of its owner.</p>
  </div>;
}

function DeveloperNote() {
  return <div className="cv-note-body">
    <p>Some conversations are more than a list of messages. They’re family stories, friendships, plans, and small moments that can take on a new meaning years later.</p>
    <p>I wanted a quieter way to read a WhatsApp export: familiar enough to feel comfortable, useful without trying to become another messaging network, and private by design. ChatVault reads an export in your browser. If you choose Drive, the source stays in your Google Drive while this browser keeps its own local archive for reading.</p>
    <p>This project is still being improved. It is deliberately modest: ChatVault is read-only, it does not send messages, and it does not claim ownership over the memories inside an export. You bring the conversation; ChatVault gives it a place to be read.</p>
    <p>There is another idea taking shape too: Withinsta, a more personal direction for sharing visual moments. It is an early concept, not a live product. I’m sharing it because the same care for real connections should shape what we make next.</p>
    <p className="cv-note-signoff">Thank you for giving ChatVault a try.<br /><span>The developer</span></p>
    <a href="/" className="cv-note-cta">Back to ChatVault <ArrowUpRight size={16} /></a>
  </div>;
}
