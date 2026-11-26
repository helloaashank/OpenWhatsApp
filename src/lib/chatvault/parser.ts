import {
  basename,
  isYou,
  norm,
} from "@/lib/chatvault/format";
import type { CallKind, SystemKind } from "@/lib/chatvault/types";

export type Draft = {
  order: number;
  ts: number;
  sender: string | null;
  raw: string;
  text: string;
  outgoing: boolean;
  system: boolean;
  systemKind: SystemKind | null;
  callKind: CallKind | null;
  forwarded: boolean;
  reply: string | null;
};

export type ParseResult = {
  messages: Draft[];
  skipped: string[];
  isGroup: boolean;
  ownerName: string;
  participants: string[];
  titleHint: string | null;
};

const SPACE = "[\\t \\u00A0\\u1680\\u2000-\\u200A\\u202F\\u205F\\u3000]*";
const MARKS = /^[\u200e\u200f\u202a-\u202e\ufeff\u2066-\u2069]+/;

const HEADER = new RegExp(
  "^\\[(\\d{1,4})[/\\-.](\\d{1,2})[/\\-.](\\d{1,4})[,\\uFF0C]" +
    SPACE +
    "(\\d{1,2}):(\\d{2})(?::(\\d{2}))?" +
    SPACE +
    "([AaPp][Mm])?\\]" +
    SPACE +
    "([\\s\\S]*)$",
);

const DASH = new RegExp(
  "^(\\d{1,4})[/\\-.](\\d{1,2})[/\\-.](\\d{1,4})[,\\uFF0C]" +
    SPACE +
    "(\\d{1,2}):(\\d{2})(?::(\\d{2}))?" +
    SPACE +
    "([AaPp][Mm])?" +
    SPACE +
    "[\\-\\u2013\\u2014]\\s+" +
    "([\\s\\S]*)$",
);

const GROUPISH =
  /created group|changed the subject|changed this group|changed the group|now an admin|joined using|group description|group'?s icon|group icon|\badded\b|\bremoved\b|\bleft\b/i;

const SYSTEM_WITH_SENDER = [
  /^this message was deleted\.?$/i,
  /^you deleted this message\.?$/i,
  /^missed (voice|video) call\.?$/i,
  /^you missed a (voice|video) call\.?$/i,
  /^(incoming |outgoing )?(voice|video) call\b.*$/i,
  /^call (declined|missed|ended)\.?$/i,
  /security code changed/i,
  /^you(?:'|’)re now an admin\.?$/i,
  /^you are now an admin\.?$/i,
];

export function fixMojibake(input: string): string {
  if (!input) return input;
  let text = input;
  const swaps: Array<[RegExp, string]> = [
    [/â€™|â€˜/g, "’"],
    [/â€œ/g, "“"],
    [/â€\u009d|â€/g, "”"],
    [/â€“/g, "–"],
    [/â€”/g, "—"],
    [/â€¦/g, "…"],
    [/Â /g, " "],
    [/Ã©/g, "é"],
    [/Ã¨/g, "è"],
    [/Ãª/g, "ê"],
    [/Ã«/g, "ë"],
    [/Ã±/g, "ñ"],
    [/Ã¼/g, "ü"],
    [/Ã¶/g, "ö"],
    [/Ã¤/g, "ä"],
    [/Ã¡/g, "á"],
    [/Ã /g, "à"],
    [/Ã³/g, "ó"],
    [/Ãº/g, "ú"],
    [/Ã­/g, "í"],
    [/Ã§/g, "ç"],
  ];
  for (const [re, to] of swaps) text = text.replace(re, to);
  if (!/[ÃÂâ]/.test(text)) return text;
  for (let i = 0; i < text.length; i++) {
    if (text.charCodeAt(i) > 255) return text;
  }
  try {
    const bytes = new Uint8Array(text.length);
    for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
    const decoded = new TextDecoder("utf-8", { fatal: false }).decode(bytes);
    const bad = (decoded.match(/\uFFFD/g) || []).length;
    if (!decoded || bad > Math.max(2, text.length * 0.02)) return text;
    if (decoded !== text) return decoded;
  } catch {
    return text;
  }
  return text;
}

export function decodeBytes(bytes: Uint8Array): string {
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    return new TextDecoder("utf-16le").decode(bytes);
  }
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    return new TextDecoder("utf-16be").decode(bytes);
  }
  let start = 0;
  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) start = 3;
  const utf8 = new TextDecoder("utf-8", { fatal: false }).decode(bytes.subarray(start));
  const bad = (utf8.match(/\uFFFD/g) || []).length;
  if (bad > 4 && bad > utf8.length * 0.02) {
    const latin = new TextDecoder("windows-1252").decode(bytes.subarray(start));
    return fixMojibake(latin);
  }
  return fixMojibake(utf8);
}

function parseStamp(
  a: string,
  b: string,
  c: string,
  hh: string,
  mm: string,
  ss: string | undefined,
  ampm: string | undefined,
  order: "dmy" | "mdy",
): number | null {
  const n1 = Number(a);
  const n2 = Number(b);
  const n3 = Number(c);
  if (![n1, n2, n3].every(Number.isFinite)) return null;
  let day: number;
  let month: number;
  let year: number;
  if (a.length === 4) {
    year = n1;
    month = n2;
    day = n3;
  } else {
    year = n3;
    if (c.length <= 2) year = n3 + (n3 >= 70 ? 1900 : 2000);
    if (order === "mdy") {
      month = n1;
      day = n2;
    } else {
      day = n1;
      month = n2;
    }
  }
  let hour = Number(hh);
  const minute = Number(mm);
  const second = ss ? Number(ss) : 0;
  if (ampm) {
    const ap = ampm.toLowerCase();
    if (hour < 1 || hour > 12) return null;
    if (ap === "pm" && hour < 12) hour += 12;
    if (ap === "am" && hour === 12) hour = 0;
  }
  if (hour > 23 || minute > 59 || second > 59 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const dt = new Date(year, month - 1, day, hour, minute, second);
  if (dt.getFullYear() !== year || dt.getMonth() !== month - 1 || dt.getDate() !== day) return null;
  return dt.getTime();
}

function splitSender(rest: string): { sender: string | null; body: string } {
  const clean = rest.replace(MARKS, "").replace(/\u200e|\u200f/g, "");
  const idx = clean.indexOf(": ");
  if (idx <= 0 || idx > 80) return { sender: null, body: clean.trim() };
  const left = clean.slice(0, idx).replace(MARKS, "").trim();
  if (!left || left.split(/\s+/).length > 8) return { sender: null, body: clean.trim() };
  if (/https?:/i.test(left)) return { sender: null, body: clean.trim() };
  return { sender: left, body: clean.slice(idx + 2) };
}

export function callKindOf(text: string): CallKind | null {
  const t = text.toLowerCase();
  if (!/\bcalls?\b/.test(t) && !/\bcall\b/.test(t)) return null;
  if (/security code|end-to-end|deleted|subject|admin/.test(t)) return null;
  const video = /\bvideo\b/.test(t);
  const missed = /missed|no answer|declined|unanswered|not answered/.test(t);
  if (!video && !/\bvoice\b/.test(t) && !/\bcall\b/.test(t)) return null;
  if (missed && video) return "missed-video";
  if (missed) return "missed-voice";
  if (video) return "video";
  if (/\b(voice|audio)?\s*call\b/.test(t) || /\bcall\b/.test(t)) return "voice";
  return null;
}

function classifySystem(body: string, sender: string | null): { system: boolean; kind: SystemKind | null; call: CallKind | null } {
  const text = body.trim();
  const call = callKindOf(text);
  if (sender && GROUPISH.test(text)) return { system: true, kind: "plain", call: null };
  if (!sender) {
    if (/end-to-end encrypted/i.test(text)) return { system: true, kind: "encrypted", call: null };
    if (/deleted this message|message was deleted/i.test(text)) return { system: true, kind: "deleted", call: null };
    if (call) return { system: true, kind: "call", call };
    return { system: true, kind: "plain", call: null };
  }
  if (/deleted this message|this message was deleted/i.test(text) && text.length < 80) {
    return { system: true, kind: "deleted", call: null };
  }
  if (SYSTEM_WITH_SENDER.some((re) => re.test(text))) {
    if (call) return { system: true, kind: "call", call };
    if (/deleted/i.test(text)) return { system: true, kind: "deleted", call: null };
    return { system: true, kind: "plain", call: null };
  }
  return { system: false, kind: null, call: null };
}

function peelForwarded(text: string): { forwarded: boolean; text: string } {
  const match = text.match(/^\s*(Forwarded many times|Forwarded)\s*:?\s*/i);
  if (!match) return { forwarded: false, text };
  return { forwarded: true, text: text.slice(match[0].length) };
}

function peelReply(text: string): { reply: string | null; text: string } {
  const lines = text.split("\n");
  const quotes: string[] = [];
  let i = 0;
  while (i < lines.length && /^\s*>/.test(lines[i])) {
    quotes.push(lines[i].replace(/^\s*>\s?/, ""));
    i++;
  }
  if (!quotes.length) return { reply: null, text };
  return { reply: quotes.join("\n").trim() || null, text: lines.slice(i).join("\n") };
}

function matchHeader(line: string, order: "dmy" | "mdy"): { ts: number; rest: string } | { bad: true } | null {
  const raw = line.replace(MARKS, "");
  const hit = HEADER.exec(raw) || DASH.exec(raw);
  if (!hit) return null;
  const ts = parseStamp(hit[1], hit[2], hit[3], hit[4], hit[5], hit[6], hit[7], order);
  if (ts == null) return { bad: true };
  return { ts, rest: hit[8] ?? "" };
}

function dateOrder(lines: string[]): "dmy" | "mdy" {
  let dayFirst = false;
  let monthFirst = false;
  for (const line of lines) {
    const raw = line.replace(MARKS, "");
    const hit = HEADER.exec(raw) || DASH.exec(raw);
    if (!hit || hit[1].length === 4) continue;
    const n1 = Number(hit[1]);
    const n2 = Number(hit[2]);
    if (n1 > 12) dayFirst = true;
    if (n2 > 12) monthFirst = true;
  }
  if (dayFirst && !monthFirst) return "dmy";
  if (monthFirst && !dayFirst) return "mdy";
  // Do not infer the date order from a 12-hour clock: AM/PM does not indicate
  // whether a day/month pair is DMY or MDY. Ambiguous dates default to DMY.
  return "dmy";
}

function subjectFrom(messages: Draft[]): string | null {
  let found: string | null = null;
  for (const m of messages) {
    if (!m.system) continue;
    const created = m.raw.match(/created group\s+["“](.+?)["”]/i);
    if (created) found = created[1];
    const changed = m.raw.match(/changed the subject(?: from ["“].+?["”])? to ["“](.+?)["”]/i);
    if (changed) found = changed[1];
  }
  return found;
}

export function parseChatText(input: string, titleHint: string): ParseResult {
  const text = input.replace(/^\uFEFF/, "");
  const lines = text.split(/\r?\n/);
  const order = dateOrder(lines);
  const skipped: string[] = [];
  const drafts: Array<{ ts: number; sender: string | null; raw: string; system: boolean; kind: SystemKind | null; call: CallKind | null }> = [];
  let current: (typeof drafts)[number] | null = null;
  let skippingBroken = false;

  const flush = () => {
    if (!current) return;
    current.raw = current.raw.replace(/\s+$/g, "");
    drafts.push(current);
    current = null;
  };

  for (const original of lines) {
    const header = matchHeader(original, order);
    if (header && "bad" in header) {
      flush();
      skippingBroken = true;
      const named = original.trim();
      if (named) skipped.push(named.slice(0, 240));
      continue;
    }
    if (header && "ts" in header) {
      flush();
      skippingBroken = false;
      const { sender, body } = splitSender(header.rest);
      const sys = classifySystem(body, sender);
      current = {
        ts: header.ts,
        sender: sys.system && !sender ? null : sender,
        raw: body,
        system: sys.system,
        kind: sys.kind,
        call: sys.call,
      };
      continue;
    }
    if (skippingBroken || !current) {
      if (original.trim()) skipped.push(original.trim().slice(0, 240));
      continue;
    }
    current.raw += "\n" + original;
    if (!current.system) {
      const sys = classifySystem(current.raw.trim(), current.sender);
      if (sys.system && (sys.kind === "deleted" || sys.kind === "call")) {
        current.system = true;
        current.kind = sys.kind;
        current.call = sys.call;
      }
    }
  }
  flush();

  const participants: string[] = [];
  const seen = new Set<string>();
  let group = false;
  for (const d of drafts) {
    if (d.system && GROUPISH.test(d.raw)) group = true;
    if (d.sender && !d.system) {
      const key = norm(d.sender);
      if (!seen.has(key)) {
        seen.add(key);
        participants.push(d.sender);
      }
    }
  }
  if (participants.length >= 3) group = true;

  const you = participants.find((p) => isYou(p));
  let owner = you || "You";
  if (!you && !group) {
    const titleN = norm(titleHint);
    const titleMatch = participants.find((p) => norm(p) === titleN);
    if (titleMatch && participants.length >= 2) {
      owner = participants.find((p) => norm(p) !== titleN) || "You";
    } else if (participants.length === 1 && norm(participants[0]) !== titleN) {
      owner = participants[0];
    } else if (participants.length === 1 && norm(participants[0]) === titleN) {
      owner = "You";
    }
  }

  const ownerN = norm(owner);
  const messages: Draft[] = [];
  drafts.forEach((d, index) => {
    let text = d.raw;
    let forwarded = false;
    let reply: string | null = null;
    if (!d.system) {
      const fwd = peelForwarded(text);
      forwarded = fwd.forwarded;
      const quoted = peelReply(fwd.text);
      reply = quoted.reply;
      text = quoted.text.replace(/\s+$/g, "");
      if (!text && !reply && !forwarded) return;
    } else {
      text = d.raw.trim();
      if (!text) return;
    }
    const outgoing = !!d.sender && !d.system && (isYou(d.sender) || norm(d.sender) === ownerN);
    messages.push({
      order: index,
      ts: d.ts,
      sender: d.sender,
      raw: d.raw.trim(),
      text,
      outgoing,
      system: d.system,
      systemKind: d.kind,
      callKind: d.call,
      forwarded,
      reply,
    });
  });

  messages.forEach((m, i) => {
    m.order = i;
  });

  return {
    messages,
    skipped,
    isGroup: group,
    ownerName: owner,
    participants,
    titleHint: subjectFrom(
      messages.map((m) => ({ ...m })),
    ),
  };
}

export function mediaRole(name: string): import("@/lib/chatvault/types").MediaRole {
  const base = basename(name);
  const tokens = base.toUpperCase().split(/[^A-Z0-9]+/).filter(Boolean);
  const has = (word: string) => tokens.includes(word);
  if (has("PTT")) return "voice";
  if (has("STK")) return "sticker";
  if (has("AUD")) return "audio";
  if (has("VID")) return "video";
  if (has("GIF")) return "gif";
  if (has("IMG") || has("PHOTO") || has("IMG")) return "photo";
  const ext = base.split(".").pop()?.toLowerCase() || "";
  if (ext === "gif") return "gif";
  if (["jpg", "jpeg", "png", "webp", "heic"].includes(ext)) return "photo";
  if (["mp4", "mov", "3gp", "mkv", "webm"].includes(ext)) return "video";
  if (["opus", "ogg", "m4a", "aac", "mp3", "wav"].includes(ext) && /ptt|voice|audio/i.test(base)) {
    return /ptt|voice/i.test(base) ? "voice" : "audio";
  }
  return "document";
}

const FILE_RE =
  /(?<![\w])((?:(?:IMG|VID|PTT|AUD|STK|DOC)-[\w-]+|[\w()[\]'’-]+)\.(?:jpg|jpeg|png|webp|gif|heic|mp4|mov|3gp|mkv|webm|mp3|m4a|aac|ogg|opus|wav|pdf|docx?|xlsx?|pptx?|zip|vcf|apk|rar|7z))(?=$|[\s)>])/gi;

export function citedFiles(text: string): string[] {
  const names = new Set<string>();
  const attached = text.matchAll(/<attached:\s*([^>]+)>/gi);
  for (const hit of attached) names.add(hit[1].trim());
  const files = text.matchAll(FILE_RE);
  for (const hit of files) names.add(hit[1].trim());
  return [...names];
}

export function captionFrom(text: string, fileName: string | null): string {
  let t = text.replace(/\u200e|\u200f/g, "").trim();
  t = t.replace(/<Media omitted>/gi, "").trim();
  t = t.replace(/<attached:[^>]+>/gi, "").trim();
  t = t.replace(/\(file attached\)/gi, "").trim();
  t = t.replace(/<file attached>/gi, "").trim();
  if (fileName) {
    const base = basename(fileName);
    t = t.split(base).join(" ").trim();
  }
  t = t.replace(/\s+/g, " ").trim();
  if (!t || /^[()<>.,\s]+$/.test(t)) return "";
  return textIncludesNewlines(text, fileName) ? preserveCaption(text, fileName) : t;
}

function preserveCaption(text: string, fileName: string | null): string {
  let t = text.replace(/\u200e|\u200f/g, "");
  t = t.replace(/<Media omitted>/gi, "");
  t = t.replace(/<attached:[^>]+>/gi, "");
  t = t.replace(/\(file attached\)/gi, "");
  if (fileName) t = t.split(basename(fileName)).join("");
  return t.replace(/^\s+|\s+$/g, "");
}

function textIncludesNewlines(text: string, fileName: string | null): boolean {
  const cap = preserveCaption(text, fileName);
  return cap.includes("\n");
}

export function genericTitle(title: string): boolean {
  return /^(_chat|chat|whatsapp chat)$/i.test(title.trim());
}
