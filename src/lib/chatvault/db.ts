import type { MediaRec, Message, Meta, Thread } from "@/lib/chatvault/types";
import { currentSession } from "@/lib/chatvault/google-drive";

const DB_VERSION = 1;

const dbPromises = new Map<string, Promise<IDBDatabase>>();

function request<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("Storage request failed."));
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error || new Error("Storage transaction aborted."));
    tx.onerror = () => reject(tx.error || new Error("Storage transaction failed."));
  });
}

export function openDb(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("This browser can’t store an archive on the device."));
  }
  const account = currentSession()?.subject || "local";
  const existing = dbPromises.get(account);
  if (existing) return existing;
  const dbp = new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open(`chatvault:${account}`, DB_VERSION);
      open.onupgradeneeded = () => {
        const db = open.result;
        if (!db.objectStoreNames.contains("threads")) db.createObjectStore("threads", { keyPath: "id" });
        if (!db.objectStoreNames.contains("messages")) {
          const store = db.createObjectStore("messages", { keyPath: "id" });
          store.createIndex("threadId", "threadId", { unique: false });
        }
        if (!db.objectStoreNames.contains("media")) {
          const store = db.createObjectStore("media", { keyPath: "id" });
          store.createIndex("threadId", "threadId", { unique: false });
        }
        if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta", { keyPath: "key" });
      };
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error || new Error("Couldn’t open storage."));
      open.onblocked = () => reject(new Error("Storage is busy in another tab."));
    });
  dbp.catch(() => { dbPromises.delete(account); });
  dbPromises.set(account, dbp);
  return dbp;
}

export async function loadAll(): Promise<{ threads: Thread[]; messages: Message[]; meta: Meta | null }> {
  const db = await openDb();
  const tx = db.transaction(["threads", "messages", "meta"], "readonly");
  const threadsP = request<Thread[]>(tx.objectStore("threads").getAll());
  const messagesP = request<Message[]>(tx.objectStore("messages").getAll());
  const metaP = request<Meta | undefined>(tx.objectStore("meta").get("root"));
  const [threads, messages, meta] = await Promise.all([threadsP, messagesP, metaP]);
  await txDone(tx);
  return { threads, messages, meta: meta ?? null };
}

export async function getMedia(id: string): Promise<MediaRec | null> {
  const db = await openDb();
  const tx = db.transaction("media", "readonly");
  const rec = await request<MediaRec | undefined>(tx.objectStore("media").get(id));
  return rec ?? null;
}

async function keysFor(threadId: string): Promise<{ messages: IDBValidKey[]; media: IDBValidKey[] }> {
  const db = await openDb();
  const tx = db.transaction(["messages", "media"], "readonly");
  const messages = await request<IDBValidKey[]>(
    tx.objectStore("messages").index("threadId").getAllKeys(threadId),
  );
  const media = await request<IDBValidKey[]>(tx.objectStore("media").index("threadId").getAllKeys(threadId));
  await txDone(tx);
  return { messages, media };
}

export async function deleteThreadData(threadId: string): Promise<void> {
  const keys = await keysFor(threadId);
  const db = await openDb();
  const tx = db.transaction(["threads", "messages", "media"], "readwrite");
  tx.objectStore("threads").delete(threadId);
  for (const key of keys.messages) tx.objectStore("messages").delete(key);
  for (const key of keys.media) tx.objectStore("media").delete(key);
  await txDone(tx);
}

export async function writeArchive(input: {
  threads: Thread[];
  messages: Message[];
  media: MediaRec[];
  meta: Meta;
  replaceIds: string[];
}): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(["threads", "messages", "media", "meta"], "readwrite");
  const threads = tx.objectStore("threads");
  const messages = tx.objectStore("messages");
  const mediaStore = tx.objectStore("media");
  for (const id of input.replaceIds) {
    threads.delete(id);
    for (const [store, indexName] of [[messages, "threadId"], [mediaStore, "threadId"]] as const) {
      const cursorRequest = store.index(indexName).openCursor(IDBKeyRange.only(id));
      cursorRequest.onsuccess = () => {
        const cursor = cursorRequest.result;
        if (!cursor) return;
        cursor.delete();
        cursor.continue();
      };
    }
  }
  for (const thread of input.threads) threads.put(thread);
  for (const message of input.messages) messages.put(message);
  for (const media of input.media) mediaStore.put(media);
  tx.objectStore("meta").put(input.meta);
  await txDone(tx);
}

export async function clearDb(): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(["threads", "messages", "media", "meta"], "readwrite");
  tx.objectStore("threads").clear();
  tx.objectStore("messages").clear();
  tx.objectStore("media").clear();
  tx.objectStore("meta").clear();
  await txDone(tx);
}
