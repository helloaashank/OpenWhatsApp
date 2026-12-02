import { create } from "zustand";
import { clearDb, deleteThreadData, loadAll, writeArchive } from "@/lib/chatvault/db";
import { errorText, profileName, threadIdFor } from "@/lib/chatvault/format";
import {
  clearDriveLibrary,
  currentSession,
  downloadDriveFile,
  readManifest,
  readStamps,
  rememberDriveFile,
  uploadChatFile,
  writeStamps,
  type DriveFile,
} from "@/lib/chatvault/google-drive";
import { buildArchive, loadExports, type LoadedExport } from "@/lib/chatvault/ingest";
import { buildSample } from "@/lib/chatvault/sample";
import type { BuiltArchive, ImportPreviewItem, ImportProgress, ImportReport, Message, Meta, SearchFilters, Tab, ThemeMode, Thread } from "@/lib/chatvault/types";

const THEME_KEY = "chatvault-theme";
type BuiltItem = { file: string; archive: BuiltArchive };

async function fingerprintFile(file: File): Promise<string> {
  let first = 0x811c9dc5;
  let second = 0x9e3779b9;
  const chunkSize = 1024 * 1024;
  for (let offset = 0; offset < file.size; offset += chunkSize) {
    const bytes = new Uint8Array(await file.slice(offset, offset + chunkSize).arrayBuffer());
    for (const byte of bytes) {
      first = Math.imul(first ^ byte, 0x01000193);
      second = Math.imul(second ^ byte, 0x85ebca6b);
    }
  }
  return `${file.size.toString(36)}-${(first >>> 0).toString(16).padStart(8, "0")}${(second >>> 0).toString(16).padStart(8, "0")}`;
}

function directoryOf(file: File): string {
  const path = (file as File & { cvPath?: string }).cvPath || file.webkitRelativePath || "";
  const slash = path.lastIndexOf("/");
  return slash >= 0 ? path.slice(0, slash) : "";
}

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
  timeline: boolean;
  menu: boolean;
  listMenu: boolean;
  settingsSection: string | null;
  search: string;
  searchFilters: SearchFilters;
  importing: string | null;
  importProgress: ImportProgress | null;
  importPreview: ImportPreviewItem[] | null;
  report: ImportReport | null;
  confirmClear: boolean;
  hydrate: (options?: { syncDrive?: boolean }) => Promise<void>;
  syncDrive: () => Promise<void>;
  publishFiles: (files: File[]) => Promise<void>;
  importFiles: (files: File[], opts?: { nested?: boolean }) => Promise<void>;
  prepareImport: (files: File[], driveFile?: DriveFile | null) => Promise<void>;
  prepareDriveImport: (file: DriveFile) => Promise<void>;
  cancelImportPreview: () => void;
  confirmImportPreview: () => Promise<void>;
  loadSample: () => Promise<void>;
  clearArchive: () => Promise<void>;
  clearLocalArchive: () => Promise<void>;
  setTab: (tab: Tab) => void;
  setTheme: (theme: ThemeMode) => void;
  setSearch: (search: string) => void;
  setSearchFilters: (filters: Partial<SearchFilters>) => void;
  openThread: (id: string, messageId?: string | null) => void;
  closeThread: () => void;
  setInfo: (open: boolean) => void;
  setTimeline: (open: boolean) => void;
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

  const prepareImport = async (files: File[], driveFile: DriveFile | null = null) => {
    if (!files.length || get().importing) return;
    const usable = files.filter((file) => file.name && !file.name.startsWith(".") && !file.name.toLowerCase().endsWith(".ds_store"));
    const previewByFile = new Map<File, Omit<ImportPreviewItem, "duplicate" | "replacing">>();
    const zips = usable.filter((file) => file.name.toLowerCase().endsWith(".zip"));
    const txts = usable.filter((file) => file.name.toLowerCase().endsWith(".txt"));
    const extras = usable.filter((file) => !file.name.toLowerCase().endsWith(".zip") && !file.name.toLowerCase().endsWith(".txt"));
    const total = Math.max(usable.length, 1);
    let completed = 0;

    const addLoaded = async (file: File, loaded: LoadedExport) => {
      try {
        const archive = buildArchive(loaded, false);
        if ("empty" in archive) {
          previewByFile.set(file, {
            file,
            driveFile: driveFile?.name === file.name ? driveFile : null,
            archive: null,
            error: archive.skipped.length ? "No messages could be read. Check the date format and the skipped lines in the import report." : "That file has no readable messages.",
          });
        } else {
          previewByFile.set(file, {
            file,
            driveFile: driveFile?.name === file.name ? driveFile : null,
            archive,
            error: null,
          });
        }
      } catch (error) {
        previewByFile.set(file, { file, driveFile: driveFile?.name === file.name ? driveFile : null, archive: null, error: errorText(error) });
      }
    };

    set({ importing: "Preparing import preview…", report: null, importPreview: null, importProgress: { current: 0, total, label: "Checking selected files" } });
    for (const file of zips) {
      set({ importing: `Previewing ${file.name}…`, importProgress: { current: completed, total, label: `Reading ${file.name}` } });
      try {
        const loaded = await loadExports([file]);
        await addLoaded(file, loaded[0]);
      } catch (error) {
        previewByFile.set(file, { file, driveFile: driveFile?.name === file.name ? driveFile : null, archive: null, error: errorText(error) });
      }
      completed += 1;
      set({ importProgress: { current: completed, total, label: `Read ${file.name}` } });
    }

    for (const file of txts) {
      const relatedMedia = extras.filter((extra) => directoryOf(extra) === directoryOf(file));
      set({ importing: `Previewing ${file.name}…`, importProgress: { current: completed, total, label: `Reading ${file.name}` } });
      try {
        const loaded = await loadExports([file, ...relatedMedia]);
        await addLoaded(file, loaded[0]);
      } catch (error) {
        previewByFile.set(file, { file, driveFile: driveFile?.name === file.name ? driveFile : null, archive: null, error: errorText(error) });
      }
      completed += 1;
      set({ importProgress: { current: completed, total, label: `Read ${file.name}` } });
    }

    if (!txts.length && !zips.length) {
      for (const file of extras) {
        previewByFile.set(file, { file, driveFile: driveFile?.name === file.name ? driveFile : null, archive: null, error: "Media files alone are not a chat export. Choose the matching .txt or .zip export." });
      }
    } else if (txts.length) {
      for (const file of extras) {
        if (!txts.some((txt) => directoryOf(txt) === directoryOf(file))) {
          previewByFile.set(file, { file, driveFile: driveFile?.name === file.name ? driveFile : null, archive: null, error: "This attachment is not beside a selected .txt export, so it was not included." });
        }
      }
    }

    const state = get();
    const session = currentSession();
    const stamps = readStamps(session?.subject);
    const cachedThreads = new Set(state.threads.map((thread) => thread.id));
    const savedFingerprints = new Set(
      Object.values(stamps).filter((stamp) => cachedThreads.has(stamp.threadId) && stamp.fingerprint).map((stamp) => stamp.fingerprint!),
    );
    const seenFingerprints = new Set<string>();
    const items: ImportPreviewItem[] = [];
    for (const file of usable) {
      const draft = previewByFile.get(file);
      if (!draft) continue;
      let duplicate = false;
      let replacing = false;
      if (draft.archive) {
        set({ importProgress: { current: completed, total, label: `Checking duplicate: ${file.name}` } });
        const fingerprint = await fingerprintFile(file);
        const stampMatch = driveFile && stamps[driveFile.id]?.modifiedTime === driveFile.modifiedTime;
        duplicate = savedFingerprints.has(fingerprint) || seenFingerprints.has(fingerprint) || !!stampMatch;
        replacing = state.threads.some((thread) => thread.id === draft.archive!.thread.id);
        draft.file = file;
        draft.archive.thread.skippedCount = Math.max(draft.archive.thread.skippedCount, 0);
        (draft as Omit<ImportPreviewItem, "duplicate" | "replacing"> & { fingerprint?: string }).fingerprint = fingerprint;
        seenFingerprints.add(fingerprint);
      }
      items.push({ ...draft, duplicate, replacing });
    }
    set({ importing: null, importProgress: null, importPreview: items });
  };

  const prepareDriveImport = async (file: DriveFile) => {
    const session = currentSession();
    if (!session || get().importing) return;
    set({ importing: `Downloading ${file.name} for preview…`, importProgress: { current: 0, total: 1, label: "Downloading from Google Drive" }, report: null });
    try {
      const downloaded = await downloadDriveFile(session.accessToken, file.id, file.name);
      set({ importing: `Previewing ${file.name}…`, importProgress: { current: 0, total: 1, label: "Parsing on this device" } });
      await prepareImport([downloaded], file);
    } catch (error) {
      set({ importing: null, importProgress: null, report: { ok: [], issues: [{ file: file.name, message: errorText(error), skipped: [] }] } });
    }
  };

  const confirmImportPreview = async () => {
    const preview = get().importPreview;
    const session = currentSession();
    if (!preview?.length || !session || get().importing) return;
    const ok: ImportReport["ok"] = [];
    const issues: ImportReport["issues"] = [];
    const stamps = readStamps(session.subject);
    const importable = preview.filter((item) => !!item.archive && !item.error);
    set({ importPreview: null, report: null, importing: "Saving confirmed exports…", importProgress: { current: 0, total: Math.max(importable.length, 1), label: "Starting import" } });
    let completed = 0;
    for (const item of preview) {
      if (!item.archive || item.error) {
        if (item.error) issues.push({ file: item.file.name, message: item.error, skipped: [] });
        continue;
      }
      const archive = item.archive;
      try {
        set({ importing: `${item.driveFile ? "Adding" : "Saving"} ${item.file.name}…`, importProgress: { current: completed, total: Math.max(importable.length, 1), label: `Saving ${item.file.name} to your Drive library` } });
        const driveFile = item.driveFile
          ? (await rememberDriveFile(session.accessToken, item.driveFile), item.driveFile)
          : await uploadChatFile(session.accessToken, item.file);
        const fingerprint = await fingerprintFile(item.file);
        if (!item.duplicate) {
          set({ importing: `Caching ${archive.thread.title} on this device…`, importProgress: { current: completed, total: Math.max(importable.length, 1), label: `Caching ${archive.messages.length} messages` } });
          const [result] = await mergeBuilt([{ file: item.file.name, archive }]);
          ok.push({ ...result, file: item.file.name });
        } else {
          ok.push({ file: item.file.name, title: archive.thread.title, messages: archive.messages.length, skipped: archive.thread.skippedCount, replaced: false, duplicate: true });
        }
        stamps[driveFile.id] = {
          threadId: archive.thread.id,
          modifiedTime: driveFile.modifiedTime,
          name: driveFile.name,
          fingerprint,
        };
      } catch (error) {
        issues.push({ file: item.file.name, message: errorText(error), skipped: [] });
      }
      completed += 1;
      writeStamps(stamps, session.subject);
      set({ importProgress: { current: completed, total: Math.max(importable.length, 1), label: `Processed ${item.file.name}` } });
    }
    set({ importing: null, importProgress: null, report: { ok, issues } });
  };

  const resetLocal = async () => {
    await clearDb();
    set({
      threads: [], messages: [], meta: null, ownerName: "You", openThreadId: null,
      highlightId: null, info: false, timeline: false, menu: false, listMenu: false, tab: "chats",
      settingsSection: null, search: "", searchFilters: { person: "", from: "", to: "", attachment: "all" },
      importProgress: null, importPreview: null, report: null,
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
    timeline: false,
    menu: false,
    listMenu: false,
    settingsSection: null,
    search: "",
    searchFilters: { person: "", from: "", to: "", attachment: "all" },
    importing: null,
    importProgress: null,
    importPreview: null,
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
      set({ importing: "Opening chats from your Drive…", report: null, importProgress: { current: 0, total: 1, label: "Reading your Drive library" } });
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
        set({ importProgress: { current: 0, total: Math.max(library.files.length, 1), label: "Checking Drive exports" } });
        for (let index = 0; index < library.files.length; index++) {
          const file = library.files[index];
          set({ importing: `Restoring ${index + 1} of ${library.files.length}: ${file.name}…`, importProgress: { current: index, total: Math.max(library.files.length, 1), label: `Checking ${file.name}` } });
          const previousStamp = stamps[file.id];
          const cached = previousStamp && get().threads.some((thread) => thread.id === previousStamp.threadId);
          if (cached && previousStamp.modifiedTime === file.modifiedTime) continue;
          try {
            set({ importProgress: { current: index, total: Math.max(library.files.length, 1), label: `Downloading ${file.name}` } });
            const downloaded = await downloadDriveFile(session.accessToken, file.id, file.name);
            set({ importProgress: { current: index, total: Math.max(library.files.length, 1), label: `Parsing ${file.name} on this device` } });
            const { built, issues: parseIssues } = await buildFiles([downloaded]);
            issues.push(...parseIssues);
            if (!built.length) continue;
            const report = await mergeBuilt(built, previousStamp ? [previousStamp.threadId] : []);
            ok.push(...report);
            const fingerprint = await fingerprintFile(downloaded);
            nextStamps[file.id] = { threadId: built[0].archive.thread.id, modifiedTime: file.modifiedTime, name: file.name, fingerprint };
          } catch (error) {
            issues.push({ file: file.name, message: errorText(error), skipped: [] });
          }
          set({ importProgress: { current: index + 1, total: Math.max(library.files.length, 1), label: `Finished ${file.name}` } });
        }
        writeStamps(nextStamps, session.subject);
        set({ report: ok.length || issues.length ? { ok, issues } : null, bootError: null });
      } catch (error) {
        const issue = { file: "Google Drive", message: errorText(error), skipped: [] };
        set({ report: { ok, issues: [...issues, issue] }, bootError: get().threads.length ? null : issue.message });
      } finally {
        set({ importing: null, importProgress: null, ready: true });
      }
    },

    publishFiles: async (files) => get().prepareImport(files),
    importFiles: async (files, _opts) => get().prepareImport(files),
    prepareImport,
    prepareDriveImport,
    cancelImportPreview: () => set({ importPreview: null }),
    confirmImportPreview,

    loadSample: async () => {
      if (get().importing || get().meta?.hasReal) return;
      set({ importing: "Preparing a sample chat…", importProgress: { current: 0, total: 1, label: "Preparing sample messages" }, report: null });
      try {
        const archives = await buildSample();
        const previousIds = get().threads.map((thread) => thread.id);
        const meta: Meta = { key: "root", hasReal: false, ownerName: "You" };
        await writeArchive({ threads: archives.map((item) => item.thread), messages: archives.flatMap((item) => item.messages), media: archives.flatMap((item) => item.media), meta, replaceIds: previousIds });
        const threads = sortThreads(archives.map((item) => item.thread));
        set({ importing: null, importProgress: null, threads, messages: sortMessages(archives.flatMap((item) => item.messages)), meta, ownerName: "You", openThreadId: window.innerWidth >= 768 ? threads[0]?.id || null : null, tab: "chats", report: null });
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
    setSearchFilters: (filters) => set({ searchFilters: { ...get().searchFilters, ...filters } }),
    openThread: (id, messageId) => set({ tab: "chats", openThreadId: id, highlightId: messageId || null, info: false, timeline: false, menu: false, listMenu: false, settingsSection: null }),
    closeThread: () => set({ openThreadId: null, highlightId: null, info: false, timeline: false, menu: false }),
    setInfo: (info) => set({ info, timeline: false, menu: false }),
    setTimeline: (timeline) => set({ timeline, info: timeline ? false : get().info, menu: false }),
    setMenu: (menu) => set({ menu }),
    setListMenu: (listMenu) => set({ listMenu }),
    setSettingsSection: (settingsSection) => set({ settingsSection }),
    setReport: (report) => set({ report }),
    setConfirm: (confirmClear) => set({ confirmClear }),
    clearHighlight: () => set({ highlightId: null }),
  };
});
