import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, CheckCheck, Forward, Mic, MoreVertical, Paperclip, Smile } from "lucide-react";
import { Avatar } from "@/components/chatvault/bits";
import { BubbleMedia } from "@/components/chatvault/media";
import { cx, formatBubbleTime, nameColor, renderItems } from "@/lib/chatvault/format";
import { useVault } from "@/lib/chatvault/store";
import type { Message } from "@/lib/chatvault/types";

export function EmptyThread() {
  return (
    <div className="cv-empty">
      <h2>Select a chat</h2>
      <p>Choose a thread to read it here. Nothing is sent, and nothing leaves this device.</p>
    </div>
  );
}

export function Thread() {
  const threadId = useVault((s) => s.openThreadId);
  const threads = useVault((s) => s.threads);
  const allMessages = useVault((s) => s.messages);
  const thread = useMemo(() => threads.find((item) => item.id === threadId) || null, [threads, threadId]);
  const messages = useMemo(
    () => allMessages.filter((item) => item.threadId === threadId),
    [allMessages, threadId],
  );
  const highlightId = useVault((s) => s.highlightId);
  const closeThread = useVault((s) => s.closeThread);
  const setInfo = useVault((s) => s.setInfo);
  const menu = useVault((s) => s.menu);
  const setMenu = useVault((s) => s.setMenu);
  const clearHighlight = useVault((s) => s.clearHighlight);
  const scroller = useRef<HTMLDivElement>(null);
  const [lightbox, setLightbox] = useState<{ url: string; mime: string } | null>(null);

  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    if (highlightId) {
      el.querySelector(`[data-mid="${CSS.escape(highlightId)}"]`)?.scrollIntoView({ block: "center" });
    } else {
      el.scrollTop = el.scrollHeight;
    }
  }, [threadId, messages.length, highlightId]);

  useEffect(() => {
    if (!highlightId) return;
    const timer = window.setTimeout(clearHighlight, 2200);
    return () => window.clearTimeout(timer);
  }, [highlightId, clearHighlight]);

  if (!thread) return <EmptyThread />;
  const items = renderItems(messages, thread.isGroup);
  const subtitle = thread.isGroup
    ? `group · ${Math.max(thread.participants.length, 1)} people`
    : "tap for info";

  return (
    <section className="cv-thread" aria-label={thread.title}>
      <header className="cv-header">
        <button type="button" className="cv-back" aria-label="Back" onClick={closeThread}>
          <ArrowLeft size={22} />
        </button>
        <button type="button" className="cv-header-id" onClick={() => setInfo(true)}>
          <Avatar name={thread.title} colorIndex={thread.colorIndex} size="sm" />
          <span className="cv-header-copy">
            <span className="cv-header-name">{thread.title}</span>
            <span className="cv-header-sub">{subtitle}</span>
          </span>
        </button>
        <button type="button" className="cv-icon-btn" aria-label="Menu" onClick={() => setMenu(true)}>
          <MoreVertical size={22} />
        </button>
      </header>
      <div className="cv-msgs" ref={scroller}>
        {thread.skippedCount > 0 && (
          <details className="cv-skipped">
            <summary>
              Skipped {thread.skippedCount} line{thread.skippedCount === 1 ? "" : "s"} with an unrecognized date
            </summary>
            <ul>
              {thread.skipped.map((line, index) => (
                <li key={index}>{line}</li>
              ))}
            </ul>
          </details>
        )}
        {messages.length === 0 && (
          <div className="cv-empty">
            <h2>No messages</h2>
            <p>This file didn’t contain any lines this viewer could read.</p>
          </div>
        )}
        {items.map((item) =>
          item.type === "chip" ? (
            <div key={item.id} className="cv-day">
              {item.label}
            </div>
          ) : (
            <MessageView
              key={item.message.id}
              message={item.message}
              tight={item.tight}
              tail={item.tail}
              showName={item.showName}
              hit={highlightId === item.message.id}
              onOpen={(url, mime) => setLightbox({ url, mime })}
            />
          ),
        )}
      </div>
      <form
        className="cv-composer"
        onSubmit={(event) => event.preventDefault()}
      >
        <button type="button" className="cv-icon-btn" aria-label="Emoji, unavailable" onClick={() => {}}>
          <Smile size={22} />
        </button>
        <button type="button" className="cv-icon-btn" aria-label="Attach, unavailable" onClick={() => {}}>
          <Paperclip size={22} />
        </button>
        <input className="cv-composer-input" readOnly tabIndex={-1} placeholder="Message" aria-label="Message, unavailable" />
        <button type="button" className="cv-icon-btn" aria-label="Voice message, unavailable" onClick={() => {}}>
          <Mic size={22} />
        </button>
      </form>
      {menu && (
        <div className="cv-backdrop" onClick={() => setMenu(false)}>
          <div className="cv-sheet" role="dialog" aria-label="Chat menu" onClick={(event) => event.stopPropagation()}>
            {["View contact", "Media, links, and docs", "Search", "Mute notifications", "Disappearing messages", "Wallpaper", "More"].map(
              (label) => (
                <button key={label} type="button" className="cv-sheet-item" onClick={() => {}}>
                  {label}
                </button>
              ),
            )}
          </div>
        </div>
      )}
      {lightbox && (
        <div className="cv-lightbox" role="dialog" aria-label="Photo">
          <header className="cv-header">
            <button type="button" className="cv-icon-btn" aria-label="Close" onClick={() => setLightbox(null)}>
              <ArrowLeft size={22} />
            </button>
          </header>
          {lightbox.mime.startsWith("video/") ? (
            <video src={lightbox.url} controls playsInline autoPlay />
          ) : (
            <img src={lightbox.url} alt="" />
          )}
        </div>
      )}
    </section>
  );
}

function MessageView({
  message,
  tight,
  tail,
  showName,
  hit,
  onOpen,
}: {
  message: Message;
  tight: boolean;
  tail: boolean;
  showName: boolean;
  hit: boolean;
  onOpen: (url: string, mime: string) => void;
}) {
  if (message.system) {
    const missed = message.callKind === "missed-voice" || message.callKind === "missed-video";
    return (
      <div className={cx("cv-sys", missed && "danger")} data-mid={message.id}>
        {message.text}
      </div>
    );
  }
  const sticker = message.mediaRole === "sticker";
  const time = formatBubbleTime(message.ts);
  const edited = /<This message was edited>/i.test(message.text);
  const text = edited ? message.text.replace(/\s*<This message was edited>/gi, "").replace(/\s+$/g, "") : message.text;
  const mediaTimeOnImage =
    !text && (message.mediaRole === "photo" || message.mediaRole === "gif");
  return (
    <div className={cx("cv-msg", message.outgoing ? "out" : "in", tight ? "tight" : "loose", hit && "cv-hit")} data-mid={message.id}>
      <div
        className={cx(
          sticker ? "cv-sticker" : "cv-bubble",
          !sticker && (message.outgoing ? "out" : "in"),
          !sticker && tail && "tail",
          !sticker && message.mediaRole && message.mediaRole !== "voice" && message.mediaRole !== "audio" && message.mediaRole !== "document" && "media",
        )}
      >
        {showName && message.sender && <div className={cx("cv-name", `cv-n${nameColor(message.sender)}`)}>{message.sender}</div>}
        {message.forwarded && (
          <div className="cv-fwd">
            <Forward size={14} /> Forwarded
          </div>
        )}
        {message.reply && <div className="cv-quote">{message.reply}</div>}
        <BubbleMedia message={message} onOpen={onOpen} />
        {text && <span className="cv-text">{text}</span>}
        {!mediaTimeOnImage && (
          <span className="cv-meta">
            {edited && <span className="cv-edited">Edited</span>}
            {time}
            {message.outgoing && <CheckCheck className="cv-ticks" size={16} strokeWidth={2.4} aria-hidden />}
          </span>
        )}
      </div>
    </div>
  );
}
