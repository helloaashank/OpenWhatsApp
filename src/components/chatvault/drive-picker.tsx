import { useEffect, useState } from "react";
import { FileArchive, FileText, LoaderCircle, X } from "lucide-react";
import { formatBytes } from "@/lib/chatvault/format";
import { rememberDriveFile, searchDriveExports, useGoogle, type DriveFile } from "@/lib/chatvault/google-drive";
import { useVault } from "@/lib/chatvault/store";

export function DrivePicker({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { session } = useGoogle();
  const syncDrive = useVault((state) => state.syncDrive);
  const [files, setFiles] = useState<DriveFile[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open || !session) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    void searchDriveExports(session.accessToken)
      .then((results) => { if (!cancelled) setFiles(results); })
      .catch((reason) => { if (!cancelled) setError(reason instanceof Error ? reason.message : "Couldn’t list Drive files."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [open, session]);

  if (!open) return null;

  const choose = async (file: DriveFile) => {
    if (!session || busyId) return;
    setBusyId(file.id);
    setError("");
    try {
      await rememberDriveFile(session.accessToken, file);
      await syncDrive();
      onClose();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Couldn’t open that Drive export.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="cv-modal cv-drive-modal" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="cv-modal-card cv-drive-card" role="dialog" aria-modal="true" aria-labelledby="cv-drive-title">
        <header className="cv-drive-heading">
          <div><span className="cv-auth-kicker">Your Google Drive</span><h2 id="cv-drive-title">Choose an export</h2></div>
          <button type="button" className="cv-icon-btn" aria-label="Close" onClick={onClose}><X size={20} /></button>
        </header>
        <p className="cv-drive-note">Select a .zip or .txt export. ChatVault adds its file ID to your private Drive library manifest; the source file is not copied or moved.</p>
        {error && <p className="cv-auth-error" role="alert">{error}</p>}
        <div className="cv-drive-files" aria-live="polite">
          {loading && <div className="cv-drive-state"><LoaderCircle className="cv-spinner-icon" size={20} /> Looking in Drive…</div>}
          {!loading && !files.length && !error && <div className="cv-drive-state">No .zip or .txt exports found in this Google Drive.</div>}
          {files.map((file) => {
            const isText = file.name.toLowerCase().endsWith(".txt");
            const Icon = isText ? FileText : FileArchive;
            return (
              <button key={file.id} type="button" className="cv-drive-file" disabled={!!busyId} onClick={() => void choose(file)}>
                {busyId === file.id ? <LoaderCircle className="cv-spinner-icon" size={20} /> : <Icon size={20} />}
                <span className="cv-drive-file-copy"><b>{file.name}</b><small>{formatBytes(file.size)}{file.modifiedTime ? ` · ${new Date(file.modifiedTime).toLocaleDateString()}` : ""}</small></span>
              </button>
            );
          })}
        </div>
        <p className="cv-drive-privacy">Messages and media are parsed on this device only.</p>
      </section>
    </div>
  );
}
