export type ThemeMode = "dark" | "light" | "system";
export type Tab = "chats" | "updates" | "communities" | "calls" | "insights" | "settings";
export type MediaRole = "photo" | "video" | "audio" | "voice" | "sticker" | "gif" | "document";
export type CallKind = "voice" | "video" | "missed-voice" | "missed-video";
export type SystemKind = "plain" | "deleted" | "call" | "encrypted";
export type SearchFilters = {
  person: string;
  from: string;
  to: string;
  attachment: "all" | MediaRole | "links";
};

export type Message = {
  id: string;
  threadId: string;
  order: number;
  ts: number;
  sender: string | null;
  text: string;
  raw: string;
  outgoing: boolean;
  system: boolean;
  systemKind: SystemKind | null;
  callKind: CallKind | null;
  forwarded: boolean;
  reply: string | null;
  mediaId: string | null;
  mediaName: string | null;
  mediaRole: MediaRole | null;
  mediaBytes: number;
  textBytes: number;
};

export type Thread = {
  id: string;
  title: string;
  isGroup: boolean;
  participants: string[];
  ownerName: string;
  colorIndex: number;
  lastTs: number;
  preview: string;
  messageCount: number;
  isSample: boolean;
  skippedCount: number;
  skipped: string[];
};

export type MediaRec = {
  id: string;
  threadId: string;
  name: string;
  role: MediaRole;
  mime: string;
  blob: Blob;
  bytes: number;
};

export type Meta = {
  key: "root";
  ownerName: string;
  hasReal: boolean;
};

export type SrcFile = {
  name: string;
  blob: Blob;
  mime: string;
};

export type BuiltArchive = {
  thread: Thread;
  messages: Message[];
  media: MediaRec[];
};

export type ImportOk = {
  file: string;
  title: string;
  messages: number;
  skipped: number;
  replaced: boolean;
  duplicate?: boolean;
};

export type ImportIssue = {
  file: string;
  message: string;
  skipped: string[];
};

export type ImportReport = {
  ok: ImportOk[];
  issues: ImportIssue[];
};

export type ImportPreviewItem = {
  file: File;
  driveFile: { id: string; name: string; modifiedTime: string; size: number; mimeType?: string } | null;
  archive: BuiltArchive | null;
  error: string | null;
  duplicate: boolean;
  replacing: boolean;
};

export type ImportProgress = {
  current: number;
  total: number;
  label: string;
};
