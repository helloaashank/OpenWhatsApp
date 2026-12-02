import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, CalendarDays, CheckCheck, Forward, LockKeyhole, Mic, MoreVertical, Paperclip, Smile } from "lucide-react";
import { Avatar, Mark } from "@/components/chatvault/bits";
import { ExportDialog } from "@/components/chatvault/export-dialog";
import { HighlightText } from "@/components/chatvault/highlight";
import { BubbleMedia } from "@/components/chatvault/media";
import { cx, formatBubbleTime, nameColor, renderItems } from "@/lib/chatvault/format";
import { useVault } from "@/lib/chatvault/store";
import type { Message } from "@/lib/chatvault/types";

const INITIAL_MESSAGE_WINDOW = 80;
const MESSAGE_WINDOW_STEP = 80;

export function EmptyThread() {
  return (
    <section className="cv-thread cv-empty-thread" aria-label="No chat selected">
      <div className="cv-empty-center">
        <Mark size={72} />
        <h2>Welcome to ChatVault</h2>
        <p>Select a chat from the list to read its export.</p>
        <span className="cv-empty-privacy"><LockKeyhole size={15} /> Private, read-only archive</span>
      </div>
    </section>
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
  const search = useVault((s) => s.search.trim());
  const closeThread = useVault((s) => s.closeThread);
  const setInfo = useVault((s) => s.setInfo);
  const setTimeline = useVault((s) => s.setTimeline);
  const menu = useVault((s) => s.menu);
  const setMenu = useVault((s) => s.setMenu);
  const clearHighlight = useVault((s) => s.clearHighlight);
  const scroller = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const stickToBottom = useRef(true);
  const touchY = useRef<number | null>(null);
  const userScrollIntent = useRef(false);
  const scrollIntentTimer = useRef<number | null>(null);
  const previousThreadId = useRef<string | null>(null);
  const previousMessageCount = useRef(0);
  const previousHighlightId = useRef<string | null>(null);
  const [lightbox, setLightbox] = useState<{ url: string; mime: string } | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [messageWindow, setMessageWindow] = useState({ threadId: null as string | null, start: 0, end: 0 });
  const highlightIndex = useMemo(
    () => highlightId ? messages.findIndex((message) => message.id === highlightId) : -1,
    [messages, highlightId],
  );
  const initialStart = highlightIndex >= 0
    ? Math.max(0, Math.min(highlightIndex - Math.floor(INITIAL_MESSAGE_WINDOW / 2), messages.length - INITIAL_MESSAGE_WINDOW))
    : Math.max(0, messages.length - INITIAL_MESSAGE_WINDOW);
  const initialRange = {
    threadId,
    start: initialStart,
    end: Math.min(messages.length, initialStart + INITIAL_MESSAGE_WINDOW),
  };
  const savedRange = messageWindow.threadId === threadId ? messageWindow : initialRange;
  const highlightNeedsAnotherRange = highlightIndex >= 0 &&
    (savedRange.start > highlightIndex || savedRange.end <= highlightIndex);
  const activeRange = highlightNeedsAnotherRange ? initialRange : savedRange;
  const visibleStart = activeRange.start;
  const visibleEnd = activeRange.end;
  const visibleMessages = useMemo(() => messages.slice(visibleStart, visibleEnd), [messages, visibleStart, visibleEnd]);
  const pendingScrollHeight = useRef<number | null>(null);
  const loadingWindow = useRef(false);

  const loadOlderMessages = () => {
    const el = scroller.current;
    if (!threadId || !el || visibleStart === 0 || loadingWindow.current) return;
    loadingWindow.current = true;
    pendingScrollHeight.current = el.scrollHeight;
    setMessageWindow({ threadId, start: Math.max(0, visibleStart - MESSAGE_WINDOW_STEP), end: visibleEnd });
  };

  const loadNewerMessages = () => {
    const el = scroller.current;
    if (!threadId || !el || visibleEnd >= messages.length || loadingWindow.current) return;
    loadingWindow.current = true;
    pendingScrollHeight.current = el.scrollHeight;
    setMessageWindow({ threadId, start: visibleStart, end: Math.min(messages.length, visibleEnd + MESSAGE_WINDOW_STEP) });
  };

  useLayoutEffect(() => {
    const el = scroller.current;
    const threadChanged = previousThreadId.current !== threadId;
    const messageCountChanged = previousMessageCount.current !== messages.length;
    const highlightCleared = !!previousHighlightId.current && !highlightId;
    previousThreadId.current = threadId;
    previousMessageCount.current = messages.length;
    previousHighlightId.current = highlightId;
    if (el && pendingScrollHeight.current !== null) {
      el.scrollTop += el.scrollHeight - pendingScrollHeight.current;
      pendingScrollHeight.current = null;
      loadingWindow.current = false;
      return;
    }
    if (threadChanged) {
      userScrollIntent.current = false;
      if (scrollIntentTimer.current !== null) window.clearTimeout(scrollIntentTimer.current);
      scrollIntentTimer.current = null;
    }
    if (!el) return;
    if (highlightId) {
      stickToBottom.current = false;
      el.querySelector(`[data-mid="${CSS.escape(highlightId)}"]`)?.scrollIntoView({ block: "center" });
      return;
    }
    if (highlightCleared && !threadChanged && !messageCountChanged) return;
    if (!threadChanged && (!messageCountChanged || !stickToBottom.current)) return;
    stickToBottom.current = true;
    el.scrollTop = el.scrollHeight;
    const frame = requestAnimationFrame(() => {
      if (stickToBottom.current && scroller.current === el) el.scrollTop = el.scrollHeight;
    });
    return () => cancelAnimationFrame(frame);
  }, [threadId, messages.length, highlightId, visibleStart, visibleEnd]);

  useEffect(() => {
    const el = scroller.current;
    const inner = content.current;
    if (!el || !inner || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      if (stickToBottom.current) el.scrollTop = el.scrollHeight;
    });
    observer.observe(inner);
    return () => observer.disconnect();
  }, [threadId]);

  useEffect(() => () => {
    if (scrollIntentTimer.current !== null) window.clearTimeout(scrollIntentTimer.current);
  }, []);

  useEffect(() => {
    if (!highlightId) return;
    const timer = window.setTimeout(clearHighlight, 2200);
    return () => window.clearTimeout(timer);
  }, [highlightId, clearHighlight]);

  const handleMediaLayout = () => {
    const el = scroller.current;
    if (!el || !stickToBottom.current) return;
    requestAnimationFrame(() => {
      if (stickToBottom.current && scroller.current === el) el.scrollTop = el.scrollHeight;
    });
  };

  const updateFollowFromGesture = (delta: number) => {
    const el = scroller.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
    const nextScroll = Math.max(0, Math.min(maxScroll, el.scrollTop + delta));
    stickToBottom.current = maxScroll - nextScroll < 80;
  };

  const markUserScrollIntent = () => {
    userScrollIntent.current = true;
    if (scrollIntentTimer.current !== null) window.clearTimeout(scrollIntentTimer.current);
    scrollIntentTimer.current = window.setTimeout(() => {
      userScrollIntent.current = false;
      scrollIntentTimer.current = null;
    }, 700);
  };

  const items = useMemo(() => renderItems(visibleMessages, thread?.isGroup ?? false), [visibleMessages, thread?.isGroup]);
  if (!thread) return <EmptyThread />;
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
        <button type="button" className="cv-icon-btn" aria-label="Conversation timeline" title="Timeline and memories" onClick={() => setTimeline(true)}><CalendarDays size={20} /></button>
      </header>
      <div
        className="cv-msgs"
        ref={scroller}
        tabIndex={0}
        aria-label="Conversation messages"
        onPointerDown={markUserScrollIntent}
        onScroll={() => {
          const el = scroller.current;
          if (userScrollIntent.current && el) {
            stickToBottom.current = el.scrollHeight - el.clientHeight - el.scrollTop < 80;
          }
          if (el && el.scrollTop <= 60 && visibleStart > 0) loadOlderMessages();
          if (el && el.scrollHeight - el.clientHeight - el.scrollTop <= 60 && visibleEnd < messages.length) loadNewerMessages();
        }}
        onWheel={(event) => {
          markUserScrollIntent();
          const el = scroller.current;
          const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? el?.clientHeight || 1 : 1;
          updateFollowFromGesture(event.deltaY * scale);
        }}
        onKeyDown={(event) => {
          if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(event.key)) {
            markUserScrollIntent();
          }
        }}
        onTouchStart={(event) => { touchY.current = event.touches[0]?.clientY ?? null; }}
        onTouchMove={(event) => {
          const y = event.touches[0]?.clientY;
          if (y === undefined) return;
          markUserScrollIntent();
          if (touchY.current !== null) updateFollowFromGesture(touchY.current - y);
          touchY.current = y;
        }}
        onTouchEnd={() => { touchY.current = null; }}
        onTouchCancel={() => { touchY.current = null; }}
      >
        <div className="cv-msg-content" ref={content}>
          {visibleStart > 0 && (
            <button type="button" className="cv-history-more" onClick={loadOlderMessages}>
              Load earlier messages
            </button>
          )}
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
                query={search}
                hit={highlightId === item.message.id}
                onOpen={(url, mime) => setLightbox({ url, mime })}
                onMediaLayout={handleMediaLayout}
              />
            ),
          )}
          {visibleEnd < messages.length && (
            <button type="button" className="cv-history-more" onClick={loadNewerMessages}>
              Load later messages
            </button>
          )}
        </div>
      </div>
      <form
        className="cv-composer"
        onSubmit={(event) => event.preventDefault()}
      >
        <button type="button" className="cv-icon-btn" aria-label="Emoji unavailable in archive reader" disabled>
          <Smile size={22} />
        </button>
        <button type="button" className="cv-icon-btn" aria-label="Attachments unavailable in archive reader" disabled>
          <Paperclip size={22} />
        </button>
        <input className="cv-composer-input" readOnly tabIndex={-1} placeholder="Read-only archive" aria-label="Read-only archive" />
        <button type="button" className="cv-icon-btn" aria-label="Voice messages unavailable in archive reader" disabled>
          <Mic size={22} />
        </button>
      </form>
      {menu && (
        <div className="cv-backdrop" onClick={() => setMenu(false)}>
          <div className="cv-sheet" role="dialog" aria-label="Chat menu" onClick={(event) => event.stopPropagation()}>
            <button type="button" className="cv-sheet-item" onClick={() => setInfo(true)}>View contact and media</button>
            <button type="button" className="cv-sheet-item" onClick={() => { setMenu(false); setTimeline(true); }}>Conversation timeline</button>
            <button type="button" className="cv-sheet-item" onClick={() => { setMenu(false); document.querySelector<HTMLInputElement>(".cv-search input")?.focus(); }}>Search conversation</button>
            <button type="button" className="cv-sheet-item" onClick={() => { setMenu(false); setExportOpen(true); }}>Export conversation</button>
            {["Mute notifications", "Disappearing messages", "Wallpaper", "More"].map((label) => <button key={label} type="button" className="cv-sheet-item" aria-label={`${label} unavailable in archive reader`} title="Unavailable in archive reader" disabled>{label}</button>)}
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
      {exportOpen && <ExportDialog thread={thread} messages={messages} onClose={() => setExportOpen(false)} />}
    </section>
  );
}

function MessageView({
  message,
  tight,
  tail,
  showName,
  query,
  hit,
  onOpen,
  onMediaLayout,
}: {
  message: Message;
  tight: boolean;
  tail: boolean;
  showName: boolean;
  query: string;
  hit: boolean;
  onOpen: (url: string, mime: string) => void;
  onMediaLayout: () => void;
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
        <BubbleMedia message={message} onOpen={onOpen} onLayout={onMediaLayout} />
        {text && <span className="cv-text"><HighlightText text={text} query={query} /></span>}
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
