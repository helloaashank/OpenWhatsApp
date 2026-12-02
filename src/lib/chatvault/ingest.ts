import { colorIndex, fnv, previewLine, threadIdFor } from "@/lib/chatvault/format";
import {
  captionFrom,
  citedFiles,
  decodeBytes,
  fixMojibake,
  genericTitle,
  mediaRole,
  parseChatText,
} from "@/lib/chatvault/parser";
import type { BuiltArchive, MediaRec, Message, SrcFile, Thread } from "@/lib/chatvault/types";

export type LoadedExport = {
  fileName: string;
  title: string;
  text: string;
  media: Map<string, SrcFile>;
};

const MIME: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  heic: "image/heic",
  mp4: "video/mp4",
  mov: "video/quicktime",
  "3gp": "video/3gpp",
  webm: "video/webm",
  mkv: "video/x-matroska",
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  aac: "audio/aac",
  ogg: "audio/ogg",
  opus: "audio/ogg",
  wav: "audio/wav",
  pdf: "application/pdf",
};

export function mimeFor(name: string, fallback = ""): string {
  const ext = name.split(".").pop()?.toLowerCase() || "";
  if (ext === "opus" || ext === "ogg") return "audio/ogg";
  if (fallback && fallback !== "application/octet-stream") return fallback;
  return MIME[ext] || "application/octet-stream";
}

function asTypedBlob(name: string, raw: Blob): { blob: Blob; mime: string } {
  const mime = mimeFor(name, raw.type);
  if (raw.type === mime) return { blob: raw, mime };
  return { blob: new Blob([raw], { type: mime }), mime };
}

export function titleFromFilename(name: string): string {
  const base = name.split(/[/\\]/).pop() || name;
  const stripped = base.replace(/\.(zip|txt)$/i, "");
  const titled = stripped.replace(/^WhatsApp Chat with\s+/i, "").replace(/^Chat with\s+/i, "");
  return titled.trim() || "Chat";
}

function scoreTxt(name: string): number {
  const base = name.split(/[/\\]/).pop()?.toLowerCase() || name.toLowerCase();
  if (base === "_chat.txt") return 100;
  if (base.startsWith("whatsapp chat with")) return 90;
  if (base.includes("chat")) return 40;
  return 10;
}

function bestTitle(container: string, txtName: string): string {
  const fromZip = titleFromFilename(container);
  const fromTxt = titleFromFilename(txtName);
  if (/chat with/i.test(container) && !genericTitle(fromZip)) return fromZip;
  if (!genericTitle(fromTxt)) return fromTxt;
  if (!genericTitle(fromZip)) return fromZip;
  return fromTxt || fromZip || "Chat";
}

async function loadZip(file: File) {
  const { default: JSZip } = await import("jszip");
  return JSZip.loadAsync(await file.arrayBuffer());
}

export async function readZip(file: File): Promise<LoadedExport> {
  let zip: Awaited<ReturnType<typeof loadZip>>;
  try {
    zip = await loadZip(file);
  } catch {
    throw new Error(`Couldn’t open ${file.name}. It isn’t a valid zip file.`);
  }
  const entries = Object.values(zip.files).filter((entry) => {
    if (entry.dir) return false;
    const base = entry.name.split(/[/\\]/).pop() || entry.name;
    if (!base || base.startsWith(".")) return false;
    if (entry.name.startsWith("__MACOSX")) return false;
    return true;
  });
  const texts = entries.filter((entry) => /\.txt$/i.test(entry.name));
  if (!texts.length) throw new Error(`No chat text inside ${file.name}.`);
  texts.sort((a, b) => scoreTxt(b.name) - scoreTxt(a.name));
  const txt = texts[0];
  const bytes = await txt.async("uint8array");
  const text = decodeBytes(bytes);
  const media = new Map<string, SrcFile>();
  for (const entry of entries) {
    if (entry === txt || /\.txt$/i.test(entry.name)) continue;
    const name = entry.name.split(/[/\\]/).pop() || entry.name;
    const raw = await entry.async("blob");
    const { blob, mime } = asTypedBlob(name, raw);
    media.set(name.toLowerCase(), { name, blob, mime });
  }
  return { fileName: file.name, title: bestTitle(file.name, txt.name), text, media };
}

export async function readLoose(txt: File, mediaFiles: File[]): Promise<LoadedExport> {
  const text = decodeBytes(new Uint8Array(await txt.arrayBuffer()));
  const media = new Map<string, SrcFile>();
  for (const file of mediaFiles) {
    const name = file.name.split(/[/\\]/).pop() || file.name;
    if (!name || name.startsWith(".")) continue;
    const mime = mimeFor(name, file.type);
    const blob = file.type === mime ? file : new Blob([file], { type: mime });
    media.set(name.toLowerCase(), { name, blob, mime });
  }
  return { fileName: txt.name, title: titleFromFilename(txt.webkitRelativePath || txt.name), text, media };
}

export async function loadExports(files: File[]): Promise<LoadedExport[]> {
  const usable = files.filter((file) => {
    const name = (file.name || "").toLowerCase();
    if (!name || name.startsWith(".")) return false;
    if (name.endsWith(".ds_store")) return false;
    return true;
  });
  const zips = usable.filter((file) => file.name.toLowerCase().endsWith(".zip"));
  const txts = usable.filter((file) => file.name.toLowerCase().endsWith(".txt"));
  const rest = usable.filter(
    (file) => !file.name.toLowerCase().endsWith(".zip") && !file.name.toLowerCase().endsWith(".txt"),
  );
  const out: LoadedExport[] = [];
  for (const zip of zips) out.push(await readZip(zip));

  const dirOf = (file: File) => {
    const rel = (file as File & { cvPath?: string }).cvPath || file.webkitRelativePath || "";
    const index = rel.lastIndexOf("/");
    return index >= 0 ? rel.slice(0, index) : "";
  };
  const groups = new Map<string, { txts: File[]; media: File[] }>();
  for (const txt of txts) {
    const dir = dirOf(txt);
    const group = groups.get(dir) || { txts: [], media: [] };
    group.txts.push(txt);
    groups.set(dir, group);
  }
  for (const file of rest) {
    const dir = dirOf(file);
    const group = groups.get(dir) || { txts: [], media: [] };
    group.media.push(file);
    groups.set(dir, group);
  }
  let loose = 0;
  for (const group of groups.values()) {
    for (const txt of group.txts) {
      loose += 1;
      out.push(await readLoose(txt, group.media));
    }
  }
  if (!out.length) {
    if (rest.length && !zips.length && !txts.length) {
      throw new Error("Drop a .zip or a .txt export. Media alone isn’t a chat.");
    }
    throw new Error("No chat export in that drop.");
  }
  void loose;
  return out;
}

export async function filesFromTransfer(data: DataTransfer): Promise<File[]> {
  const items = [...data.items];
  const entries = items
    .map((item) => item.webkitGetAsEntry?.() || null)
    .filter((entry): entry is FileSystemEntry => !!entry);
  if (!entries.length) return [...data.files];
  const files: File[] = [];
  const walk = async (entry: FileSystemEntry, path: string) => {
    if (entry.isFile) {
      const file = await new Promise<File>((resolve, reject) => (entry as FileSystemFileEntry).file(resolve, reject));
      const rel = path ? `${path}/${file.name}` : file.name;
      (file as File & { cvPath?: string }).cvPath = rel;
      files.push(file);
      return;
    }
    if (!entry.isDirectory) return;
    const reader = (entry as FileSystemDirectoryEntry).createReader();
    const children: FileSystemEntry[] = [];
    while (true) {
      const batch = await new Promise<FileSystemEntry[]>((resolve, reject) => reader.readEntries(resolve, reject));
      if (!batch.length) break;
      children.push(...batch);
    }
    const next = path ? `${path}/${entry.name}` : entry.name;
    for (const child of children) await walk(child, next);
  };
  for (const entry of entries) await walk(entry, "");
  return files;
}

export function buildArchive(loaded: LoadedExport, isSample: boolean): BuiltArchive | { empty: true; skipped: string[] } {
  const parsed = parseChatText(fixMojibake(loaded.text), loaded.title);
  if (!parsed.messages.length) return { empty: true, skipped: parsed.skipped };

  let title = loaded.title.trim() || "Chat";
  if (genericTitle(title) && parsed.titleHint) title = parsed.titleHint;
  const id = threadIdFor(title);
  const encoder = new TextEncoder();
  const mediaRecs: MediaRec[] = [];
  const mediaIds = new Map<string, string>();
  const mediaById = new Map<string, MediaRec>();

  const messages: Message[] = parsed.messages.map((draft) => {
    let text = draft.text;
    let mediaId: string | null = null;
    let mediaName: string | null = null;
    let role: Message["mediaRole"] = null;
    let mediaBytes = 0;
    if (!draft.system) {
      const cited = citedFiles(draft.raw);
      const hit = cited
        .map((name) => name.split(/[/\\]/).pop() || name)
        .find((name) => loaded.media.has(name.toLowerCase()));
      if (hit) {
        const src = loaded.media.get(hit.toLowerCase())!;
        const key = src.name.toLowerCase();
        let existing = mediaIds.get(key);
        if (!existing) {
          existing = `${id}_m_${fnv(key)}`;
          mediaIds.set(key, existing);
          const record: MediaRec = {
            id: existing,
            threadId: id,
            name: src.name,
            role: mediaRole(src.name),
            mime: src.mime,
            blob: src.blob,
            bytes: src.blob.size,
          };
          mediaRecs.push(record);
          mediaById.set(existing, record);
        }
        const rec = mediaById.get(existing)!;
        mediaId = rec.id;
        mediaName = rec.name;
        role = rec.role;
        mediaBytes = rec.bytes;
        text = captionFrom(draft.text, rec.name);
      } else if (cited.length) {
        // Keep the source reference even when the export omitted the binary file.
        mediaName = cited[0].split(/[/\\]/).pop() || cited[0];
        role = mediaRole(mediaName);
        text = captionFrom(draft.text, mediaName);
      } else if (/<media omitted>/i.test(text) && !text.replace(/<media omitted>/gi, "").trim()) {
        text = "Media omitted";
      }
    }
    return {
      id: `${id}_${draft.order.toString(36)}`,
      threadId: id,
      order: draft.order,
      ts: draft.ts,
      sender: draft.sender,
      text,
      raw: draft.raw,
      outgoing: draft.outgoing,
      system: draft.system,
      systemKind: draft.systemKind,
      callKind: draft.callKind,
      forwarded: draft.forwarded,
      reply: draft.reply,
      mediaId,
      mediaName,
      mediaRole: role,
      mediaBytes,
      textBytes: encoder.encode(draft.raw).length,
    };
  });

  const last = messages[messages.length - 1];
  const thread: Thread = {
    id,
    title,
    isGroup: parsed.isGroup,
    participants: parsed.participants,
    ownerName: parsed.ownerName,
    colorIndex: colorIndex(title),
    lastTs: last?.ts || 0,
    preview: last ? previewLine(parsed.isGroup, last) : "",
    messageCount: messages.length,
    isSample,
    skippedCount: parsed.skipped.length,
    skipped: parsed.skipped.slice(0, 40),
  };
  return { thread, messages, media: mediaRecs };
}
