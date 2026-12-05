import { ArrowRight, Archive, Cloud, Download, LockKeyhole, MessageCircle, ShieldCheck, Smartphone } from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/chatvault/site";
import HomeHero from "@/components/chatvault/home-hero";

export default function LandingPage() {
  return (
    <main className="cv-site-page cv-home-page">
      <SiteHeader active="home" />
      <HomeHero />

      <section className="cv-site-section cv-site-explainer" id="how-it-works">
        <div className="cv-site-section-heading"><p className="cv-site-kicker">From export to memory</p><h2>A familiar way back in.</h2><p>Bring an export you already have. ChatVault makes it readable without turning it into another messaging app.</p></div>
        <div className="cv-site-steps">
          <article><span className="cv-site-step-icon"><Archive size={20} /></span><p className="cv-site-step-label">01 · Choose</p><h3>Start with your export</h3><p>Open a WhatsApp <code>.zip</code> or <code>.txt</code> export from your device or select one from Google Drive.</p></article>
          <article><span className="cv-site-step-icon"><MessageCircle size={20} /></span><p className="cv-site-step-label">02 · Read</p><h3>See it like a chat</h3><p>Messages and supported attachments are arranged in a familiar conversation view. Search helps you find a name or a moment.</p></article>
          <article><span className="cv-site-step-icon"><LockKeyhole size={20} /></span><p className="cv-site-step-label">03 · Keep control</p><h3>Your browser holds the archive</h3><p>ChatVault parses the export on your device and keeps its local archive in this browser. Clear it when you no longer need it.</p></article>
        </div>
      </section>

      <section className="cv-site-app-banner" aria-labelledby="android-app-title">
        <div className="cv-site-app-mark"><Smartphone size={27} /></div>
        <div className="cv-site-app-copy">
          <p className="cv-site-kicker">ChatVault for Android</p>
          <h2 id="android-app-title">Your archive, a tap away.</h2>
          <p>Read and revisit your WhatsApp exports in the familiar ChatVault experience, now on Android.</p>
        </div>
        <a className="cv-site-app-download" href="https://github.com/helloaashank/OpenWhatsApp/releases/latest/download/chatvault.apk">
          <Download size={17} /> Download APK
        </a>
        <small className="cv-site-app-note">Android app · Public GitHub Release</small>
      </section>

      <section className="cv-site-privacy-band">
        <div className="cv-site-privacy-mark"><ShieldCheck size={26} /></div>
        <div><p className="cv-site-kicker">Private by design</p><h2>Your memories aren’t our product.</h2><p>Google sign-in is used for the Drive library. The app’s parsed messages and media are stored in browser storage; ChatVault does not send them to a ChatVault message server.</p></div>
        <a href="/privacy" className="cv-site-text-link">Read the Privacy Policy <ArrowRight size={15} /></a>
      </section>

      <section className="cv-site-withinsta-teaser">
        <div><p className="cv-site-kicker">An idea we’re growing</p><h2>Meet the idea behind Withinsta.</h2><p>A more personal, close-to-your-people take on visual sharing. It’s a concept we’re exploring—not a live product yet.</p><a className="cv-site-text-link" href="/withinsta">Read what we have in mind <ArrowRight size={15} /></a></div>
        <div className="cv-site-soon-card"><span className="cv-site-soon-icon"><Cloud size={22} /></span><strong>Withinsta</strong><span>Coming soon</span><small>Early idea · details may evolve</small></div>
      </section>
      <SiteFooter />
    </main>
  );
}
