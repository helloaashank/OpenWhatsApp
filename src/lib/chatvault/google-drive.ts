import { useSyncExternalStore } from "react";

const CLIENT_KEY = "chatvault-google-client";
const SESSION_KEY = "chatvault-google-session";
const STAMP_KEY = "chatvault-drive-stamps";
const FOLDER_NAME = "ChatVault";
const MANIFEST_NAME = "chatvault.json";
const SCOPE = "openid email profile https://www.googleapis.com/auth/drive";

export type GoogleSession = {
  accessToken: string;
  expiresAt: number;
  email: string;
  name: string;
  subject: string;
};

export type DriveFile = {
  id: string;
  name: string;
  modifiedTime: string;
  size: number;
  mimeType?: string;
};

export type DriveStamp = { threadId: string; modifiedTime: string; name: string };

type Snapshot = {
  ready: boolean;
  session: GoogleSession | null;
  clientId: string;
  error: string | null;
  busy: boolean;
};

type TokenResponse = { access_token?: string; expires_in?: number; error?: string };

type GoogleTokenClient = {
  requestAccessToken: (opts?: { prompt?: string }) => void;
};

declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: TokenResponse) => void;
            error_callback?: (error: { type?: string; message?: string }) => void;
          }) => GoogleTokenClient;
          revoke: (token: string, done?: () => void) => void;
        };
      };
    };
  }
}

let snapshot: Snapshot = {
  ready: false,
  session: null,
  clientId: "",
  error: null,
  busy: false,
};

const listeners = new Set<() => void>();

function emit(next: Partial<Snapshot>) {
  snapshot = { ...snapshot, ...next };
  listeners.forEach((listener) => listener());
}

export function readClientId(): string {
  const fromEnv = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() || "";
  if (fromEnv) return fromEnv;
  try {
    return localStorage.getItem(CLIENT_KEY)?.trim() || "";
  } catch {
    return "";
  }
}

export function saveClientId(id: string) {
  const clientId = id.trim();
  try {
    if (clientId) localStorage.setItem(CLIENT_KEY, clientId);
    else localStorage.removeItem(CLIENT_KEY);
  } catch {
    /* ignore */
  }
  emit({ clientId, error: null });
}

function readSession(): GoogleSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw) as GoogleSession;
    if (!session.accessToken || !session.subject || session.expiresAt < Date.now() + 15_000) return null;
    return session;
  } catch {
    return null;
  }
}

function writeSession(session: GoogleSession | null) {
  try {
    if (session) sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else sessionStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
  emit({ session, error: null });
}

function stampKey(subject?: string): string {
  return subject ? `${STAMP_KEY}:${subject}` : STAMP_KEY;
}

export function readStamps(subject?: string): Record<string, DriveStamp> {
  try {
    const raw = localStorage.getItem(stampKey(subject));
    return raw ? (JSON.parse(raw) as Record<string, DriveStamp>) : {};
  } catch {
    return {};
  }
}

export function writeStamps(stamps: Record<string, DriveStamp>, subject?: string) {
  try {
    localStorage.setItem(stampKey(subject), JSON.stringify(stamps));
  } catch {
    /* ignore */
  }
}

export function currentSession(): GoogleSession | null {
  return snapshot.session;
}

export function bootGoogle() {
  if (snapshot.ready) return;
  emit({ ready: true, session: readSession(), clientId: readClientId(), error: null, busy: false });
}

export function useGoogle(): Snapshot {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => snapshot,
    () => snapshot,
  );
}

function loadGis(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("Google sign-in only runs in the browser."));
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>("script[data-cv-gis]");
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("Couldn’t reach Google.")), { once: true });
      return;
    }
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.dataset.cvGis = "1";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Couldn’t reach Google sign-in."));
    document.head.appendChild(script);
  });
}

export async function connectGoogle(): Promise<void> {
  const clientId = readClientId();
  if (!clientId) throw new Error("Add the Google OAuth client ID first.");
  emit({ busy: true, error: null, clientId });
  try {
    await loadGis();
    const oauth = window.google?.accounts?.oauth2;
    if (!oauth) throw new Error("Google sign-in didn’t load.");
    const token = await new Promise<TokenResponse>((resolve, reject) => {
      const client = oauth.initTokenClient({
        client_id: clientId,
        scope: SCOPE,
        callback: (response) => resolve(response),
        error_callback: (error) => reject(new Error(error.message || "Google sign-in was closed.")),
      });
      client.requestAccessToken({ prompt: "consent" });
    });
    if (!token.access_token) throw new Error(token.error || "Google didn’t return a Drive token.");
    const profileResponse = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${token.access_token}` },
    });
    if (!profileResponse.ok) throw new Error("Google sign-in succeeded, but account details could not be read.");
    const profile = (await profileResponse.json()) as { email?: string; name?: string; sub?: string };
    if (!profile.sub) throw new Error("Google did not provide an account identifier.");
    writeSession({
      accessToken: token.access_token,
      expiresAt: Date.now() + (token.expires_in || 3600) * 1000,
      email: profile.email || "",
      name: profile.name || profile.email || "Google account",
      subject: profile.sub,
    });
    emit({ busy: false });
  } catch (error) {
    emit({ busy: false, error: error instanceof Error ? error.message : "Google sign-in failed." });
    throw error;
  }
}

export function disconnectGoogle() {
  const token = snapshot.session?.accessToken;
  if (token && window.google?.accounts?.oauth2) {
    try {
      window.google.accounts.oauth2.revoke(token);
    } catch {
      /* ignore */
    }
  }
  writeSession(null);
  emit({ busy: false, error: null });
}

async function drive<T>(token: string, url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init?.headers || {}),
    },
  });
  if (response.status === 401) {
    writeSession(null);
    throw new Error("Google Drive needs you to sign in again.");
  }
  if (!response.ok) {
    let detail = "";
    try {
      const body = (await response.json()) as { error?: { message?: string } };
      detail = body.error?.message || "";
    } catch {
      detail = "";
    }
    throw new Error(detail || `Drive request failed (${response.status}).`);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

type ListResponse = {
  nextPageToken?: string;
  files?: Array<{ id: string; name: string; mimeType?: string; modifiedTime?: string; size?: string }>;
};

async function queryFiles(token: string, q: string): Promise<ListResponse["files"]> {
  const files: NonNullable<ListResponse["files"]> = [];
  let pageToken: string | undefined;
  do {
    const url = new URL("https://www.googleapis.com/drive/v3/files");
    url.searchParams.set("q", q);
    url.searchParams.set("fields", "nextPageToken,files(id,name,mimeType,modifiedTime,size)");
    url.searchParams.set("pageSize", "100");
    url.searchParams.set("spaces", "drive");
    if (pageToken) url.searchParams.set("pageToken", pageToken);
    const data = await drive<ListResponse>(token, url.toString());
    files.push(...(data.files || []));
    pageToken = data.nextPageToken;
  } while (pageToken);
  return files;
}

export async function ensureLibraryFolder(token: string): Promise<string> {
  const found = await queryFiles(
    token,
    `name = '${FOLDER_NAME}' and mimeType = 'application/vnd.google-apps.folder' and 'root' in parents and trashed = false`,
  );
  if (found?.[0]?.id) return found[0].id;
  const created = await drive<{ id: string }>(token, "https://www.googleapis.com/drive/v3/files", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: FOLDER_NAME, mimeType: "application/vnd.google-apps.folder" }),
  });
  return created.id;
}

type Manifest = { version: 1; files: Array<{ id: string; name: string }> };

async function manifestFile(token: string, folderId: string) {
  const files = await queryFiles(
    token,
    `name = '${MANIFEST_NAME}' and '${folderId}' in parents and trashed = false`,
  );
  return files?.[0] || null;
}

export async function readManifest(token: string): Promise<{ folderId: string; manifestId: string | null; files: DriveFile[] }> {
  const folderId = await ensureLibraryFolder(token);
  const entry = await manifestFile(token, folderId);
  if (!entry) return { folderId, manifestId: null, files: [] };
  const manifest = await drive<Manifest>(token, `https://www.googleapis.com/drive/v3/files/${entry.id}?alt=media`);
  if (manifest.version !== 1 || !Array.isArray(manifest.files)) {
    throw new Error("The ChatVault Drive manifest is invalid. It was not changed.");
  }
  const files: DriveFile[] = [];
  for (const item of manifest.files || []) {
    if (!item.id) continue;
    try {
      const meta = await drive<{ id: string; name: string; mimeType?: string; modifiedTime?: string; size?: string }>(
        token,
        `https://www.googleapis.com/drive/v3/files/${item.id}?fields=id,name,mimeType,modifiedTime,size`,
      );
      files.push({
        id: meta.id,
        name: meta.name || item.name,
        modifiedTime: meta.modifiedTime || "",
        size: Number(meta.size || 0),
        mimeType: meta.mimeType,
      });
    } catch (error) {
      /* file was removed in Drive */
      if (!(error instanceof Error && /\(404\)/.test(error.message))) throw error;
    }
  }
  return { folderId, manifestId: entry.id, files };
}

async function writeManifest(token: string, folderId: string, manifestId: string | null, files: Array<{ id: string; name: string }>) {
  const body = JSON.stringify({ version: 1, files });
  if (!manifestId) {
    const boundary = `cv${Date.now()}`;
    const meta = JSON.stringify({ name: MANIFEST_NAME, parents: [folderId], mimeType: "application/json" });
    const payload = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${boundary}--`;
    await drive(token, "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id", {
      method: "POST",
      headers: { "Content-Type": `multipart/related; boundary=${boundary}` },
      body: payload,
    });
    return;
  }
  await drive(token, `https://www.googleapis.com/upload/drive/v3/files/${manifestId}?uploadType=media`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body,
  });
}

export async function uploadChatFile(token: string, file: File): Promise<DriveFile> {
  if (!/\.(zip|txt)$/i.test(file.name)) throw new Error("Choose a WhatsApp .zip or .txt export.");
  const folderId = await ensureLibraryFolder(token);
  const boundary = `cv${Date.now()}`;
  const mimeType = file.type || (file.name.toLowerCase().endsWith(".txt") ? "text/plain" : "application/zip");
  const meta = JSON.stringify({ name: file.name, parents: [folderId], mimeType });
  const payload = new Blob([
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n`,
    `--${boundary}\r\nContent-Type: ${mimeType}\r\n\r\n`,
    file,
    `\r\n--${boundary}--`,
  ]);
  const saved = await drive<{ id: string; name: string; modifiedTime?: string; size?: string }>(
    token,
    "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,modifiedTime,size",
    {
      method: "POST",
      headers: { "Content-Type": `multipart/related; boundary=${boundary}` },
      body: payload,
    },
  );
  const current = await readManifest(token);
  const files = current.files.filter((item) => item.id !== saved.id).map((item) => ({ id: item.id, name: item.name }));
  files.push({ id: saved.id, name: saved.name });
  await writeManifest(token, current.folderId, current.manifestId, files);
  return {
    id: saved.id,
    name: saved.name,
    modifiedTime: saved.modifiedTime || "",
    size: Number(saved.size || file.size),
    mimeType,
  };
}

export async function rememberDriveFile(token: string, file: DriveFile) {
  const current = await readManifest(token);
  const files = current.files.filter((item) => item.id !== file.id).map((item) => ({ id: item.id, name: item.name }));
  files.push({ id: file.id, name: file.name });
  await writeManifest(token, current.folderId, current.manifestId, files);
}

export async function clearDriveLibrary(token: string) {
  const current = await readManifest(token);
  await writeManifest(token, current.folderId, current.manifestId, []);
  writeStamps({}, currentSession()?.subject);
}

export async function downloadDriveFile(token: string, id: string, name: string): Promise<File> {
  const response = await fetch(`https://www.googleapis.com/drive/v3/files/${id}?alt=media`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (response.status === 401) {
    writeSession(null);
    throw new Error("Google Drive needs you to sign in again.");
  }
  if (!response.ok) throw new Error(`Couldn’t download ${name} from Drive.`);
  const blob = await response.blob();
  return new File([blob], name, { type: blob.type || "application/zip" });
}

export async function searchDriveExports(token: string): Promise<DriveFile[]> {
  const files = await queryFiles(
    token,
    "trashed = false and (mimeType = 'application/zip' or mimeType = 'text/plain' or name contains '.zip' or name contains '.txt')",
  );
  return (files || [])
    .filter((file) => file.name !== MANIFEST_NAME && /\.(zip|txt)$/i.test(file.name))
    .map((file) => ({
      id: file.id,
      name: file.name,
      modifiedTime: file.modifiedTime || "",
      size: Number(file.size || 0),
      mimeType: file.mimeType,
    }));
}
