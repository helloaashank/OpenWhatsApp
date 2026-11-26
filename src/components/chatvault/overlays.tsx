import { useVault } from "@/lib/chatvault/store";

export function StatusCard({ label }: { label: string }) {
  return (
    <div className="cv-modal" role="status" aria-live="polite">
      <div className="cv-modal-card">
        <div className="cv-spinner" />
        <p>{label}</p>
      </div>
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
            {item.replaced ? "Updated" : "Added"} {item.title} · {item.messages} message{item.messages === 1 ? "" : "s"}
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
