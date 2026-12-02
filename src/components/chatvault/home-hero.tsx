import { useState } from "react";
import { Archive, Check, ChevronRight, LockKeyhole, Pause, Play, RotateCcw, Search, ShieldCheck, Sparkles } from "lucide-react";

type Scene = {
  label: string;
  title: string;
  subtitle: string;
  match: string;
};

const scenes: Scene[] = [
  {
    label: "Memory",
    title: "A moment, found again.",
    subtitle: "A sample conversation, brought back in a familiar view.",
    match: "That was a good day.",
  },
  {
    label: "Search",
    title: "Find the line you remember.",
    subtitle: "Search helps bring an old name, phrase, or moment back into view.",
    match: "Found in Sam’s chat",
  },
  {
    label: "Private",
    title: "Your archive stays yours.",
    subtitle: "The archive opens in your browser, in a read-only view.",
    match: "Only on this device",
  },
];

export default function HomeHero() {
  const [activeScene, setActiveScene] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [animationKey, setAnimationKey] = useState(0);
  const scene = scenes[activeScene];

  const replay = () => {
    setPlaying(true);
    setAnimationKey((key) => key + 1);
  };

  const chooseScene = (index: number) => {
    setActiveScene(index);
    replay();
  };

  return (
    <section className="cv-hp-hero" aria-labelledby="cv-home-title">
      <div className="cv-hp-copy">
        <p className="cv-site-kicker"><Sparkles size={15} /> A softer way back to your conversations</p>
        <h1 id="cv-home-title">The little things deserve a beautiful way back.</h1>
        <p className="cv-hp-lede">Bring an exported WhatsApp conversation back into view—in a familiar, private, read-only space made for finding the moments you miss.</p>
        <div className="cv-hp-proof" aria-label="ChatVault principles">
          <span><ShieldCheck size={16} /> Private on your device</span>
          <i aria-hidden="true" />
          <span><Archive size={16} /> Read-only archive</span>
        </div>
        <div className="cv-hp-actions">
          <a className="cv-site-button primary" href="/login">Open your archive <ChevronRight size={17} /></a>
          <a className="cv-hp-text-link" href="#how-it-works">How it works <span aria-hidden="true">↓</span></a>
        </div>
      </div>

      <div className="cv-hp-stage" id="cv-hp-motion" role="region" aria-label="Interactive ChatVault archive preview">
        <div className="cv-hp-glow" aria-hidden="true" />
        <div className="cv-hp-orbit cv-hp-orbit-a" aria-hidden="true" />
        <div className="cv-hp-orbit cv-hp-orbit-b" aria-hidden="true" />
        <div className="cv-hp-float cv-hp-float-top"><span className="cv-hp-float-icon"><ShieldCheck size={16} /></span><span><b>Private by design</b><small>In your browser</small></span></div>
        <div className="cv-hp-float cv-hp-float-bottom"><span className="cv-hp-live-dot" /><span><b>{scene.match}</b><small>Found in your archive</small></span></div>

        <div className={`cv-hp-window ${playing ? "is-playing" : ""}`}>
          <div className="cv-hp-window-bar">
            <div className="cv-hp-window-dots" aria-hidden="true"><i /><i /><i /></div>
            <span>ChatVault <small>· sample archive</small></span>
            <span className="cv-hp-lock"><LockKeyhole size={13} /> On device</span>
          </div>
          <div className="cv-hp-app">
            <aside className="cv-hp-chat-list" aria-label="Sample chat list">
              <div className="cv-hp-list-head"><b>Chats</b><span>Archive</span></div>
              <div className="cv-hp-search"><Search size={13} /> Search conversations</div>
              <div className="cv-hp-contact selected"><span className="cv-hp-avatar">S</span><span><b>Sam</b><small>That was a good day.</small></span><time>9:42</time></div>
              <div className="cv-hp-contact"><span className="cv-hp-avatar alt">F</span><span><b>Family</b><small>Photo</small></span><time>Mon</time></div>
              <div className="cv-hp-contact"><span className="cv-hp-avatar sand">J</span><span><b>Jamie</b><small>See you soon</small></span><time>Sun</time></div>
              <div className="cv-hp-list-note"><LockKeyhole size={12} /> Read-only archive</div>
            </aside>
            <div className="cv-hp-thread">
              <div className="cv-hp-thread-head"><span className="cv-hp-avatar">S</span><span><b>Sam</b><small>Sample conversation</small></span><span className="cv-hp-thread-date">Saturday, 12 June</span></div>
              <div className="cv-hp-messages" key={animationKey}>
                <div className="cv-hp-date-pill">June 12 · A day to remember</div>
                <div className={`cv-hp-bubble in ${playing ? "arrive-one" : ""}`}>Found that old photo from the trip.<small>9:41 PM</small></div>
                <div className={`cv-hp-bubble out ${playing ? "arrive-two" : ""}`}>I remember this day.<small>9:42 PM <Check size={11} /></small></div>
                <div className={`cv-hp-bubble in ${playing ? "arrive-three" : ""}`}>That was a good day.<small>9:42 PM</small></div>
                <div className={`cv-hp-moment ${activeScene === 1 ? "is-search-match" : ""}`}><span className="cv-hp-photo-mark"><Sparkles size={17} /></span><span><b>{scene.title}</b><small>{scene.subtitle}</small></span><ChevronRight size={15} /></div>
              </div>
              <div className="cv-hp-readonly"><LockKeyhole size={12} /> A familiar view. Still read-only.</div>
            </div>
          </div>
        </div>

        <div className="cv-hp-controls" role="group" aria-label="Interactive archive preview controls">
          <div className="cv-hp-scene-tabs" role="group" aria-label="Choose a preview scene">
            {scenes.map((item, index) => (
              <button key={item.label} type="button" className={activeScene === index ? "active" : ""} aria-pressed={activeScene === index} onClick={() => chooseScene(index)}>{item.label}</button>
            ))}
          </div>
          <div className="cv-hp-play-controls">
            <button type="button" className="cv-hp-play" aria-pressed={playing} onClick={() => setPlaying((value) => !value)}>
              {playing ? <Pause size={15} /> : <Play size={15} fill="currentColor" />}
              {playing ? "Pause motion" : "Play the motion"}
            </button>
            <button type="button" className="cv-hp-replay" aria-label="Replay motion" title="Replay motion" onClick={replay}><RotateCcw size={15} /></button>
          </div>
        </div>
        <p className="cv-hp-control-hint">Choose a scene to explore a moment, then play its motion.</p>
      </div>
    </section>
  );
}
