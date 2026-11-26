import type { CallKind, Message, Thread } from "@/lib/chatvault/types";

const YOU = new Set([
  "you",
  "tú",
  "tu",
  "você",
  "voce",
  "vous",
  "du",
  "jij",
  "sen",
  "ты",
  "ви",
  "أنت",
  "أنتِ",
  "आप",
  "तुम",
  "tum",
  "εσύ",
  "sina",
  "ty",
  "sinä",
  "ji",
  "te",
  "sie",
]);

export function isYou(name: string): boolean {
  return YOU.has(name.trim().toLowerCase());
}

export function norm(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

export function fnv(text: string): string {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

export function threadIdFor(title: string): string {
  return "t" + fnv(norm(title));
}

export function colorIndex(title: string): number {
  let h = 0;
  for (let i = 0; i < title.length; i++) h = (h + title.charCodeAt(i)) % 5;
  return h;
}

export function nameColor(name: string): number {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h + name.charCodeAt(i) * (i + 1)) % 4;
  return h;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function basename(path: string): string {
  const cut = path.split(/[/\\]/).pop() || path;
  return cut.replace(/^[\u200e\u200f\u202a-\u202e\ufeff]+/, "");
}

export function formatDMY(ts: number): string {
  const d = new Date(ts);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`;
}

export function formatBubbleTime(ts: number): string {
  const d = new Date(ts);
  return `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function startOfDay(ts: number): number {
  const d = new Date(ts);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

export function dayDelta(ts: number, now: number): number {
  return Math.round((startOfDay(now) - startOfDay(ts)) / 86_400_000);
}

export function dayKey(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

export function formatListTime(ts: number, now = Date.now()): string {
  const delta = now - ts;
  if (delta >= 0 && delta < 60_000) return "now";
  const days = dayDelta(ts, now);
  if (days <= 0) return formatBubbleTime(ts);
  if (days === 1) return "Yesterday";
  if (days > 1 && days < 7) return new Date(ts).toLocaleDateString("en-GB", { weekday: "long" });
  return formatDMY(ts);
}

export function formatDayChip(ts: number, now = Date.now()): string {
  const days = dayDelta(ts, now);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days > 1 && days < 7) return new Date(ts).toLocaleDateString("en-GB", { weekday: "long" });
  return formatDMY(ts);
}

export function formatDuration(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const s = Math.floor(sec);
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, "0")}`;
}

export function formatBytes(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let i = 0;
  let v = n;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  const num = v < 10 && i > 0 ? v.toFixed(1) : String(Math.round(v));
  return `${num} ${units[i]}`;
}

export function callLabel(kind: CallKind): string {
  switch (kind) {
    case "missed-voice":
      return "Missed voice call";
    case "missed-video":
      return "Missed video call";
    case "voice":
      return "Voice call";
    case "video":
      return "Video call";
  }
}

export function previewBody(m: Message): string {
  if (m.callKind) return callLabel(m.callKind);
  switch (m.mediaRole) {
    case "photo":
      return m.text || "Photo";
    case "video":
      return m.text || "Video";
    case "voice":
      return "Voice message";
    case "audio":
      return m.mediaName || "Audio";
    case "sticker":
      return "Sticker";
    case "gif":
      return m.text || "GIF";
    case "document":
      return m.mediaName || "Document";
    default:
      return m.text || (m.system ? "" : "");
  }
}

export function previewLine(isGroup: boolean, m: Message): string {
  const body = previewBody(m).replace(/\s+/g, " ").trim();
  if (!body) return "Message";
  if (m.system || !isGroup) return body;
  const who = m.outgoing ? "You" : m.sender || "";
  return who ? `${who}: ${body}` : body;
}

export function snippet(text: string, q: string): string {
  const flat = text.replace(/\s+/g, " ").trim();
  const needle = q.trim().toLowerCase();
  const i = flat.toLowerCase().indexOf(needle);
  if (i < 0) return flat.slice(0, 90);
  const start = Math.max(0, i - 28);
  const end = Math.min(flat.length, i + needle.length + 48);
  return `${start > 0 ? "…" : ""}${flat.slice(start, end)}${end < flat.length ? "…" : ""}`;
}

export type RenderItem =
  | { type: "chip"; id: string; label: string }
  | { type: "msg"; message: Message; tail: boolean; tight: boolean; showName: boolean };

function sameRun(a: Message, b: Message): boolean {
  return (
    !a.system &&
    !b.system &&
    a.outgoing === b.outgoing &&
    a.sender === b.sender &&
    b.ts >= a.ts &&
    b.ts - a.ts <= 120_000
  );
}

export function renderItems(messages: Message[], isGroup: boolean, now = Date.now()): RenderItem[] {
  const items: RenderItem[] = [];
  let lastDay = "";
  for (let i = 0; i < messages.length; i++) {
    const m = messages[i];
    const key = dayKey(m.ts);
    if (key !== lastDay) {
      items.push({ type: "chip", id: `day-${m.id}`, label: formatDayChip(m.ts, now) });
      lastDay = key;
    }
    const prev = i > 0 ? messages[i - 1] : null;
    const tight = !!prev && sameRun(prev, m) && dayKey(prev.ts) === key;
    const sticker = m.mediaRole === "sticker";
    items.push({
      type: "msg",
      message: m,
      tight,
      tail: !m.system && !sticker && !tight,
      showName: isGroup && !m.outgoing && !m.system && !tight && !!m.sender,
    });
  }
  return items;
}

export function profileName(threads: Thread[], fallback: string): string {
  const counts = new Map<string, { name: string; n: number }>();
  for (const t of threads) {
    if (!t.ownerName || isYou(t.ownerName)) continue;
    const k = norm(t.ownerName);
    const row = counts.get(k);
    if (row) row.n += 1;
    else counts.set(k, { name: t.ownerName, n: 1 });
  }
  let best: { name: string; n: number } | null = null;
  for (const row of counts.values()) {
    if (!best || row.n > best.n) best = row;
  }
  return best?.name || fallback || "You";
}

export function isQuota(e: unknown): boolean {
  if (!e || typeof e !== "object") return false;
  const name = "name" in e ? String((e as { name: unknown }).name) : "";
  const message = "message" in e ? String((e as { message: unknown }).message) : "";
  return /quota/i.test(name) || /quota/i.test(message);
}

export function errorText(e: unknown): string {
  if (isQuota(e)) return "This device doesn’t have enough space to store that archive.";
  if (e instanceof Error && e.message) return e.message;
  return "Something went wrong reading that file.";
}

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}
