import { useMemo, useState, type ReactNode } from "react";
import { BarChart3, CalendarDays, MessageCircle, Paperclip, Users } from "lucide-react";
import { useVault } from "@/lib/chatvault/store";
import type { MediaRole, Message } from "@/lib/chatvault/types";

const MEDIA_LABELS: Record<MediaRole, string> = {
  photo: "Photos",
  video: "Videos",
  gif: "GIFs",
  sticker: "Stickers",
  voice: "Voice notes",
  audio: "Audio",
  document: "Documents",
};

function localDateKey(ts: number): string {
  const date = new Date(ts);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function countLabel(value: number): string {
  return value.toLocaleString();
}

export function Insights() {
  const messages = useVault((state) => state.messages);
  const threads = useVault((state) => state.threads);
  const years = useMemo(() => [...new Set(messages.map((message) => new Date(message.ts).getFullYear()))].sort((a, b) => b - a), [messages]);
  const [requestedYear, setRequestedYear] = useState<number | null>(null);
  const year = requestedYear !== null && years.includes(requestedYear) ? requestedYear : (years[0] ?? new Date().getFullYear());
  const recap = useMemo(() => {
    const selected = messages.filter((message) => new Date(message.ts).getFullYear() === year);
    const humanMessages = selected.filter((message) => !message.system);
    const monthCounts = Array<number>(12).fill(0);
    for (const message of humanMessages) monthCounts[new Date(message.ts).getMonth()] += 1;
    const monthly = monthCounts.map((count, month) => ({ month, count }));
    const dailyCounts = new Map<string, number>();
    const threadCounts = new Map<string, number>();
    const mediaCounts: Record<MediaRole, number> = { photo: 0, video: 0, gif: 0, sticker: 0, voice: 0, audio: 0, document: 0 };
    let missingAttachments = 0;
    for (const message of selected) {
      if (!message.system) {
        const date = localDateKey(message.ts);
        dailyCounts.set(date, (dailyCounts.get(date) || 0) + 1);
      }
      if (!message.system) threadCounts.set(message.threadId, (threadCounts.get(message.threadId) || 0) + 1);
      if (message.mediaRole) {
        mediaCounts[message.mediaRole] += 1;
        if (message.mediaName && !message.mediaId) missingAttachments += 1;
      }
    }
    const busiestDays = [...dailyCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 5);
    const threadById = new Map(threads.map((thread) => [thread.id, thread]));
    const busiestChats = [...threadCounts.entries()]
      .map(([id, count]) => ({ id, count, title: threadById.get(id)?.title || "Archived conversation" }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
    return {
      total: humanMessages.length,
      outgoing: humanMessages.filter((message) => message.outgoing).length,
      incoming: humanMessages.filter((message) => !message.outgoing).length,
      notices: selected.length - humanMessages.length,
      activeDays: dailyCounts.size,
      conversationCount: threadCounts.size,
      monthly,
      busiestDays,
      busiestChats,
      mediaCounts,
      attachmentTotal: Object.values(mediaCounts).reduce((sum, count) => sum + count, 0),
      missingAttachments,
    };
  }, [messages, threads, year]);
  const maxMonth = Math.max(1, ...recap.monthly.map((month) => month.count));
  const totalMonths = recap.monthly.filter((month) => month.count > 0).length;
  const monthName = (month: number) => new Date(year, month, 1).toLocaleDateString(undefined, { month: "short" });
  const dateLabel = (key: string) => new Date(`${key}T12:00:00`).toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" });

  return (
    <section className="cv-tab-page cv-insights" aria-label="Yearly archive recap">
      <header className="cv-header">
        <div className="cv-insights-title"><BarChart3 size={21} /><h1 className="cv-header-title">Yearly recap</h1></div>
        {years.length > 0 && <label className="cv-year-select"><span className="cv-sr-only">Choose recap year</span><select value={year} onChange={(event) => setRequestedYear(Number(event.target.value))}>{years.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>}
      </header>
      <div className="cv-scroll cv-insights-scroll">
        {years.length === 0 ? (
          <div className="cv-empty"><BarChart3 size={48} /><h2>No archive data yet</h2><p>Import a chat export to see a recap calculated on this device.</p></div>
        ) : (
          <div className="cv-insights-content">
            <div className="cv-insights-intro"><span className="cv-insights-kicker">Your archive, {year}</span><h2>A year in messages</h2><p>Counts come only from conversations and messages present in the exports cached in this browser.</p></div>
            <div className="cv-insights-metrics">
              <Metric icon={<MessageCircle size={18} />} value={countLabel(recap.total)} label="Messages" detail={`${countLabel(recap.incoming)} received · ${countLabel(recap.outgoing)} sent`} />
              <Metric icon={<CalendarDays size={18} />} value={countLabel(recap.activeDays)} label="Active days" detail={`${totalMonths} months with messages`} />
              <Metric icon={<Users size={18} />} value={countLabel(recap.conversationCount)} label="Conversations" detail={recap.notices ? `${countLabel(recap.notices)} exported system events excluded` : "With messages in this year"} />
              <Metric icon={<Paperclip size={18} />} value={countLabel(recap.attachmentTotal)} label="Attachments noted" detail={recap.missingAttachments ? `${countLabel(recap.missingAttachments)} missing from export` : "References found in the archive"} />
            </div>
            <section className="cv-insights-card" aria-labelledby="cv-monthly-title">
              <div className="cv-insights-card-heading"><div><h3 id="cv-monthly-title">Messages by month</h3><p>{countLabel(recap.total)} message entries across {totalMonths} active months</p></div></div>
              <div className="cv-month-chart" role="group" aria-label={`Monthly message counts for ${year}`}>
                {recap.monthly.map((item) => <div className="cv-month-column" role="img" aria-label={`${monthName(item.month)}: ${countLabel(item.count)} messages`} key={item.month} title={`${monthName(item.month)}: ${countLabel(item.count)} messages`}><span className="cv-month-count">{item.count ? countLabel(item.count) : ""}</span><div className="cv-month-track"><span className="cv-month-bar" style={{ height: `${Math.max(item.count ? 5 : 0, item.count / maxMonth * 100)}%` }} /></div><span className="cv-month-label">{monthName(item.month)}</span></div>)}
              </div>
            </section>
            <div className="cv-insights-columns">
              <section className="cv-insights-card" aria-labelledby="cv-days-title"><div className="cv-insights-card-heading"><div><h3 id="cv-days-title">Busiest days</h3><p>By messages in local calendar time</p></div></div>
                {recap.busiestDays.length ? <ol className="cv-recap-list">{recap.busiestDays.map(([date, count]) => <li key={date}><span>{dateLabel(date)}</span><b>{countLabel(count)}</b></li>)}</ol> : <p className="cv-recap-empty">No message days in this year.</p>}
              </section>
              <section className="cv-insights-card" aria-labelledby="cv-chat-title"><div className="cv-insights-card-heading"><div><h3 id="cv-chat-title">Most active conversations</h3><p>Ranked by included messages</p></div></div>
                {recap.busiestChats.length ? <ol className="cv-recap-list">{recap.busiestChats.map((chat) => <li key={chat.id}><span>{chat.title}</span><b>{countLabel(chat.count)}</b></li>)}</ol> : <p className="cv-recap-empty">No conversations in this year.</p>}
              </section>
            </div>
            <section className="cv-insights-card" aria-labelledby="cv-media-title"><div className="cv-insights-card-heading"><div><h3 id="cv-media-title">Attachment breakdown</h3><p>Types identified in the selected year</p></div><strong>{countLabel(recap.attachmentTotal)}</strong></div>
              <div className="cv-media-breakdown">{(Object.keys(MEDIA_LABELS) as MediaRole[]).filter((role) => recap.mediaCounts[role] > 0).map((role) => <div className="cv-media-stat" key={role}><span>{MEDIA_LABELS[role]}</span><b>{countLabel(recap.mediaCounts[role])}</b></div>)}{recap.attachmentTotal === 0 && <p className="cv-recap-empty">No attachment references found in this year.</p>}</div>
            </section>
            <p className="cv-insights-footnote">This recap describes only what was included in your exports. Missing chats, deleted messages, or omitted attachments can change these counts. Nothing is sent to a server.</p>
          </div>
        )}
      </div>
    </section>
  );
}

function Metric({ icon, value, label, detail }: { icon: ReactNode; value: string; label: string; detail: string }) {
  return <article className="cv-insight-metric"><span className="cv-insight-metric-icon">{icon}</span><b>{value}</b><strong>{label}</strong><small>{detail}</small></article>;
}
