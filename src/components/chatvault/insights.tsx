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

type RecapPeriod = "year" | "month" | "week" | "day";

function localDateKey(ts: number): string {
  const date = new Date(ts);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function countLabel(value: number): string {
  return value.toLocaleString();
}

function boundsFor(period: RecapPeriod, anchor: string) {
  const selected = new Date(`${anchor}T12:00:00`);
  const start = new Date(selected.getFullYear(), selected.getMonth(), selected.getDate());
  if (period === "year") start.setMonth(0, 1);
  else if (period === "month") start.setDate(1);
  else if (period === "week") start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  const end = new Date(start);
  if (period === "year") end.setFullYear(end.getFullYear() + 1);
  else if (period === "month") end.setMonth(end.getMonth() + 1);
  else end.setDate(end.getDate() + (period === "week" ? 7 : 1));
  return { start, end, from: start.getTime(), until: end.getTime() };
}

function rangeLabel(period: RecapPeriod, start: Date, end: Date): string {
  if (period === "year") return String(start.getFullYear());
  if (period === "month") return start.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  if (period === "day") return start.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
  const lastDay = new Date(end);
  lastDay.setDate(lastDay.getDate() - 1);
  const first = start.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  const last = lastDay.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  return `${first} – ${last}`;
}

export function Insights() {
  const messages = useVault((state) => state.messages);
  const threads = useVault((state) => state.threads);
  const years = useMemo(() => [...new Set(messages.map((message) => new Date(message.ts).getFullYear()))].sort((a, b) => b - a), [messages]);
  const newestMessage = messages.reduce<Message | null>((latest, message) => !latest || message.ts > latest.ts ? message : latest, null);
  const defaultAnchor = newestMessage ? localDateKey(newestMessage.ts) : localDateKey(Date.now());
  const [period, setPeriod] = useState<RecapPeriod>("year");
  const [anchorDate, setAnchorDate] = useState("");
  const anchor = anchorDate || defaultAnchor;
  const bounds = boundsFor(period, anchor);
  const year = new Date(`${anchor}T12:00:00`).getFullYear();
  const periodRange = rangeLabel(period, bounds.start, bounds.end);
  const recap = useMemo(() => {
    const selected = messages.filter((message) => message.ts >= bounds.from && message.ts < bounds.until);
    const humanMessages = selected.filter((message) => !message.system);
    const bucketTotal = period === "year" ? 12 : period === "month" ? new Date(bounds.start.getFullYear(), bounds.start.getMonth() + 1, 0).getDate() : period === "week" ? 7 : 24;
    const bucketCounts = Array<number>(bucketTotal).fill(0);
    for (const message of humanMessages) {
      const date = new Date(message.ts);
      const bucket = period === "year" ? date.getMonth() : period === "month" ? date.getDate() - 1 : period === "week" ? (date.getDay() + 6) % 7 : date.getHours();
      bucketCounts[bucket] += 1;
    }
    const activity = bucketCounts.map((count, index) => ({ index, count }));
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
      activity,
      busiestDays,
      busiestChats,
      mediaCounts,
      attachmentTotal: Object.values(mediaCounts).reduce((sum, count) => sum + count, 0),
      missingAttachments,
    };
  }, [messages, threads, bounds.from, bounds.until, bounds.start, period]);
  const maxMonth = Math.max(1, ...recap.activity.map((bucket) => bucket.count));
  const activeBuckets = recap.activity.filter((bucket) => bucket.count > 0).length;
  const bucketLabel = (index: number) => {
    if (period === "year") return new Date(year, index, 1).toLocaleDateString(undefined, { month: "short" });
    if (period === "month") return String(index + 1);
    if (period === "week") { const date = new Date(bounds.start); date.setDate(date.getDate() + index); return date.toLocaleDateString(undefined, { weekday: "short" }); }
    return String(index).padStart(2, "0");
  };
  const activityTitle = period === "year" ? "Messages by month" : period === "month" ? "Messages by day" : period === "week" ? "Messages by weekday" : "Messages by hour";
  const activeBucketUnit = period === "year" ? "month" : period === "month" || period === "week" ? "day" : "hour";
  const activeBucketLabel = `${activeBuckets} ${activeBucketUnit}${activeBuckets === 1 ? "" : "s"}`;
  const activeDaysDetail = period === "month" ? "Within the selected month" : `${activeBucketLabel} with messages`;
  const dateLabel = (key: string) => new Date(`${key}T12:00:00`).toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" });

  return (
    <section className="cv-tab-page cv-insights" aria-label="Archive recap">
      <header className="cv-header">
        <div className="cv-insights-title"><BarChart3 size={21} /><h1 className="cv-header-title">Archive recap</h1></div>
      </header>
      <div className="cv-scroll cv-insights-scroll">
        {years.length === 0 ? (
          <div className="cv-empty"><BarChart3 size={48} /><h2>No archive data yet</h2><p>Import a chat export to see a recap calculated on this device.</p></div>
        ) : (
          <div className="cv-insights-content">
            <div className="cv-insights-content-heading">
              <div className="cv-insights-intro"><span className="cv-insights-kicker">Your archive · {periodRange}</span><h2>{period === "year" ? "A year in messages" : period === "month" ? "A month in messages" : period === "week" ? "A week in messages" : "A day in messages"}</h2><p>Counts come only from conversations and messages present in the exports cached in this browser.</p></div>
              <div className="cv-recap-controls">
                <div className="cv-recap-period" role="group" aria-label="Recap period">
                  {([ ["year", "Year"], ["month", "Month"], ["week", "Week"], ["day", "Day"] ] as const).map(([value, label]) => <button key={value} type="button" aria-pressed={period === value} className={period === value ? "active" : ""} onClick={() => setPeriod(value)}>{label}</button>)}
                </div>
                <label className="cv-recap-date-control"><span>{period === "year" ? "Year" : period === "month" ? "Month" : period === "week" ? "Week containing" : "Day"}</span>
                  {period === "year" ? <select value={year} onChange={(event) => setAnchorDate(`${event.target.value}-01-01`)} aria-label="Choose recap year">{years.map((item) => <option key={item} value={item}>{item}</option>)}</select> :
                    <input type={period === "month" ? "month" : "date"} value={period === "month" ? anchor.slice(0, 7) : anchor} onChange={(event) => { if (event.target.value) setAnchorDate(period === "month" ? `${event.target.value}-01` : event.target.value); }} aria-label={period === "month" ? "Choose recap month" : period === "week" ? "Choose a date in recap week" : "Choose recap day"} />}
                </label>
              </div>
            </div>
            <div className="cv-insights-metrics">
              <Metric icon={<MessageCircle size={18} />} value={countLabel(recap.total)} label="Messages" detail={`${countLabel(recap.incoming)} received · ${countLabel(recap.outgoing)} sent`} />
              <Metric icon={<CalendarDays size={18} />} value={countLabel(recap.activeDays)} label="Active days" detail={activeDaysDetail} />
              <Metric icon={<Users size={18} />} value={countLabel(recap.conversationCount)} label="Conversations" detail={recap.notices ? `${countLabel(recap.notices)} exported system events excluded` : "With messages in this period"} />
              <Metric icon={<Paperclip size={18} />} value={countLabel(recap.attachmentTotal)} label="Attachments noted" detail={recap.missingAttachments ? `${countLabel(recap.missingAttachments)} missing from export` : "References found in the archive"} />
            </div>
            <section className="cv-insights-card" aria-labelledby="cv-monthly-title">
              <div className="cv-insights-card-heading"><div><h3 id="cv-monthly-title">{activityTitle}</h3><p>{countLabel(recap.total)} messages · {activeBucketLabel} with messages</p></div></div>
              <div className={`cv-month-chart-wrap ${period === "day" ? "hourly" : ""}`}><div className="cv-month-chart" role="group" aria-label={`${activityTitle} for ${periodRange}`} style={{ gridTemplateColumns: `repeat(${recap.activity.length}, minmax(0, 1fr))`, minWidth: recap.activity.length > 18 ? `${recap.activity.length * 24}px` : "100%" }}>
                {recap.activity.map((item) => <div className="cv-month-column" role="img" aria-label={`${bucketLabel(item.index)}: ${countLabel(item.count)} messages`} key={item.index} title={`${bucketLabel(item.index)}: ${countLabel(item.count)} messages`}><span className="cv-month-count">{item.count ? countLabel(item.count) : ""}</span><div className="cv-month-track"><span className="cv-month-bar" style={{ height: `${Math.max(item.count ? 5 : 0, item.count / maxMonth * 100)}%` }} /></div><span className="cv-month-label">{bucketLabel(item.index)}</span></div>)}
              </div></div>
            </section>
            <div className="cv-insights-columns">
              <section className="cv-insights-card" aria-labelledby="cv-days-title"><div className="cv-insights-card-heading"><div><h3 id="cv-days-title">Busiest days</h3><p>By messages in local calendar time</p></div></div>
                {recap.busiestDays.length ? <ol className="cv-recap-list">{recap.busiestDays.map(([date, count]) => <li key={date}><span>{dateLabel(date)}</span><b>{countLabel(count)}</b></li>)}</ol> : <p className="cv-recap-empty">No message days in this period.</p>}
              </section>
              <section className="cv-insights-card" aria-labelledby="cv-chat-title"><div className="cv-insights-card-heading"><div><h3 id="cv-chat-title">Most active conversations</h3><p>Ranked by included messages</p></div></div>
                {recap.busiestChats.length ? <ol className="cv-recap-list">{recap.busiestChats.map((chat) => <li key={chat.id}><span>{chat.title}</span><b>{countLabel(chat.count)}</b></li>)}</ol> : <p className="cv-recap-empty">No conversations in this period.</p>}
              </section>
            </div>
            <section className="cv-insights-card" aria-labelledby="cv-media-title"><div className="cv-insights-card-heading"><div><h3 id="cv-media-title">Attachment breakdown</h3><p>Types identified in the selected period</p></div><strong>{countLabel(recap.attachmentTotal)}</strong></div>
              <div className="cv-media-breakdown">{(Object.keys(MEDIA_LABELS) as MediaRole[]).filter((role) => recap.mediaCounts[role] > 0).map((role) => <div className="cv-media-stat" key={role}><span>{MEDIA_LABELS[role]}</span><b>{countLabel(recap.mediaCounts[role])}</b></div>)}{recap.attachmentTotal === 0 && <p className="cv-recap-empty">No attachment references found in this period.</p>}</div>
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
