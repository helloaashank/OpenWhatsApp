import { ArrowDown, ArrowRight, Archive, Cloud, LockKeyhole, MessageCircle, ShieldCheck } from "lucide-react";
import { Mark } from "@/components/chatvault/bits";
import { SiteFooter, SiteHeader } from "@/components/chatvault/site";

export default function LandingPage() {
  return (
    <main className="cv-site-page">
      <SiteHeader active="home" />
      <section className="cv-site-hero" aria-labelledby="cv-home-title">
        <div className="cv-site-hero-copy">
          <p className="cv-site-kicker"><MessageCircle size={15} /> A quiet place for old conversations</p>
          <h1 id="cv-home-title">Your conversations, just as you remember them.</h1>
          <p className="cv-site-lede">ChatVault opens WhatsApp chat exports in a familiar, read-only view—so the moments inside them are easier to find again.</p>
          <div className="cv-site-actions">
            <a className="cv-site-button primary" href="/login">Open your archive <ArrowRight size={17} /></a>
            <a className="cv-site-text-link" href="#how-it-works">See how it works <ArrowDown size={15} /></a>
          </div>
          <div className="cv-site-assurance"><ShieldCheck size={17} /><span>Parsed messages stay in this browser, not on a ChatVault server.</span></div>
        </div>
        <div className="cv-demo-stage" role="img" aria-label="A three-dimensional preview of ChatVault showing a private archived conversation">
          <div className="cv-demo-halo" aria-hidden="true" />
          <div className="cv-demo-orbit cv-demo-orbit-one" aria-hidden="true" />
          <div className="cv-demo-orbit cv-demo-orbit-two" aria-hidden="true" />
          <div className="cv-demo-depth" aria-hidden="true"><span /><span /></div>
          <div className="cv-demo-lift">
          <div className="cv-site-demo">
            <div className="cv-site-demo-rail"><Mark size={29} /><span className="active"><MessageCircle size={18} /></span><span><Archive size={18} /></span><span className="cv-site-rail-spacer" /><LockKeyhole size={17} /></div>
            <div className="cv-site-demo-list">
              <div className="cv-site-demo-title"><b>Chats</b><span>Archived</span></div>
            <div className="cv-site-demo-search">Search archived chats</div>
            <div className="cv-site-demo-contact selected"><i className="cv-site-avatar">S</i><span><b>Sam</b><small>That was a good day.</small></span><time>Yesterday</time></div>
            <div className="cv-site-demo-contact"><i className="cv-site-avatar alt">F</i><span><b>Family group</b><small>Photo</small></span><time>Mon</time></div>
          </div>
          <div className="cv-site-demo-thread">
            <div className="cv-site-demo-thread-head"><i className="cv-site-avatar">S</i><span><b>Sam</b><small>Chat export</small></span></div>
            <div className="cv-site-demo-messages"><span className="cv-site-bubble in">Found that old photo from the trip.</span><span className="cv-site-bubble out">I remember this day.</span><span className="cv-site-bubble in">That was a good day. <small>9:42 PM</small></span></div>
            <div className="cv-site-demo-readonly"><LockKeyhole size={13} /> Read-only archive</div>
          </div>
          </div>
          </div>
          <div className="cv-demo-badge cv-demo-badge-private"><ShieldCheck size={15} /><span>Private on this device</span></div>
          <div className="cv-demo-badge cv-demo-badge-archive"><Archive size={15} /><span>Archive, found</span></div>
        </div>
      </section>

      <section className="cv-site-section cv-site-explainer" id="how-it-works">
        <div className="cv-site-section-heading"><p className="cv-site-kicker">From export to memory</p><h2>A familiar way back in.</h2><p>Bring an export you already have. ChatVault makes it readable without turning it into another messaging app.</p></div>
        <div className="cv-site-steps">
          <article><span className="cv-site-step-icon"><Archive size={20} /></span><p className="cv-site-step-label">01 · Choose</p><h3>Start with your export</h3><p>Open a WhatsApp <code>.zip</code> or <code>.txt</code> export from your device or select one from Google Drive.</p></article>
          <article><span className="cv-site-step-icon"><MessageCircle size={20} /></span><p className="cv-site-step-label">02 · Read</p><h3>See it like a chat</h3><p>Messages and supported attachments are arranged in a familiar conversation view. Search helps you find a name or a moment.</p></article>
          <article><span className="cv-site-step-icon"><LockKeyhole size={20} /></span><p className="cv-site-step-label">03 · Keep control</p><h3>Your browser holds the archive</h3><p>ChatVault parses the export on your device and keeps its local archive in this browser. Clear it when you no longer need it.</p></article>
        </div>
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
