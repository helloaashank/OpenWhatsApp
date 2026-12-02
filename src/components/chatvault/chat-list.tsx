import { useEffect, useMemo, useRef, useState } from "react";
import { Camera, CheckCheck, ChevronDown, ChevronLeft, ChevronRight, Filter, MessageSquarePlus, MoreVertical, Search, X } from "lucide-react";
import { Avatar, Mark } from "@/components/chatvault/bits";
import { HighlightText } from "@/components/chatvault/highlight";
import { formatListTime, snippet } from "@/lib/chatvault/format";
import { useVault } from "@/lib/chatvault/store";
import { DrivePicker } from "@/components/chatvault/drive-picker";
import type { MediaRole, Message } from "@/lib/chatvault/types";

const attachmentOptions: Array<{ value: "all" | MediaRole | "links"; label: string }> = [
  { value: "all", label: "Any attachment" },
  { value: "photo", label: "Photos" },
  { value: "video", label: "Videos" },
  { value: "gif", label: "GIFs" },
  { value: "sticker", label: "Stickers" },
  { value: "voice", label: "Voice notes" },
  { value: "audio", label: "Audio" },
  { value: "document", label: "Documents" },
  { value: "links", label: "Links" },
];

function hasLink(message: Message): boolean {
  return /https?:\/\/[^\s<>]+/i.test(message.text || message.raw);
}

function localStart(date: string): number {
  return date ? new Date(`${date}T00:00:00`).getTime() : Number.NEGATIVE_INFINITY;
}

function localEnd(date: string): number {
  return date ? new Date(`${date}T23:59:59.999`).getTime() : Number.POSITIVE_INFINITY;
}

export function ChatList() {
  const threads = useVault((s) => s.threads);
  const messages = useVault((s) => s.messages);
  const search = useVault((s) => s.search);
  const filters = useVault((s) => s.searchFilters);
  const setSearch = useVault((s) => s.setSearch);
  const setFilters = useVault((s) => s.setSearchFilters);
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
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [driveOpen, setDriveOpen] = useState(false);
  const [selectedResult, setSelectedResult] = useState(-1);
  const query = search.trim();
  const queryLower = query.toLocaleLowerCase();
  const activeFilters = !!(filters.person || filters.from || filters.to || filters.attachment !== "all");
  const searching = !!query || activeFilters;
  const from = localStart(filters.from);
  const to = localEnd(filters.to);

  const lastByThread = useMemo(() => {
    const map = new Map<string, Message>();
    for (const message of messages) map.set(message.threadId, message);
    return map;
  }, [messages]);
  const visibleThreads = useMemo(() => threads.filter((thread) => filter !== "groups" || thread.isGroup), [threads, filter]);
  const titleHits = useMemo(
    () => query ? visibleThreads.filter((thread) => thread.title.toLocaleLowerCase().includes(queryLower)) : [],
    [query, queryLower, visibleThreads],
  );
  const people = useMemo(() => [...new Set(messages.map((message) => message.sender).filter((name): name is string => !!name))].sort((a, b) => a.localeCompare(b)), [messages]);
  const searchMatches = useMemo(() => {
    if (!searching) return [];
    const person = filters.person.toLocaleLowerCase();
    return messages.filter((message) => {
      if (person && message.sender?.toLocaleLowerCase() !== person) return false;
      if (message.ts < from || message.ts > to) return false;
      if (filters.attachment === "links" && !hasLink(message)) return false;
      if (filters.attachment !== "all" && filters.attachment !== "links" && message.mediaRole !== filters.attachment) return false;
      if (!queryLower) return true;
      const haystack = `${message.sender || ""}\n${message.text}\n${message.mediaName || ""}\n${message.raw}`.toLocaleLowerCase();
      return haystack.includes(queryLower);
    });
  }, [messages, searching, filters.person, filters.attachment, queryLower, from, to]);
  const threadById = useMemo(() => new Map(threads.map((thread) => [thread.id, thread])), [threads]);

  useEffect(() => setSelectedResult(-1), [search, filters.person, filters.from, filters.to, filters.attachment]);
  useEffect(() => {
    const onShortcut = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const editing = !!target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
      const commandF = (event.metaKey || event.ctrlKey) && event.key.toLocaleLowerCase() === "f";
      if (commandF) {
        event.preventDefault();
        searchRef.current?.focus();
      } else if (!editing && !event.altKey && !event.ctrlKey && !event.metaKey && event.key === "/") {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onShortcut);
    return () => window.removeEventListener("keydown", onShortcut);
  }, []);

  const navigateResult = (index: number) => {
    const message = searchMatches[index];
    if (!message) return;
    setSelectedResult(index);
    openThread(message.threadId, message.id);
  };
  const resetFilters = () => setFilters({ person: "", from: "", to: "", attachment: "all" });

  return (
    <>
      <header className="cv-header cv-list-header">
        <div className="cv-list-brand"><Mark size={30} /><h1 className="cv-brand-title">Chats</h1></div>
        <button type="button" className="cv-icon-btn" aria-label="Camera unavailable in archive reader" title="Unavailable in archive reader" disabled><Camera size={22} /></button>
        <button type="button" className="cv-icon-btn" aria-label="Focus archive search (Ctrl or Command+F)" title="Search · Ctrl/⌘F" onClick={() => searchRef.current?.focus()}><Search size={22} /></button>
        <button type="button" className="cv-icon-btn" aria-label="Menu" onClick={() => setListMenu(true)}><MoreVertical size={22} /></button>
      </header>
      {sample && <div className="cv-banner">Sample chat — generated on this device, not an export.</div>}
      <div className="cv-search-wrap">
        <div className="cv-search-line">
          <label className="cv-search">
            <Search size={16} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  if (searchMatches.length) navigateResult(event.shiftKey ? (selectedResult <= 0 ? searchMatches.length - 1 : selectedResult - 1) : (selectedResult + 1) % searchMatches.length);
                } else if (event.key === "Escape") {
                  event.preventDefault();
                  event.stopPropagation();
                  if (query) setSearch("");
                  else if (activeFilters) resetFilters();
                  else searchRef.current?.blur();
                }
              }}
              placeholder="Search chats or messages"
              aria-label="Search chats or messages"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              ref={searchRef}
            />
            {search && <button type="button" className="cv-icon-btn" aria-label="Clear search text" onClick={() => setSearch("")}><X size={16} /></button>}
          </label>
          <button type="button" className={activeFilters || filtersOpen ? "cv-filter-toggle active" : "cv-filter-toggle"} aria-expanded={filtersOpen || activeFilters} aria-label="Search filters" onClick={() => setFiltersOpen((open) => !open)}>
            <Filter size={16} /><span>Filters</span><ChevronDown size={14} />
          </button>
        </div>
        {(filtersOpen || activeFilters) && (
          <div className="cv-search-filters" aria-label="Search filters">
            <label><span>Person</span><select value={filters.person} onChange={(event) => setFilters({ person: event.target.value })}>
              <option value="">Anyone</option>{people.map((name) => <option key={name} value={name}>{name}</option>)}
            </select></label>
            <label><span>From</span><input type="date" value={filters.from} max={filters.to || undefined} onChange={(event) => setFilters({ from: event.target.value })} /></label>
            <label><span>To</span><input type="date" value={filters.to} min={filters.from || undefined} onChange={(event) => setFilters({ to: event.target.value })} /></label>
            <label className="cv-filter-attachment"><span>Attachment</span><select value={filters.attachment} onChange={(event) => setFilters({ attachment: event.target.value as typeof filters.attachment })}>
              {attachmentOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select></label>
            {activeFilters && <button type="button" className="cv-clear-filters" onClick={resetFilters}>Clear filters</button>}
          </div>
        )}
      </div>
      {!searching && (
        <div className="cv-chips" role="tablist" aria-label="Filter chats">
          {([ ["all", "All"], ["unread", "Unread"], ["groups", "Groups"] ] as const).map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={filter === id} className={filter === id ? "cv-chip-btn on" : "cv-chip-btn"} onClick={() => setFilter(id)}>{label}</button>
          ))}
        </div>
      )}
      <div className="cv-scroll cv-rows">
        {!searching && filter === "unread" && <div className="cv-empty"><h2>No unread chats</h2><p>An export doesn’t include unread badges, so nothing is marked unread.</p></div>}
        {!searching && filter === "groups" && visibleThreads.length === 0 && <div className="cv-empty"><h2>No groups</h2><p>Group chats show up here when an export is a group.</p></div>}
        {!searching && filter !== "unread" && visibleThreads.map((thread) => (
          <ThreadRow key={thread.id} title={thread.title} preview={thread.preview} time={formatListTime(thread.lastTs)} colorIndex={thread.colorIndex} active={thread.id === openId} tick={!!lastByThread.get(thread.id)?.outgoing} onClick={() => openThread(thread.id)} />
        ))}
        {searching && (
          <>
            {query && <>
              <div className="cv-section-label">Chats <span>{titleHits.length}</span></div>
              {titleHits.length === 0 && <p className="cv-muted cv-pad">No chat titles match.</p>}
              {titleHits.map((thread) => <ThreadRow key={thread.id} title={thread.title} preview={thread.preview} time={formatListTime(thread.lastTs)} colorIndex={thread.colorIndex} active={thread.id === openId} tick={!!lastByThread.get(thread.id)?.outgoing} query={query} onClick={() => openThread(thread.id)} />)}
            </>}
            <div className="cv-search-result-head">
              <div className="cv-section-label">Messages <span>{searchMatches.length.toLocaleString()}</span></div>
              {searchMatches.length > 0 && (
                <div className="cv-result-nav" aria-label="Search result navigation">
                  <small>{selectedResult < 0 ? "—" : selectedResult + 1} / {searchMatches.length}</small>
                  <button type="button" aria-label="Previous result" title="Previous result · Shift+Enter" onClick={() => navigateResult(selectedResult <= 0 ? searchMatches.length - 1 : selectedResult - 1)}><ChevronLeft size={17} /></button>
                  <button type="button" aria-label="Next result" title="Next result · Enter" onClick={() => navigateResult((selectedResult + 1) % searchMatches.length)}><ChevronRight size={17} /></button>
                </div>
              )}
            </div>
            {searchMatches.length === 0 && <p className="cv-muted cv-pad">No messages match these search filters.</p>}
            {searchMatches.slice(0, 250).map((message, index) => {
              const thread = threadById.get(message.threadId);
              if (!thread) return null;
              const base = [message.sender, message.text, message.mediaName, message.raw].filter(Boolean).join(" · ");
              const preview = query ? snippet(base, query) : snippet(base, "");
              return <ThreadRow key={message.id} title={thread.title} preview={preview} time={formatListTime(message.ts)} colorIndex={thread.colorIndex} active={index === selectedResult} tick={message.outgoing} query={query} onClick={() => navigateResult(index)} />;
            })}
            {searchMatches.length > 250 && <p className="cv-muted cv-pad">Showing the first 250 messages. Add a date or person filter to narrow results.</p>}
            <p className="cv-search-hint">Enter: next result · Shift+Enter: previous · / or Ctrl/⌘F: focus search</p>
          </>
        )}
      </div>
      <button type="button" className="cv-fab" aria-label="Add an export" onClick={() => fileRef.current?.click()}><MessageSquarePlus size={24} /></button>
      {listMenu && (
        <div className="cv-backdrop" onClick={() => setListMenu(false)}>
          <div className="cv-sheet" role="dialog" aria-label="Chats menu" onClick={(event) => event.stopPropagation()}>
            <button type="button" className="cv-sheet-item" onClick={() => { setListMenu(false); fileRef.current?.click(); }}>Add an export</button>
            <button type="button" className="cv-sheet-item" onClick={() => { setListMenu(false); setDriveOpen(true); }}>Choose from Drive</button>
            <button type="button" className="cv-sheet-item" onClick={() => { setListMenu(false); setTab("settings"); }}>Settings</button>
            <button type="button" className="cv-sheet-item" aria-label="New group unavailable in archive reader" title="Unavailable in archive reader" disabled>New group</button>
            <button type="button" className="cv-sheet-item" aria-label="New broadcast unavailable in archive reader" title="Unavailable in archive reader" disabled>New broadcast</button>
            <button type="button" className="cv-sheet-item" aria-label="Starred messages unavailable in archive reader" title="Unavailable in archive reader" disabled>Starred messages</button>
          </div>
        </div>
      )}
      <input ref={fileRef} hidden type="file" multiple accept=".zip,.txt,application/zip,text/plain" onChange={(event) => {
        const files = [...(event.target.files || [])];
        event.target.value = "";
        if (files.length) void publishFiles(files);
      }} />
      <DrivePicker open={driveOpen} onClose={() => setDriveOpen(false)} />
    </>
  );
}

function ThreadRow({ title, preview, time, colorIndex, active, tick, query = "", onClick }: {
  title: string;
  preview: string;
  time: string;
  colorIndex: number;
  active: boolean;
  tick?: boolean;
  query?: string;
  onClick: () => void;
}) {
  return (
    <button type="button" className={active ? "cv-row active" : "cv-row"} onClick={onClick}>
      <Avatar name={title} colorIndex={colorIndex} />
      <span className="cv-row-text">
        <span className="cv-row-top"><span className="cv-row-title"><HighlightText text={title} query={query} /></span><span className="cv-row-time">{time}</span></span>
        <span className="cv-row-preview">{tick && <CheckCheck className="cv-preview-tick" size={16} strokeWidth={2.4} aria-hidden />}<HighlightText text={preview} query={query} /></span>
      </span>
    </button>
  );
}
