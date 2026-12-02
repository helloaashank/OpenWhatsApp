import { useRef, useState } from "react";
import { useVault } from "@/lib/chatvault/store";
import { Mark } from "@/components/chatvault/bits";
import { ImportPreviewCard, ReportCard, StatusCard } from "@/components/chatvault/overlays";
import { DrivePicker } from "@/components/chatvault/drive-picker";
import { useGoogle } from "@/lib/chatvault/google-drive";

export function ImportScreen() {
  const bootError = useVault((s) => s.bootError);
  const importing = useVault((s) => s.importing);
  const report = useVault((s) => s.report);
  const hasReal = useVault((s) => !!s.meta?.hasReal);
  const publishFiles = useVault((s) => s.publishFiles);
  const loadSample = useVault((s) => s.loadSample);
  const hydrate = useVault((s) => s.hydrate);
  const session = useGoogle().session;
  const fileRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [driveOpen, setDriveOpen] = useState(false);

  if (bootError) {
    return (
      <main className="cv-import">
        <Mark />
        <h1>ChatVault</h1>
        <div className="cv-error">{bootError}</div>
        <button type="button" className="cv-btn primary" onClick={() => void hydrate()}>
          Try again
        </button>
      </main>
    );
  }

  return (
    <main
      className="cv-import"
      onDragOver={(event) => {
        if (!event.dataTransfer?.types?.includes("Files")) return;
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        const files = [...event.dataTransfer.files];
        if (files.length) void publishFiles(files);
      }}
    >
      <Mark />
      <h1>ChatVault</h1>
      <p>Read an exported WhatsApp chat on this device. Your original export stays in your Google Drive; messages are never uploaded to ChatVault.</p>
      <div className={over ? "cv-drop over" : "cv-drop"}>
        <strong>Preview an export before adding it</strong>
        <span className="cv-muted">Choose a .zip or .txt export from this device, or preview an existing Drive file. Confirm before it is added to your library.</span>
        <div className="cv-actions">
          <button type="button" className="cv-btn primary" onClick={() => fileRef.current?.click()}>
            Choose export
          </button>
          <button type="button" className="cv-btn" onClick={() => setDriveOpen(true)}>
            Choose from Drive
          </button>
        </div>
      </div>
      <p className="cv-muted cv-privacy-copy">Private by design: Google sign-in only. Chat content stays in this browser and the source file stays in your Drive. No analytics.</p>
      {!hasReal && (
        <button type="button" className="cv-btn" onClick={() => void loadSample()}>
          Try a sample chat
        </button>
      )}
      {report && <ReportCard />}
      <ImportPreviewCard />
      {importing && <StatusCard label={importing} />}
      <input
        ref={fileRef}
        type="file"
        hidden
        multiple
        accept=".zip,.txt,application/zip,text/plain"
        onChange={(event) => {
          const files = [...(event.target.files || [])];
          event.target.value = "";
          if (files.length) void publishFiles(files);
        }}
      />
      <DrivePicker open={driveOpen && !!session} onClose={() => setDriveOpen(false)} />
    </main>
  );
}
