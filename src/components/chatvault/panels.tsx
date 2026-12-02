import { useMemo, useState } from "react";
import { ArrowLeft, CalendarDays, Phone, PhoneMissed, Users, Video } from "lucide-react";
import { Avatar } from "@/components/chatvault/bits";
import { useMediaUrl } from "@/components/chatvault/media";
import { callLabel, formatListTime } from "@/lib/chatvault/format";
import { useVault } from "@/lib/chatvault/store";
import type { Message } from "@/lib/chatvault/types";

export function Updates() {
  const owner = useVault((s) => s.ownerName);
  const color = useVault((s) => s.threads[0]?.colorIndex ?? 0);
  return (
    <section className="cv-tab-page" aria-label="Updates">
      <header className="cv-header">
        <h1 className="cv-header-title">Updates</h1>
      </header>
      <div className="cv-scroll">
        <button type="button" className="cv-row" aria-label="My status unavailable in archive reader" title="Unavailable in archive reader" disabled>
          <Avatar name={owner} colorIndex={color} />
          <span className="cv-row-text">
            <span className="cv-row-title">My status</span>
            <span className="cv-row-preview">Add to my status</span>
          </span>
        </button>
        <div className="cv-section-label">Channels</div>
        <div className="cv-empty">
          <h2>No channels</h2>
          <p>Status and channels aren’t included in a chat export.</p>
        </div>
      </div>
    </section>
  );
}

export function Communities() {
  return (
    <section className="cv-tab-page" aria-label="Communities">
      <header className="cv-header">
        <h1 className="cv-header-title">Communities</h1>
      </header>
      <div className="cv-empty">
        <Users size={56} />
        <h2>No communities</h2>
        <p>Community structure isn’t in a chat export.</p>
        <button type="button" className="cv-btn primary" title="Community creation is unavailable in archive reader" disabled>
          Start a community
        </button>
      </div>
    </section>
  );
}

export function Calls() {
  const messages = useVault((s) => s.messages);
  const threads = useVault((s) => s.threads);
  const openThread = useVault((s) => s.openThread);
  const byId = new Map(threads.map((thread) => [thread.id, thread]));
  const calls = messages
    .filter((message) => message.callKind)
    .map((message) => ({ message, thread: byId.get(message.threadId) }))
    .filter((row): row is { message: Message; thread: NonNullable<typeof row.thread> } => !!row.thread)
    .sort((a, b) => b.message.ts - a.message.ts);

  return (
    <section className="cv-tab-page" aria-label="Calls">
      <header className="cv-header">
        <h1 className="cv-header-title">Calls</h1>
      </header>
      <div className="cv-scroll">
        {calls.length === 0 && (
          <div className="cv-empty">
            <Phone size={48} />
            <h2>No calls</h2>
            <p>Missed, voice, and video calls show up here only when the export includes them.</p>
          </div>
        )}
        {calls.map(({ message, thread }) => {
          const missed = message.callKind === "missed-voice" || message.callKind === "missed-video";
          const video = message.callKind === "video" || message.callKind === "missed-video";
          return (
            <div key={message.id} className="cv-row">
              <button type="button" className="cv-header-id" onClick={() => openThread(thread.id, message.id)}>
                <Avatar name={thread.title} colorIndex={thread.colorIndex} />
                <span className="cv-header-copy">
                  <span className="cv-header-name">{thread.title}</span>
                  <span className={missed ? "cv-header-sub cv-inline cv-call-sub missed" : "cv-header-sub cv-inline"}>
                    {video ? <Video size={14} /> : missed ? <PhoneMissed size={14} /> : <Phone size={14} />}
                    {message.callKind ? callLabel(message.callKind) : message.text}
                  </span>
                </span>
              </button>
              <span className="cv-row-time">{formatListTime(message.ts)}</span>
              <button type="button" className="cv-icon-btn" aria-label="Calling unavailable in archive reader" title="Calling is unavailable in archive reader" disabled>
                {video ? <Video size={20} /> : <Phone size={20} />}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function TimelinePanel() {
  const open = useVault((s) => s.timeline);
  const threadId = useVault((s) => s.openThreadId);
  const threads = useVault((s) => s.threads);
  const allMessages = useVault((s) => s.messages);
  const close = useVault((s) => s.setTimeline);
  const openThread = useVault((s) => s.openThread);
  const [date, setDate] = useState("");
  const thread = threads.find((item) => item.id === threadId);
  const messages = useMemo(() => allMessages.filter((item) => item.threadId === threadId), [allMessages, threadId]);
  const months = useMemo(() => {
    const grouped = new Map<string, Message[]>();
    for (const message of messages) {
      const d = new Date(message.ts);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      grouped.set(key, [...(grouped.get(key) || []), message]);
    }
    return [...grouped.entries()].sort(([a], [b]) => b.localeCompare(a));
  }, [messages]);
  const memories = useMemo(() => {
    const now = new Date();
    return messages.filter((message) => {
      const d = new Date(message.ts);
      return d.getFullYear() < now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
    }).sort((a, b) => b.ts - a.ts);
  }, [messages]);
  if (!open || !thread) return null;
  const jumpToDate = () => {
    if (!date || !messages.length) return;
    const target = new Date(`${date}T12:00:00`).getTime();
    const nearest = messages.reduce((best, message) => Math.abs(message.ts - target) < Math.abs(best.ts - target) ? message : best);
    openThread(thread.id, nearest.id);
  };
  return <aside className="cv-info cv-timeline" aria-label="Conversation timeline">
    <header className="cv-header"><button type="button" className="cv-icon-btn" aria-label="Close timeline" onClick={() => close(false)}><ArrowLeft size={22} /></button><h1 className="cv-header-title">Timeline</h1></header>
    <div className="cv-scroll">
      <div className="cv-section-label">Jump to a date</div>
      <div className="cv-timeline-date"><input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Choose a date" /><button type="button" className="cv-btn primary" disabled={!date || !messages.length} onClick={jumpToDate}>Go</button></div>
      {memories.length > 0 && <><div className="cv-section-label">On this day</div>{memories.map((m) => <button type="button" key={m.id} className="cv-memory" onClick={() => openThread(thread.id, m.id)}><CalendarDays size={17} /><span><b>{new Date(m.ts).getFullYear()}</b><small>{m.sender ? `${m.sender}: ` : ""}{m.text || m.mediaName || "Attachment"}</small></span></button>)}</>}
      <div className="cv-section-label">Browse by month</div>
      {months.map(([key, rows]) => { const [year, month] = key.split("-").map(Number); const first = rows[0]; return <button type="button" key={key} className="cv-timeline-month" onClick={() => openThread(thread.id, first.id)}><span>{new Date(year, month - 1, 1).toLocaleDateString(undefined, { month: "long", year: "numeric" })}</span><small>{rows.length.toLocaleString()} messages</small></button>; })}
    </div>
  </aside>;
}

export function InfoPanel() {
  const open = useVault((s) => s.info);
  const openThreadId = useVault((s) => s.openThreadId);
  const threads = useVault((s) => s.threads);
  const allMessages = useVault((s) => s.messages);
  const setInfo = useVault((s) => s.setInfo);
  const openThread = useVault((s) => s.openThread);
  const thread = useMemo(
    () => threads.find((item) => item.id === openThreadId) || null,
    [threads, openThreadId],
  );
  const messages = useMemo(
    () => allMessages.filter((item) => item.threadId === openThreadId),
    [allMessages, openThreadId],
  );
  if (!open || !thread) return null;
  const media = messages.filter((message) => message.mediaRole || message.mediaName || /<media omitted>/i.test(message.raw));
  return (
    <aside className="cv-info" aria-label="Contact info">
      <header className="cv-header">
        <button type="button" className="cv-icon-btn" aria-label="Back" onClick={() => setInfo(false)}>
          <ArrowLeft size={22} />
        </button>
        <h1 className="cv-header-title">Info</h1>
      </header>
      <div className="cv-scroll">
        <div className="cv-info-hero">
          <Avatar name={thread.title} colorIndex={thread.colorIndex} size="lg" />
          <div className="cv-profile-name">{thread.title}</div>
          <div className="cv-profile-sub">
            {thread.isGroup ? `${thread.participants.length} people` : "Chat export"}
          </div>
        </div>
        {thread.isGroup && thread.participants.length > 0 && (
          <>
            <div className="cv-section-label">People</div>
            {thread.participants.map((name) => (
              <div key={name} className="cv-dead-row">
                <Avatar name={name} colorIndex={name.length} size="sm" />
                <span className="cv-dead-label">{name}</span>
              </div>
            ))}
          </>
        )}
        <div className="cv-section-label">Media, links, and files <span>{media.length}</span></div>
        {media.length === 0 ? (
          <p className="cv-muted cv-pad">No attachments in this chat.</p>
        ) : (
          <div className="cv-grid">
            {media.map((message) => (
              <MediaTile key={message.id} message={message} onClick={() => openThread(thread.id, message.id)} />
            ))}
          </div>
        )}
        <div className="cv-section-label">Starred messages</div>
        <p className="cv-muted cv-pad">No starred messages. Stars aren’t marked in a chat export.</p>
        {["Mute", "Disappearing messages", "Encryption", "Block"].map((label) => (
          <button key={label} type="button" className="cv-dead-row" aria-label={`${label} unavailable in archive reader`} title="Unavailable in archive reader" disabled>
            <span className="cv-dead-label">{label}</span>
          </button>
        ))}
      </div>
    </aside>
  );
}

function MediaTile({ message, onClick }: { message: Message; onClick: () => void }) {
  const media = useMediaUrl(message.mediaId);
  return (
    <button type="button" className="cv-gallery-item" onClick={onClick} title={`Open message · ${message.mediaName || message.mediaRole || "attachment"}`}>
      {media.url && (message.mediaRole === "photo" || message.mediaRole === "gif" || message.mediaRole === "sticker") ? <img src={media.url} alt={message.mediaName || message.mediaRole || "Chat attachment"} loading="lazy" /> :
        media.url && message.mediaRole === "video" ? <video src={media.url} muted playsInline preload="metadata" /> :
        <span className="cv-gallery-label">{media.missing || (message.mediaId && !media.url) || /<media omitted>/i.test(message.raw) ? "Missing from export" : (message.mediaName || message.mediaRole || "Attachment")}</span>}
      <small>{message.mediaRole || "file"}</small>
    </button>
  );
}
