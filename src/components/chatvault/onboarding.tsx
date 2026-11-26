import { useEffect, useState } from "react";
import { Lock, ShieldCheck } from "lucide-react";
import { Mark } from "@/components/chatvault/bits";

const SLIDES = [
  {
    id: "read",
    kicker: "ChatVault",
    title: "Read an exported chat.",
    body: "Drop a WhatsApp export. It opens like the chat, on this phone.",
    tone: "green",
  },
  {
    id: "private",
    kicker: "Private",
    title: "Nothing is uploaded to ChatVault.",
    body: "Sign in with Google. Your original export stays in Drive; parsed chats are cached only in this browser. No analytics.",
    tone: "cream",
  },
  {
    id: "stays",
    kicker: "Drive + this device",
    title: "Close the tab. It stays here.",
    body: "Your source export remains in Drive. This browser keeps a private cache until you clear the library or sign out.",
    tone: "dark",
  },
] as const;

export function Onboarding({ onDone }: { onDone: () => void }) {
  const [index, setIndex] = useState(0);
  const slide = SLIDES[index];
  const last = index === SLIDES.length - 1;

  useEffect(() => {
    if (last) return;
    const timer = window.setTimeout(() => setIndex((n) => Math.min(SLIDES.length - 1, n + 1)), 3400);
    return () => window.clearTimeout(timer);
  }, [index, last]);

  return (
    <main className={`cv-intro tone-${slide.tone}`}>
      <header className="cv-intro-top">
        <Mark size={36} />
        <button type="button" className="cv-intro-skip" onClick={onDone}>
          Skip
        </button>
      </header>
      <div className="cv-intro-copy" key={slide.id}>
        <p className="cv-intro-kicker">{slide.kicker}</p>
        <h1>{slide.title}</h1>
        <p>{slide.body}</p>
      </div>
      <div className="cv-stage" aria-hidden key={`stage-${slide.id}`}>
        {slide.id === "read" && <ReadScene />}
        {slide.id === "private" && <PrivateScene />}
        {slide.id === "stays" && <StaysScene />}
      </div>
      <footer className="cv-intro-foot">
        <div className="cv-dots">
          {SLIDES.map((item, i) => (
            <button
              key={item.id}
              type="button"
              className={i === index ? "cv-dot on" : "cv-dot"}
              aria-label={`Intro ${i + 1}`}
              onClick={() => setIndex(i)}
            />
          ))}
        </div>
        <button type="button" className="cv-btn primary cv-intro-go" onClick={() => (last ? onDone() : setIndex(index + 1))}>
          {last ? "Open ChatVault" : "Next"}
        </button>
      </footer>
    </main>
  );
}

function ReadScene() {
  return (
    <div className="cv-stage-card">
      <div className="cv-float in">Hiii</div>
      <div className="cv-float out">Yeah yeahh</div>
      <div className="cv-float in late">Voice note · 0:22</div>
    </div>
  );
}

function PrivateScene() {
  return (
    <div className="cv-stage-card lock">
      <div className="cv-zip">export.zip</div>
      <div className="cv-lock">
        <Lock size={28} />
      </div>
      <p>Drive source · local cache</p>
    </div>
  );
}

function StaysScene() {
  return (
    <div className="cv-stage-card stay">
      <ShieldCheck size={42} />
      <p>Your Drive, your device</p>
    </div>
  );
}
