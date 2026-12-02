import { useMemo, useState } from "react";
import { Download, Printer, X } from "lucide-react";
import type { Message, Thread } from "@/lib/chatvault/types";

const esc = (value: string) => value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function redact(value: string, names: string[]) {
  let result = value;
  for (const name of [...names].sort((a, b) => b.length - a.length)) {
    if (name.trim()) result = result.replace(new RegExp(escapeRegExp(name), "gi"), "[redacted]");
  }
  return result;
}

export function ExportDialog({ thread, messages, onClose }: { thread: Thread; messages: Message[]; onClose: () => void }) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [redactPeople, setRedactPeople] = useState(false);
  const [redactContacts, setRedactContacts] = useState(false);
  const filtered = useMemo(() => messages.filter((m) => (!from || m.ts >= new Date(`${from}T00:00:00`).getTime()) && (!to || m.ts <= new Date(`${to}T23:59:59.999`).getTime())), [messages, from, to]);
  const documentHtml = () => {
    const names = [...new Set([thread.title, ...thread.participants, ...messages.map((m) => m.sender).filter((n): n is string => !!n)])];
    const title = redactPeople ? "Private conversation" : thread.title;
    const rows = filtered.map((m) => {
      let sender = m.sender || (m.outgoing ? thread.ownerName : thread.title);
      let body = m.text || m.mediaName || (m.mediaRole ? `[${m.mediaRole}]` : "");
      if (redactPeople) { sender = redact(sender, names); body = redact(body, names); }
      if (redactContacts) {
        const contacts = (value: string) => value.replace(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g, "[redacted email]").replace(/(?:\+?\d[\d ().-]{6,}\d)/g, "[redacted phone]");
        sender = contacts(sender); body = contacts(body);
      }
      const date = new Date(m.ts).toLocaleString();
      return `<article class="${m.outgoing ? "out" : "in"}"><small>${esc(sender)} · ${esc(date)}</small><p>${esc(body)}</p></article>`;
    }).join("\n");
    return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(title)} — ChatVault export</title><style>body{margin:0 auto;padding:32px 18px;max-width:800px;background:#efeae2;color:#111b21;font:15px/1.5 system-ui,sans-serif}header{margin-bottom:24px;border-bottom:1px solid #ccc}article{white-space:pre-wrap;overflow-wrap:anywhere;max-width:78%;margin:9px 0;padding:8px 12px;border-radius:9px;background:white;box-shadow:0 1px 1px #0002}article.out{margin-left:auto;background:#d9fdd3}small{color:#667781}p{margin:4px 0 0}.notice{font-size:12px;color:#667781}@media print{body{background:white;padding:0}article{break-inside:avoid}}</style><header><h1>${esc(title)}</h1><p>${filtered.length} messages${from || to ? ` · ${esc(from || "Beginning")} to ${esc(to || "Present")}` : ""}</p><p class="notice">Generated privately in this browser by ChatVault. Attachments are not embedded.</p></header>${rows}</html>`;
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([documentHtml()], { type: "text/html;charset=utf-8" }));
    const safeName = redactPeople ? "private-conversation" : thread.title.replace(/[^\p{L}\p{N}-]+/gu, "-").slice(0, 48) || "conversation";
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = `chatvault-${safeName}.html`; anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const print = () => {
    const popup = window.open("", "_blank");
    if (!popup) { window.alert("Allow pop-ups to open the print-ready export."); return; }
    popup.opener = null;
    popup.document.open(); popup.document.write(documentHtml()); popup.document.close();
    popup.onload = () => { popup.focus(); popup.print(); };
  };
  return <div className="cv-modal" role="dialog" aria-modal="true" aria-labelledby="cv-export-title">
    <div className="cv-modal-card cv-export-card">
      <div className="cv-export-heading"><h2 id="cv-export-title">Export conversation</h2><button type="button" className="cv-icon-btn" aria-label="Close" onClick={onClose}><X size={20} /></button></div>
      <p>Choose an optional date range. The export is rendered in this browser and never uploaded.</p>
      <div className="cv-export-dates"><label>From<input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} /></label><label>To<input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} /></label></div>
      <label className="cv-export-check"><input type="checkbox" checked={redactPeople} onChange={(e) => setRedactPeople(e.target.checked)} /> Redact participant names</label>
      <label className="cv-export-check"><input type="checkbox" checked={redactContacts} onChange={(e) => setRedactContacts(e.target.checked)} /> Redact detected email addresses and phone numbers</label>
      <p className="cv-export-count">{filtered.length.toLocaleString()} messages · attachments not embedded</p>
      <div className="cv-modal-actions"><button type="button" className="cv-btn" onClick={onClose}>Cancel</button><button type="button" className="cv-btn" onClick={print}><Printer size={16} /> Print / save PDF</button><button type="button" className="cv-btn primary" onClick={download}><Download size={16} /> Download HTML</button></div>
    </div>
  </div>;
}
