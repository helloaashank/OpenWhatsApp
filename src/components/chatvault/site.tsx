import { ArrowLeft, ArrowRight, ArrowUpRight, Heart, MessageCircle, ShieldCheck } from "lucide-react";
import { Mark } from "@/components/chatvault/bits";

export function SiteHeader({ active }: { active?: "home" | "withinsta" }) {
  return (
    <header className="cv-site-nav">
      <a className="cv-site-brand" href="/" aria-label="ChatVault home"><Mark size={34} /><span>ChatVault</span></a>
      <nav aria-label="Main navigation">
        <a href="/#how-it-works">How it works</a>
        <a className={active === "withinsta" ? "active" : ""} href="/withinsta">Withinsta</a>
        <a href="/note">Our note</a>
        <a className="cv-site-nav-cta" href="/login">Sign in <ArrowRight size={15} /></a>
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="cv-site-footer">
      <a className="cv-site-footer-brand" href="/"><Mark size={28} /><span>ChatVault</span></a>
      <p>A read-only home for your exported conversations.</p>
      <nav aria-label="Footer navigation">
        <a href="/login">Sign in</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/note">Developer’s note</a><a href="/withinsta">Withinsta</a>
        <a href="https://github.com/helloaashank/OpenWhatsApp" target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={13} /></a>
      </nav>
      <small>ChatVault is an independent project, not affiliated with WhatsApp or Google.</small>
    </footer>
  );
}

export function WithinstaPage() {
  return (
    <main className="cv-site-page">
      <SiteHeader active="withinsta" />
      <section className="cv-within-hero">
        <div className="cv-within-copy">
          <p className="cv-site-kicker"><Heart size={15} /> Something we’re making room for</p>
          <h1>Withinsta is an idea for sharing a little closer.</h1>
          <p className="cv-site-lede">A visual place for the people and moments that feel like yours—built around closeness, not keeping up with everybody.</p>
          <div className="cv-site-actions"><span className="cv-site-button disabled" aria-label="Withinsta is not available yet">Coming soon</span><a className="cv-site-text-link" href="/">Back to ChatVault <ArrowLeft size={15} /></a></div>
          <p className="cv-within-status"><span>Early concept</span> There’s no public signup or launch date yet.</p>
        </div>
        <div className="cv-within-art" aria-label="A private visual-sharing concept shown as message-like memory tiles">
          <div className="cv-within-art-head"><span className="cv-within-avatar">Y</span><span><b>Your people</b><small>A quieter kind of feed</small></span><span className="cv-within-lock"><ShieldCheck size={16} /></span></div>
          <div className="cv-within-tile large"><span>Sunday, saved</span><small>Little moments, shared with your circle</small></div>
          <div className="cv-within-tile-row"><div className="cv-within-tile short"><span>For later</span></div><div className="cv-within-tile short second"><span>From your people</span></div></div>
          <div className="cv-within-art-foot"><Heart size={15} /> A direction we’re exploring, not a finished feature set</div>
        </div>
      </section>
      <section className="cv-site-section cv-within-story">
        <div className="cv-site-section-heading"><p className="cv-site-kicker">The thinking behind it</p><h2>Less audience. More belonging.</h2><p>We’re taking inspiration from the ease of visual social apps and asking a different question: what if sharing felt more like being with your people?</p></div>
        <div className="cv-within-values">
          <article><span>01</span><h3>Personal first</h3><p>The aspiration is a space that feels rooted in real relationships, rather than a stage for strangers or a race for attention.</p></article>
          <article><span>02</span><h3>Moments over metrics</h3><p>We’re drawn to sharing that is about remembering and connecting—not optimizing every photo for a public audience.</p></article>
          <article><span>03</span><h3>Still taking shape</h3><p>Withinsta is only a working idea today. These principles describe the direction, not features that are already built or guaranteed.</p></article>
        </div>
      </section>
      <section className="cv-within-note"><div className="cv-within-note-icon"><MessageCircle size={22} /></div><div><p className="cv-site-kicker">From us</p><h2>Why tell you before it exists?</h2><p>ChatVault is about returning to conversations that matter. Withinsta comes from a nearby thought: the moments we share now should feel as human as the ones we look back on later. We want to build with that care—and be honest that the idea is still becoming.</p><a className="cv-site-text-link" href="/note">Read the developer’s note <ArrowRight size={15} /></a></div></section>
      <div className="cv-within-disclaimer">Withinsta is a concept announcement only. Name, scope, design, availability and timing may change. Nothing on this page is a signup, release promise or description of a live service.</div>
      <SiteFooter />
    </main>
  );
}
