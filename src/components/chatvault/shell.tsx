import { useEffect, useState } from "react";
import { BarChart3, CircleDashed, MessageSquare, Phone, Settings as SettingsIcon, Users } from "lucide-react";
import { ChatList } from "@/components/chatvault/chat-list";
import { Mark } from "@/components/chatvault/bits";
import { ImportScreen } from "@/components/chatvault/import-screen";
import { Onboarding } from "@/components/chatvault/onboarding";
import { ConfirmClear, ImportPreviewCard, ReportCard, StatusCard } from "@/components/chatvault/overlays";
import { Calls, Communities, InfoPanel, TimelinePanel, Updates } from "@/components/chatvault/panels";
import { Insights } from "@/components/chatvault/insights";
import { Settings } from "@/components/chatvault/settings";
import { EmptyThread, Thread } from "@/components/chatvault/thread";
import { filesFromTransfer } from "@/lib/chatvault/ingest";
import { useVault } from "@/lib/chatvault/store";
import type { Tab } from "@/lib/chatvault/types";

export function Splash({ label }: { label: string }) {
  return (
    <main className="cv-splash">
      <Mark size={64} />
      <div className="cv-header-title">ChatVault</div>
      <p className="cv-muted">{label}</p>
    </main>
  );
}

const TABS: Array<{ id: Tab; label: string; icon: typeof MessageSquare }> = [
  { id: "chats", label: "Chats", icon: MessageSquare },
  { id: "updates", label: "Updates", icon: CircleDashed },
  { id: "communities", label: "Communities", icon: Users },
  { id: "calls", label: "Calls", icon: Phone },
  { id: "insights", label: "Insights", icon: BarChart3 },
];

const INTRO_KEY = "chatvault-intro";

export function App({
  devSamplePreview = false,
  devPreviewTheme,
  devPreviewOpenThread = false,
}: {
  devSamplePreview?: boolean;
  devPreviewTheme?: "light" | "dark";
  devPreviewOpenThread?: boolean;
}) {
  const ready = useVault((s) => s.ready);
  const threads = useVault((s) => s.threads.length);
  const tab = useVault((s) => s.tab);
  const openThreadId = useVault((s) => s.openThreadId);
  const settingsSection = useVault((s) => s.settingsSection);
  const importing = useVault((s) => s.importing);
  const hydrate = useVault((s) => s.hydrate);
  const setTab = useVault((s) => s.setTab);
  const publishFiles = useVault((s) => s.publishFiles);
  const theme = useVault((s) => s.theme);
  const [drag, setDrag] = useState(false);
  const [intro, setIntro] = useState<boolean | null>(null);

  useEffect(() => {
    if (!devSamplePreview) {
      void hydrate();
      return;
    }
    if (devPreviewTheme) useVault.getState().setTheme(devPreviewTheme);
    void hydrate({ syncDrive: false }).then(async () => {
      let state = useVault.getState();
      const sampleThreads = state.threads.filter((thread) => thread.isSample);
      const sampleComplete = sampleThreads.length > 0 && sampleThreads.every(
        (thread) => state.messages.filter((message) => message.threadId === thread.id).length === thread.messageCount,
      );
      const sampleOnly = state.threads.every((thread) => thread.isSample);
      if (!state.meta?.hasReal && !sampleComplete && sampleOnly) {
        if (state.threads.length) await state.clearLocalArchive();
        await useVault.getState().loadSample();
        state = useVault.getState();
      }
      if (devPreviewOpenThread && state.threads[0]) state.openThread(state.threads[0].id);
    });
  }, [hydrate, devSamplePreview, devPreviewTheme, devPreviewOpenThread]);

  useEffect(() => {
    if (devSamplePreview) {
      setIntro(false);
      return;
    }
    try {
      setIntro(localStorage.getItem(INTRO_KEY) !== "1");
    } catch {
      setIntro(false);
    }
  }, [devSamplePreview]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const mode = useVault.getState().theme;
      const resolved = mode === "system" ? (mq.matches ? "dark" : "light") : mode;
      document.documentElement.dataset.theme = resolved;
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", resolved === "dark" ? "#0B141A" : "#FFFFFF");
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [theme]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      const state = useVault.getState();
      if (state.confirmClear) state.setConfirm(false);
      else if (state.importPreview) state.cancelImportPreview();
      else if (state.report) state.setReport(null);
      else if (state.menu) state.setMenu(false);
      else if (state.listMenu) state.setListMenu(false);
      else if (state.timeline) state.setTimeline(false);
      else if (state.info) state.setInfo(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!ready || intro === null) return <Splash label="Opening archive…" />;
  if (intro) {
    return (
      <Onboarding
        onDone={() => {
          try {
            localStorage.setItem(INTRO_KEY, "1");
          } catch {
            /* ignore */
          }
          setIntro(false);
        }}
      />
    );
  }
  if (!threads) return <ImportScreen />;

  const threadOpen = tab === "chats" && !!openThreadId;
  const sub = tab === "settings" && !!settingsSection;

  return (
    <div
      className={threadOpen ? "cv-app is-thread" : sub ? "cv-app is-sub" : "cv-app"}
      onDragEnter={(event) => {
        if (event.dataTransfer?.types?.includes("Files")) {
          event.preventDefault();
          setDrag(true);
        }
      }}
      onDragOver={(event) => {
        if (event.dataTransfer?.types?.includes("Files")) {
          event.preventDefault();
          setDrag(true);
        }
      }}
      onDragLeave={(event) => {
        if (event.currentTarget === event.target) setDrag(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        setDrag(false);
        void filesFromTransfer(event.dataTransfer).then((files) => {
          if (files.length) void publishFiles(files);
        });
      }}
    >
      <nav className="cv-rail" aria-label="Primary">
        <div className="cv-rail-brand" title="ChatVault"><Mark size={32} /></div>
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={tab === item.id ? "cv-rail-btn active" : "cv-rail-btn"}
            aria-label={item.label}
            title={item.label}
            aria-current={tab === item.id ? "page" : undefined}
            onClick={() => setTab(item.id)}
          >
            <item.icon size={22} />
          </button>
        ))}
        <div className="cv-rail-spacer" />
        <button
          type="button"
          className={tab === "settings" ? "cv-rail-btn active" : "cv-rail-btn"}
          aria-label="Settings"
          title="Settings"
          aria-current={tab === "settings" ? "page" : undefined}
          onClick={() => setTab("settings")}
        >
          <SettingsIcon size={22} />
        </button>
      </nav>
      {tab === "chats" && (
        <>
          <div className="cv-list-col">
            <ChatList />
          </div>
          <div className="cv-main">
            {openThreadId ? <Thread /> : <EmptyThread />}
            <InfoPanel />
            <TimelinePanel />
          </div>
        </>
      )}
      {tab === "updates" && <Updates />}
      {tab === "communities" && <Communities />}
      {tab === "calls" && <Calls />}
      {tab === "insights" && <Insights />}
      {tab === "settings" && <Settings />}
      <nav className="cv-bottom-nav" aria-label="Primary">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={tab === item.id ? "cv-bottom-btn active" : "cv-bottom-btn"}
            aria-current={tab === item.id ? "page" : undefined}
            onClick={() => setTab(item.id)}
          >
            <item.icon size={22} />
            {item.label}
          </button>
        ))}
      </nav>
      {drag && <div className="cv-drop-hint">Drop the export to add it</div>}
      {importing && <StatusCard label={importing} />}
      <ReportCard />
      <ImportPreviewCard />
      <ConfirmClear />
    </div>
  );
}
