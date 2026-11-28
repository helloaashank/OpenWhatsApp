import { create } from "zustand";
import { clearDb, deleteThreadData, loadAll, writeArchive } from "@/lib/chatvault/db";
import { errorText, profileName, threadIdFor } from "@/lib/chatvault/format";
import {
  clearDriveLibrary,
  currentSession,
  downloadDriveFile,
  readManifest,
  readStamps,
  uploadChatFile,
  writeStamps,
} from "@/lib/chatvault/google-drive";
import { buildArchive, loadExports, type LoadedExport } from "@/lib/chatvault/ingest";
import { buildSample } from "@/lib/chatvault/sample";
import type { BuiltArchive, ImportReport, Message, Meta, Tab, ThemeMode, Thread } from "@/lib/chatvault/types";

const THEME_KEY = "chatvault-theme";
type BuiltItem = { file: string; archive: BuiltArchive };

function readTheme(): ThemeMode {
  if (typeof window === "undefined") return "system";
  try {
    const value = localStorage.getItem(THEME_KEY);
    if (value === "dark" || value === "light" || value === "system") return value;
  } catch {
    /* storage is optional */
  }
  return "system";
}

function sortThreads(threads: Thread[]) {
  return [...threads].sort((a, b) => b.lastTs - a.lastTs);
}

function sortMessages(messages: Message[]) {
  return [...messages].sort((a, b) => a.threadId.localeCompare(b.threadId) || a.order - b.order || a.ts - b.ts);
}

type Vault = {
  ready: boolean;
  bootError: string | null;
  theme: ThemeMode;
  tab: Tab;
  threads: Thread[];
  messages: Message[];
  meta: Meta | null;
  ownerName: string;
  openThreadId: string | null;
  highlightId: string | null;
  info: boolean;
  menu: boolean;
  listMenu: boolean;
  settingsSection: string | null;
  search: string;
  importing: string | null;
  report: ImportReport | null;
  confirmClear: boolean;
  hydrate: (options?: { syncDrive?: boolean }) => Promise<void>;
  syncDrive: () => Promise<void>;
  publishFiles: (files: File[]) => Promise<void>;
  importFiles: (files: File[], opts?: { nested?: boolean }) => Promise<void>;
  loadSample: () => Promise<void>;
  clearArchive: () => Promise<void>;
  clearLocalArchive: () => Promise<void>;
  setTab: (tab: Tab) => void;
  setTheme: (theme: ThemeMode) => void;
  setSearch: (search: string) => void;
  openThread: (id: string, messageId?: string | null) => void;
  closeThread: () => void;
  setInfo: (open: boolean) => void;
  setMenu: (open: boolean) => void;
  setListMenu: (open: boolean) => void;
  setSettingsSection: (section: string | null) => void;
  setReport: (report: ImportReport | null) => void;
  setConfirm: (open: boolean) => void;
  clearHighlight: () => void;
};

let hydrating: Promise<void> | null = null;

export const useVault = create<Vault>((set, get) => {
  const mergeBuilt = async (items: BuiltItem[], extraReplaceIds: string[] = []) => {
    if (!items.length) return [];
    const previous = get().threads;
    const replace = new Set(extraReplaceIds);
    for (const item of items) {
      if (previous.some((thread) => thread.id === item.archive.thread.id)) replace.add(item.archive.thread.id);
    }
    for (const thread of previous) if (thread.isSample) replace.add(thread.id);
    const archives = items.map((item) => item.archive);
    const keptThreads = previous.filter((thread) => !replace.has(thread.id));
    const keptMessages = get().messages.filter((message) => !replace.has(message.threadId));
    const threads = sortThreads([...keptThreads, ...archives.map((archive) => archive.thread)]);
    const messages = sortMessages([...keptMessages, ...archives.flatMap((archive) => archive.messages)]);
    const meta: Meta = {
      key: "root",
      hasReal: true,
      ownerName: profileName(threads, get().ownerName),
    };
    await writeArchive({
      threads: archives.map((archive) => archive.thread),
      messages: archives.flatMap((archive) => archive.messages),
      media: archives.flatMap((archive) => archive.media),
      meta,
      replaceIds: [...replace],
    });
    set({
      threads,
      messages,
      meta,
      ownerName: profileName(threads, meta.ownerName),
      ready: true,
      openThreadId: window.innerWidth >= 768 ? get().openThreadId || threads[0]?.id || null : get().openThreadId,
      tab: "chats",
    });
    return items.map(({ file, archive }) => ({
      file,
      title: archive.thread.title,
      messages: archive.messages.length,
      skipped: archive.thread.skippedCount,
      replaced: previous.some((thread) => thread.id === archive.thread.id && !thread.isSample),
    }));
  };

  const buildFiles = async (files: File[]) => {
    const loaded: LoadedExport[] = await loadExports(files);
    const built: BuiltItem[] = [];
    const issues: ImportReport["issues"] = [];
    for (const item of loaded) {
      try {
        const archive = buildArchive(item, false);
        if ("empty" in archive) {
          issues.push({
            file: item.fileName,
            message: archive.skipped.length ? "No messages could be read. The lines below didn’t match a known date." : "That file has no messages.",
            skipped: archive.skipped.slice(0, 20),
          });
        } else built.push({ file: item.fileName, archive });
      } catch (error) {
        issues.push({ file: item.fileName, message: errorText(error), skipped: [] });
      }
    }
    return { built, issues };
  };

  const resetLocal = async () => {
    await clearDb();
    set({
      threads: [], messages: [], meta: null, ownerName: "You", openThreadId: null,
      highlightId: null, info: false, menu: false, listMenu: false, tab: "chats",
      settingsSection: null, search: "", report: null,
    });
  };

  return {
    ready: false,
    bootError: null,
    theme: readTheme(),
    tab: "chats",
    threads: [],
    messages: [],
    meta: null,
    ownerName: "You",
    openThreadId: null,
    highlightId: null,
    info: false,
    menu: false,
    listMenu: false,
    settingsSection: null,
    search: "",
    importing: null,
    report: null,
    confirmClear: false,

    hydrate: (options) => {
      if (hydrating) return hydrating;
      if (get().ready && !get().bootError) return Promise.resolve();
      hydrating = (async () => {
        try {
          const data = await loadAll();
          const threads = sortThreads(data.threads);
          set({ ready: true, bootError: null, threads, messages: sortMessages(data.messages), meta: data.meta, ownerName: profileName(threads, data.meta?.ownerName || "You") });
          if (options?.syncDrive !== false && currentSession()) await get().syncDrive();
        } catch (error) {
          set({ ready: true, bootError: errorText(error) });
        } finally {
          hydrating = null;
        }
      })();
      return hydrating;
    },

    syncDrive: async () => {
      const session = currentSession();
      if (!session) throw new Error("Connect Google to open the Drive library.");
      set({ importing: "Opening chats from your Drive…", report: null });
      const ok: ImportReport["ok"] = [];
      const issues: ImportReport["issues"] = [];
      try {
        const library = await readManifest(session.accessToken);
        const stamps = readStamps(session.subject);
        const activeIds = new Set(library.files.map((file) => file.id));
        const stale = Object.entries(stamps).filter(([id]) => !activeIds.has(id));
        if (!Object.keys(stamps).length) {
          // Drop legacy local-only archives; Drive is the source of truth.
          await resetLocal();
        } else {
          const staleThreadIds = [...new Set(stale.map(([, stamp]) => stamp.threadId))];
          for (const id of staleThreadIds) await deleteThreadData(id);
          if (staleThreadIds.length) {
            const removed = new Set(staleThreadIds);
            set({
              threads: get().threads.filter((thread) => !removed.has(thread.id) && !thread.isSample),
              messages: get().messages.filter((message) => !removed.has(message.threadId)),
            });
          }
        }
        const nextStamps = Object.fromEntries(Object.entries(stamps).filter(([id]) => activeIds.has(id)));
        for (let index = 0; index < library.files.length; index++) {
          const file = library.files[index];
          set({ importing: `Opening ${index + 1} of ${library.files.length}…` });
          const previousStamp = stamps[file.id];
          const cached = previousStamp && get().threads.some((thread) => thread.id === previousStamp.threadId);
          if (cached && previousStamp.modifiedTime === file.modifiedTime) continue;
          try {
            const downloaded = await downloadDriveFile(session.accessToken, file.id, file.name);
            const { built, issues: parseIssues } = await buildFiles([downloaded]);
            issues.push(...parseIssues);
            if (!built.length) continue;
            const report = await mergeBuilt(built, previousStamp ? [previousStamp.threadId] : []);
            ok.push(...report);
            nextStamps[file.id] = { threadId: built[0].archive.thread.id, modifiedTime: file.modifiedTime, name: file.name };
          } catch (error) {
            issues.push({ file: file.name, message: errorText(error), skipped: [] });
          }
        }
        writeStamps(nextStamps, session.subject);
        set({ report: ok.length || issues.length ? { ok, issues } : null, bootError: null });
      } catch (error) {
        const issue = { file: "Google Drive", message: errorText(error), skipped: [] };
        set({ report: { ok, issues: [...issues, issue] }, bootError: get().threads.length ? null : issue.message });
      } finally {
        set({ importing: null, ready: true });
      }
    },

    publishFiles: async (files) => {
      if (!files.length || get().importing) return;
      const session = currentSession();
      if (!session) throw new Error("Connect Google before adding an export.");
      set({ importing: "Saving export to your Google Drive…", report: null });
      const issues: ImportReport["issues"] = [];
      let uploaded = 0;
      for (const file of files) {
        try {
          if (!/\.(zip|txt)$/i.test(file.name)) throw new Error("Only .zip and .txt chat exports can be added to Drive.");
          await uploadChatFile(session.accessToken, file);
          uploaded += 1;
        } catch (error) {
          issues.push({ file: file.name, message: errorText(error), skipped: [] });
        }
      }
      if (uploaded) await get().syncDrive();
      else set({ importing: null, report: { ok: [], issues } });
      if (issues.length) set({ report: { ok: get().report?.ok || [], issues: [...(get().report?.issues || []), ...issues] } });
    },

    importFiles: async (files) => {
      if (!files.length || get().importing) return;
      set({ importing: "Reading export…", report: null, listMenu: false });
      try {
        const { built, issues } = await buildFiles(files);
        const ok = await mergeBuilt(built);
        set({ importing: null, report: ok.length || issues.length ? { ok, issues } : null });
      } catch (error) {
        set({ importing: null, report: { ok: [], issues: [{ file: "Archive", message: errorText(error), skipped: [] }] } });
      }
    },

    loadSample: async () => {
      if (get().importing || get().meta?.hasReal) return;
      set({ importing: "Preparing a sample chat…", report: null });
      try {
        const archives = await buildSample();
        const previousIds = get().threads.map((thread) => thread.id);
        const meta: Meta = { key: "root", hasReal: false, ownerName: "You" };
        await writeArchive({ threads: archives.map((item) => item.thread), messages: archives.flatMap((item) => item.messages), media: archives.flatMap((item) => item.media), meta, replaceIds: previousIds });
        const threads = sortThreads(archives.map((item) => item.thread));
        set({ importing: null, threads, messages: sortMessages(archives.flatMap((item) => item.messages)), meta, ownerName: "You", openThreadId: window.innerWidth >= 768 ? threads[0]?.id || null : null, tab: "chats", report: null });
      } catch (error) {
        set({ importing: null, report: { ok: [], issues: [{ file: "Sample chat", message: errorText(error), skipped: [] }] } });
      }
    },

    clearArchive: async () => {
      set({ importing: "Removing archive…", confirmClear: false });
      try {
        const session = currentSession();
        if (session) await clearDriveLibrary(session.accessToken);
        else writeStamps({});
        await resetLocal();
        set({ importing: null });
      } catch (error) {
        set({ importing: null, report: { ok: [], issues: [{ file: "Archive", message: errorText(error), skipped: [] }] } });
      }
    },

    clearLocalArchive: async () => {
      const session = currentSession();
      await resetLocal();
      writeStamps({}, session?.subject);
    },

    setTab: (tab) => set({ tab, settingsSection: tab === "settings" ? get().settingsSection : null, menu: false, listMenu: false }),
    setTheme: (theme) => {
      try { localStorage.setItem(THEME_KEY, theme); } catch { /* optional */ }
      set({ theme });
    },
    setSearch: (search) => set({ search }),
    openThread: (id, messageId) => set({ tab: "chats", openThreadId: id, highlightId: messageId || null, info: false, menu: false, listMenu: false, settingsSection: null }),
    closeThread: () => set({ openThreadId: null, highlightId: null, info: false, menu: false }),
    setInfo: (info) => set({ info, menu: false }),
    setMenu: (menu) => set({ menu }),
    setListMenu: (listMenu) => set({ listMenu }),
    setSettingsSection: (settingsSection) => set({ settingsSection }),
    setReport: (report) => set({ report }),
    setConfirm: (confirmClear) => set({ confirmClear }),
    clearHighlight: () => set({ highlightId: null }),
  };
});
