import { useMemo } from "react";
import { ArrowLeft, Phone, PhoneMissed, Users, Video } from "lucide-react";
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

export function InfoPanel() {
  const open = useVault((s) => s.info);
  const openThreadId = useVault((s) => s.openThreadId);
  const threads = useVault((s) => s.threads);
  const allMessages = useVault((s) => s.messages);
  const setInfo = useVault((s) => s.setInfo);
  const thread = useMemo(
    () => threads.find((item) => item.id === openThreadId) || null,
    [threads, openThreadId],
  );
  const messages = useMemo(
    () => allMessages.filter((item) => item.threadId === openThreadId),
    [allMessages, openThreadId],
  );
  if (!open || !thread) return null;
  const media = messages.filter((message) => message.mediaId && (message.mediaRole === "photo" || message.mediaRole === "video" || message.mediaRole === "gif"));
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
        <div className="cv-section-label">Media</div>
        {media.length === 0 ? (
          <p className="cv-muted cv-pad">No photos or videos in this chat.</p>
        ) : (
          <div className="cv-grid">
            {media.map((message) => (
              <MediaTile key={message.id} id={message.mediaId!} />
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

function MediaTile({ id }: { id: string }) {
  const media = useMediaUrl(id);
  return (
    <div>
      {media.url ? (
        media.mime.startsWith("video/") ? (
          <video src={media.url} muted playsInline />
        ) : (
          <img src={media.url} alt="" />
        )
      ) : (
        <span />
      )}
    </div>
  );
}
