import { useState } from "react";
import { ArrowLeft, Check, ChevronRight, Pencil } from "lucide-react";
import { Avatar } from "@/components/chatvault/bits";
import { formatBytes } from "@/lib/chatvault/format";
import { useVault } from "@/lib/chatvault/store";
import { disconnectGoogle, useGoogle } from "@/lib/chatvault/google-drive";
import type { Message, ThemeMode } from "@/lib/chatvault/types";

type Row = { label: string; sub?: string; toggle?: boolean; danger?: boolean };
type Section = { id: string; label: string; rows?: Row[]; kind?: "storage" | "chats" | "starred" | "help" };

const SECTIONS: Section[] = [
  {
    id: "account",
    label: "Account",
    rows: [
      { label: "Security notifications", toggle: true },
      { label: "Passkeys" },
      { label: "Email address" },
      { label: "Two-step verification" },
      { label: "Change number" },
      { label: "Request account info" },
      { label: "Delete my account", danger: true },
    ],
  },
  {
    id: "privacy",
    label: "Privacy",
    rows: [
      { label: "Last seen and online" },
      { label: "Profile photo" },
      { label: "About" },
      { label: "Status" },
      { label: "Read receipts", toggle: true },
      { label: "Default message timer" },
      { label: "Groups" },
      { label: "Live location" },
      { label: "Calls" },
      { label: "Blocked contacts" },
      { label: "App lock", toggle: true },
    ],
  },
  {
    id: "avatar",
    label: "Avatar",
    rows: [
      { label: "Create your avatar" },
      { label: "Avatar stickers" },
    ],
  },
  { id: "lists", label: "Lists", rows: [{ label: "New list" }] },
  { id: "broadcasts", label: "Broadcasts", rows: [{ label: "New broadcast" }] },
  { id: "starred", label: "Starred", kind: "starred" },
  {
    id: "linked",
    label: "Linked devices",
    rows: [{ label: "Link a device", sub: "This viewer only reads an export on this device." }],
  },
  {
    id: "notifications",
    label: "Notifications",
    rows: [
      { label: "Conversation tones", toggle: true },
      { label: "Messages" },
      { label: "Groups" },
      { label: "Calls" },
      { label: "Status" },
      { label: "Reaction notifications", toggle: true },
    ],
  },
  { id: "storage", label: "Storage and data", kind: "storage" },
  { id: "chats", label: "Chats", kind: "chats" },
  {
    id: "help",
    label: "Help",
    kind: "help",
    rows: [
      { label: "Help Center" },
      { label: "Contact us" },
      { label: "Terms and Privacy Policy" },
      { label: "App info", sub: "ChatVault · reads an export on this device" },
    ],
  },
  {
    id: "invite",
    label: "Invite a friend",
    rows: [
      { label: "Share link" },
      { label: "Invite from contacts" },
    ],
  },
  {
    id: "updates",
    label: "App updates",
    rows: [{ label: "Check for updates", sub: "ChatVault is a local viewer. There’s nothing to update here." }],
  },
];

function tally(messages: Message[]) {
  const stats = { photos: 0, videos: 0, voice: 0, audio: 0, stickers: 0, gifs: 0, documents: 0, bytes: 0 };
  for (const message of messages) {
    stats.bytes += message.textBytes + (message.mediaBytes || 0);
    if (message.mediaRole === "photo") stats.photos += 1;
    else if (message.mediaRole === "video") stats.videos += 1;
    else if (message.mediaRole === "voice") stats.voice += 1;
    else if (message.mediaRole === "audio") stats.audio += 1;
    else if (message.mediaRole === "sticker") stats.stickers += 1;
    else if (message.mediaRole === "gif") stats.gifs += 1;
    else if (message.mediaRole === "document") stats.documents += 1;
  }
  return stats;
}

export function Settings() {
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const sectionId = useVault((s) => s.settingsSection);
  const setSection = useVault((s) => s.setSettingsSection);
  const owner = useVault((s) => s.ownerName);
  const color = useVault((s) => s.threads[0]?.colorIndex ?? 0);
  const clearLocalArchive = useVault((s) => s.clearLocalArchive);
  const syncDrive = useVault((s) => s.syncDrive);
  const importing = useVault((s) => s.importing);
  const session = useGoogle().session;
  const section = SECTIONS.find((item) => item.id === sectionId) || null;

  return (
    <div className="cv-settings">
      <div className={section ? "cv-settings-list is-hidden-phone" : "cv-settings-list"}>
        <header className="cv-header">
          <h1 className="cv-header-title">Settings</h1>
        </header>
        <div className="cv-scroll">
          <div className="cv-profile">
            <Avatar name={owner} colorIndex={color} />
            <div>
              <div className="cv-profile-name">{session?.name || owner}</div>
              <div className="cv-profile-sub">{session?.email || "Google account"}</div>
            </div>
            <button type="button" className="cv-icon-btn" aria-label="Edit profile unavailable in archive reader" title="Unavailable in archive reader" disabled>
              <Pencil size={18} />
            </button>
          </div>
          <div className="cv-account-controls">
            <p>Chat content stays in this browser. Your original exports remain in your Google Drive.</p>
            <button type="button" className="cv-btn" disabled={!!importing} onClick={() => void syncDrive()}>
              {importing ? "Restoring archive…" : "Restore from Google Drive"}
            </button>
            <button
              type="button"
              className="cv-btn"
              onClick={() => void (async () => {
                setSignOutError(null);
                try {
                  await clearLocalArchive();
                  disconnectGoogle();
                } catch {
                  setSignOutError("The local archive could not be cleared, so you are still signed in. Please try again or clear this site’s storage in your browser settings.");
                }
              })()}
            >
              Sign out of Google
            </button>
            {signOutError && <p className="cv-auth-error" role="alert">{signOutError}</p>}
          </div>
          {SECTIONS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={item.id === sectionId ? "cv-set-row active" : "cv-set-row"}
              onClick={() => setSection(item.id)}
            >
              <span className="cv-set-label">{item.label}</span>
              <ChevronRight size={18} />
            </button>
          ))}
        </div>
      </div>
      <div className={section ? "cv-settings-detail is-open-phone" : "cv-settings-detail"}>
        {section ? <SectionBody section={section} /> : (
          <div className="cv-empty">
            <h2>Settings</h2>
            <p>Choose a setting. Theme and clearing the archive are the only controls that change anything.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function SectionBody({ section }: { section: Section }) {
  const setSection = useVault((s) => s.setSettingsSection);
  return (
    <>
      <header className="cv-header">
        <button type="button" className="cv-icon-btn cv-back-always" aria-label="Back" onClick={() => setSection(null)}>
          <ArrowLeft size={22} />
        </button>
        <h1 className="cv-header-title">{section.label}</h1>
      </header>
      <div className="cv-scroll">
        {section.kind === "storage" && <StorageBody />}
        {section.kind === "chats" && <ChatsBody />}
        {section.kind === "starred" && (
          <div className="cv-empty">
            <h2>No starred messages</h2>
            <p>Stars aren’t marked in a chat export.</p>
          </div>
        )}
        {section.kind === "help" && <p className="cv-muted cv-pad">These pages don’t open a network connection.</p>}
        {section.rows?.map((row) => (
          <button key={row.label} type="button" className="cv-dead-row" aria-label={`${row.label} unavailable in archive reader`} title="Unavailable in archive reader" disabled>
            <span>
              <span className={row.danger ? "cv-dead-label cv-danger-text" : "cv-dead-label"}>{row.label}</span>
              {row.sub && <span className="cv-dead-sub">{row.sub}</span>}
            </span>
            {row.toggle ? <span className="cv-switch" aria-hidden /> : <ChevronRight size={18} />}
          </button>
        ))}
        {section.kind === "storage" && (
          <>
            {["Manage storage", "Network usage", "Media auto-download", "Proxy"].map((label) => (
              <button key={label} type="button" className="cv-dead-row" aria-label={`${label} unavailable in archive reader`} title="Unavailable in archive reader" disabled>
                <span className="cv-dead-label">{label}</span>
                <ChevronRight size={18} />
              </button>
            ))}
          </>
        )}
      </div>
    </>
  );
}

function StorageBody() {
  const threads = useVault((s) => s.threads);
  const messages = useVault((s) => s.messages);
  const stats = tally(messages);
  const cards = [
    ["Threads", String(threads.length)],
    ["Messages", String(messages.length)],
    ["Photos", String(stats.photos)],
    ["Videos", String(stats.videos)],
    ["Voice notes", String(stats.voice)],
    ["Stored", formatBytes(stats.bytes)],
  ];
  return (
    <div className="cv-stat-grid">
      {cards.map(([label, value]) => (
        <div key={label} className="cv-stat">
          <b>{value}</b>
          <span>{label}</span>
        </div>
      ))}
    </div>
  );
}

function ChatsBody() {
  const theme = useVault((s) => s.theme);
  const setTheme = useVault((s) => s.setTheme);
  const setConfirm = useVault((s) => s.setConfirm);
  const options: Array<{ id: ThemeMode; label: string }> = [
    { id: "light", label: "Light" },
    { id: "dark", label: "Dark" },
    { id: "system", label: "System default" },
  ];
  return (
    <>
      <div className="cv-section-label">Theme</div>
      <div role="radiogroup" aria-label="Theme">
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={theme === option.id}
            className="cv-choice"
            onClick={() => setTheme(option.id)}
          >
            {option.label}
            {theme === option.id && <Check size={18} />}
          </button>
        ))}
      </div>
      {["Wallpaper", "Chat backup", "Transfer chats", "Chat history"].map((label) => (
        <button key={label} type="button" className="cv-dead-row" aria-label={`${label} unavailable in archive reader`} title="Unavailable in archive reader" disabled>
          <span className="cv-dead-label">{label}</span>
          <ChevronRight size={18} />
        </button>
      ))}
      <button type="button" className="cv-dead-row" onClick={() => setConfirm(true)}>
        <span className="cv-dead-label cv-danger-text">Clear all chats</span>
      </button>
    </>
  );
}
