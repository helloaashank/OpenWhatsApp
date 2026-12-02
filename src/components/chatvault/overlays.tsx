import { useVault } from "@/lib/chatvault/store";
import { formatBytes } from "@/lib/chatvault/format";

export function StatusCard({ label }: { label: string }) {
  const progress = useVault((state) => state.importProgress);
  return (
    <div className="cv-modal" role="status" aria-live="polite">
      <div className="cv-modal-card">
        <div className="cv-spinner" />
        <p>{label}</p>
        {progress && progress.total > 1 && (
          <div className="cv-import-progress">
            <progress max={progress.total} value={progress.current} aria-label={progress.label} />
            <small>{progress.current} of {progress.total} · {progress.label}</small>
          </div>
        )}
      </div>
    </div>
  );
}

export function ImportPreviewCard() {
  const preview = useVault((state) => state.importPreview);
  const cancel = useVault((state) => state.cancelImportPreview);
  const confirm = useVault((state) => state.confirmImportPreview);
  if (!preview?.length) return null;
  const valid = preview.filter((item) => item.archive && !item.error).length;
  return (
    <div className="cv-modal cv-preview-modal" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) cancel(); }}>
      <section className="cv-modal-card cv-preview-card" role="dialog" aria-modal="true" aria-labelledby="cv-preview-title">
        <header className="cv-preview-heading">
          <div><span className="cv-auth-kicker">Private preview</span><h2 id="cv-preview-title">Review before adding</h2></div>
          <button type="button" className="cv-icon-btn" aria-label="Cancel import" onClick={cancel}>×</button>
        </header>
        <p className="cv-preview-note">The selected export is parsed on this device. Nothing is saved to Drive until you confirm.</p>
        <div className="cv-preview-list">
          {preview.map((item, index) => {
            const archive = item.archive;
            const messages = archive?.messages || [];
            const media = messages.filter((message) => message.mediaRole);
            const from = messages.length ? new Date(Math.min(...messages.map((message) => message.ts))).toLocaleDateString() : "";
            const to = messages.length ? new Date(Math.max(...messages.map((message) => message.ts))).toLocaleDateString() : "";
            const status = item.duplicate
              ? "Identical file already in this archive"
              : item.replacing
                ? "Will update this conversation"
                : "New conversation";
            return (
              <article className="cv-preview-item" key={`${item.file.name}-${index}`}>
                <div className="cv-preview-item-top"><b>{archive?.thread.title || item.file.name}</b><span>{formatBytes(item.file.size)}</span></div>
                {archive ? (
                  <>
                    <p>{archive.messages.length.toLocaleString()} messages{from ? ` · ${from} – ${to}` : ""}</p>
                    <small>{media.length} attachments · {archive.media.length} files found in the export</small>
                    <span className={item.duplicate ? "cv-preview-status duplicate" : item.replacing ? "cv-preview-status update" : "cv-preview-status"}>{status}</span>
                    {item.driveFile && <small className="cv-preview-source">Already in Google Drive · original will not be copied</small>}
                  </>
                ) : <div className="cv-error cv-preview-error">{item.error || "No readable chat was found."}</div>}
              </article>
            );
          })}
        </div>
        <p className="cv-drive-privacy">Messages and media stay in this browser; confirmed source files remain in your Google Drive.</p>
        <div className="cv-modal-actions">
          <button type="button" className="cv-btn" onClick={cancel}>Cancel</button>
          <button type="button" className="cv-btn primary" onClick={() => void confirm()}>
            {valid ? `Confirm and add ${valid === 1 ? "export" : `${valid} exports`}` : "Show error report"}
          </button>
        </div>
      </section>
    </div>
  );
}

export function ReportCard() {
  const report = useVault((s) => s.report);
  const setReport = useVault((s) => s.setReport);
  if (!report) return null;
  return (
    <div className="cv-modal" role="dialog" aria-modal="true" aria-labelledby="import-report-title">
      <div className="cv-modal-card">
        <h2 id="import-report-title">{report.ok.length ? "Archive updated" : "Couldn’t read that export"}</h2>
        {report.ok.map((item) => (
          <p key={item.title}>
            {item.duplicate ? "Duplicate skipped" : item.replaced ? "Updated" : "Added"} {item.title} · {item.messages} message{item.messages === 1 ? "" : "s"}
            {item.skipped ? ` · ${item.skipped} skipped` : ""}
          </p>
        ))}
        {report.issues.map((issue) => (
          <div key={issue.file + issue.message} className="cv-error">
            <strong>{issue.file}</strong>
            <div>{issue.message}</div>
            {issue.skipped.length > 0 && (
              <ul className="cv-report-list">
                {issue.skipped.map((line, index) => (
                  <li key={index}>{line}</li>
                ))}
              </ul>
            )}
          </div>
        ))}
        <div className="cv-modal-actions">
          <button type="button" className="cv-btn primary" onClick={() => setReport(null)}>
            OK
          </button>
        </div>
      </div>
    </div>
  );
}

export function ConfirmClear() {
  const open = useVault((s) => s.confirmClear);
  const setConfirm = useVault((s) => s.setConfirm);
  const clearArchive = useVault((s) => s.clearArchive);
  if (!open) return null;
  return (
    <div className="cv-modal" role="dialog" aria-modal="true" aria-labelledby="clear-title">
      <div className="cv-modal-card">
        <h2 id="clear-title">Clear all chats?</h2>
        <p>This removes the archive from this device. Nothing is stored anywhere else.</p>
        <div className="cv-modal-actions">
          <button type="button" className="cv-btn" onClick={() => setConfirm(false)}>
            Cancel
          </button>
          <button type="button" className="cv-btn danger" onClick={() => void clearArchive()}>
            Clear
          </button>
        </div>
      </div>
    </div>
  );
}
