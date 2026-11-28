import { useMemo, useRef, useState } from "react";
import { Camera, CheckCheck, MessageSquarePlus, MoreVertical, Search, X } from "lucide-react";
import { Avatar, Mark } from "@/components/chatvault/bits";
import { formatListTime, snippet } from "@/lib/chatvault/format";
import { useVault } from "@/lib/chatvault/store";
import { DrivePicker } from "@/components/chatvault/drive-picker";

export function ChatList() {
  const threads = useVault((s) => s.threads);
  const messages = useVault((s) => s.messages);
  const search = useVault((s) => s.search);
  const setSearch = useVault((s) => s.setSearch);
  const openThread = useVault((s) => s.openThread);
  const openId = useVault((s) => s.openThreadId);
  const sample = useVault((s) => s.threads.some((thread) => thread.isSample) && !s.meta?.hasReal);
  const listMenu = useVault((s) => s.listMenu);
  const setListMenu = useVault((s) => s.setListMenu);
  const setTab = useVault((s) => s.setTab);
  const publishFiles = useVault((s) => s.publishFiles);
  const fileRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [filter, setFilter] = useState<"all" | "unread" | "groups">("all");
  const [driveOpen, setDriveOpen] = useState(false);
  const query = search.trim().toLowerCase();
  const lastByThread = useMemo(() => {
    const map = new Map<string, (typeof messages)[number]>();
    for (const message of messages) map.set(message.threadId, message);
    return map;
  }, [messages]);
  const visible = threads.filter((thread) => (filter === "groups" ? thread.isGroup : true));
  const titleHits = query ? visible.filter((thread) => thread.title.toLowerCase().includes(query)) : visible;
  const messageHits = query
    ? messages.filter((message) => `${message.raw}\n${message.text}`.toLowerCase().includes(query)).slice(0, 80)
    : [];
  const threadById = new Map(threads.map((thread) => [thread.id, thread]));

  return (
    <>
      <header className="cv-header cv-list-header">
        <div className="cv-list-brand">
          <Mark size={30} />
          <h1 className="cv-brand-title">Chats</h1>
        </div>
        <button type="button" className="cv-icon-btn" aria-label="Camera, unavailable in archive reader" title="Unavailable in archive reader" disabled>
          <Camera size={22} />
        </button>
        <button type="button" className="cv-icon-btn" aria-label="Search" onClick={() => searchRef.current?.focus()}>
          <Search size={22} />
        </button>
        <button type="button" className="cv-icon-btn" aria-label="Menu" onClick={() => setListMenu(true)}>
          <MoreVertical size={22} />
        </button>
      </header>
      {sample && <div className="cv-banner">Sample chat — generated on this device, not an export.</div>}
      <div className="cv-search-wrap">
        <label className="cv-search">
          <Search size={16} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") event.preventDefault();
            }}
            placeholder="Search chats or messages"
            aria-label="Search chats or messages"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            ref={searchRef}
          />
          {search && (
            <button type="button" className="cv-icon-btn" aria-label="Clear search" onClick={() => setSearch("")}>
              <X size={16} />
            </button>
          )}
        </label>
      </div>
      {!query && (
        <div className="cv-chips" role="tablist" aria-label="Filter chats">
          {(
            [
              ["all", "All"],
              ["unread", "Unread"],
              ["groups", "Groups"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={filter === id}
              className={filter === id ? "cv-chip-btn on" : "cv-chip-btn"}
              onClick={() => setFilter(id)}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      <div className="cv-scroll cv-rows">
        {!query && filter === "unread" && (
          <div className="cv-empty">
            <h2>No unread chats</h2>
            <p>An export doesn’t include unread badges, so nothing is marked unread.</p>
          </div>
        )}
        {!query && filter === "groups" && visible.length === 0 && (
          <div className="cv-empty">
            <h2>No groups</h2>
            <p>Group chats show up here when an export is a group.</p>
          </div>
        )}
        {!query &&
          filter !== "unread" &&
          visible.map((thread) => (
            <ThreadRow
              key={thread.id}
              title={thread.title}
              preview={thread.preview}
              time={formatListTime(thread.lastTs)}
              colorIndex={thread.colorIndex}
              active={thread.id === openId}
              tick={!!lastByThread.get(thread.id)?.outgoing}
              onClick={() => openThread(thread.id)}
            />
          ))}
        {query && (
          <>
            <div className="cv-section-label">Chats</div>
            {titleHits.length === 0 && <p className="cv-muted cv-pad">No chat titles match.</p>}
            {titleHits.map((thread) => (
              <ThreadRow
                key={thread.id}
                title={thread.title}
                preview={thread.preview}
                time={formatListTime(thread.lastTs)}
                colorIndex={thread.colorIndex}
                active={thread.id === openId}
                tick={!!lastByThread.get(thread.id)?.outgoing}
                onClick={() => openThread(thread.id)}
              />
            ))}
            <div className="cv-section-label">Messages</div>
            {messageHits.length === 0 && <p className="cv-muted cv-pad">No messages match.</p>}
            {messageHits.map((message) => {
              const thread = threadById.get(message.threadId);
              if (!thread) return null;
              return (
                <ThreadRow
                  key={message.id}
                  title={thread.title}
                  preview={snippet(message.raw || message.text, query)}
                  time={formatListTime(message.ts)}
                  colorIndex={thread.colorIndex}
                  active={false}
                  tick={message.outgoing}
                  onClick={() => openThread(thread.id, message.id)}
                />
              );
            })}
          </>
        )}
      </div>
      <button type="button" className="cv-fab" aria-label="Add an export" onClick={() => fileRef.current?.click()}>
        <MessageSquarePlus size={24} />
      </button>
      {listMenu && (
        <div className="cv-backdrop" onClick={() => setListMenu(false)}>
          <div className="cv-sheet" role="dialog" aria-label="Chats menu" onClick={(event) => event.stopPropagation()}>
            <button
              type="button"
              className="cv-sheet-item"
              onClick={() => {
                setListMenu(false);
                fileRef.current?.click();
              }}
            >
              Add an export
            </button>
            <button
              type="button"
              className="cv-sheet-item"
              onClick={() => {
                setListMenu(false);
                setDriveOpen(true);
              }}
            >
              Choose from Drive
            </button>
            <button
              type="button"
              className="cv-sheet-item"
              onClick={() => {
                setListMenu(false);
                setTab("settings");
              }}
            >
              Settings
            </button>
            <button type="button" className="cv-sheet-item" aria-label="New group unavailable in archive reader" title="Unavailable in archive reader" disabled>
              New group
            </button>
            <button type="button" className="cv-sheet-item" aria-label="New broadcast unavailable in archive reader" title="Unavailable in archive reader" disabled>
              New broadcast
            </button>
            <button type="button" className="cv-sheet-item" aria-label="Starred messages unavailable in archive reader" title="Unavailable in archive reader" disabled>
              Starred messages
            </button>
          </div>
        </div>
      )}
      <input
        ref={fileRef}
        hidden
        type="file"
        multiple
        accept=".zip,.txt,application/zip,text/plain"
        onChange={(event) => {
          const files = [...(event.target.files || [])];
          event.target.value = "";
          if (files.length) void publishFiles(files);
        }}
      />
      <DrivePicker open={driveOpen} onClose={() => setDriveOpen(false)} />
    </>
  );
}

function ThreadRow({
  title,
  preview,
  time,
  colorIndex,
  active,
  tick,
  onClick,
}: {
  title: string;
  preview: string;
  time: string;
  colorIndex: number;
  active: boolean;
  tick?: boolean;
  onClick: () => void;
}) {
  return (
    <button type="button" className={active ? "cv-row active" : "cv-row"} onClick={onClick}>
      <Avatar name={title} colorIndex={colorIndex} />
      <span className="cv-row-text">
        <span className="cv-row-top">
          <span className="cv-row-title">{title}</span>
          <span className="cv-row-time">{time}</span>
        </span>
        <span className="cv-row-preview">
          {tick && <CheckCheck className="cv-preview-tick" size={16} strokeWidth={2.4} aria-hidden />}
          {preview}
        </span>
      </span>
    </button>
  );
}
