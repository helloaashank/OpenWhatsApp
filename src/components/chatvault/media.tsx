import { useEffect, useRef, useState } from "react";
import { FileText, Pause, Play } from "lucide-react";
import { getMedia } from "@/lib/chatvault/db";
import { formatBubbleTime, formatBytes, formatDuration } from "@/lib/chatvault/format";
import type { Message } from "@/lib/chatvault/types";

type MediaState = { url: string | null; mime: string; name: string; bytes: number; missing: boolean };

function playbackBlob(rec: { blob: Blob; mime: string; name: string }): { blob: Blob; mime: string } {
  const ext = rec.name.split(".").pop()?.toLowerCase() || "";
  if ((ext === "opus" || ext === "ogg") && !/ogg/i.test(rec.mime)) {
    return { blob: new Blob([rec.blob], { type: "audio/ogg" }), mime: "audio/ogg" };
  }
  return { blob: rec.blob, mime: rec.mime || "application/octet-stream" };
}

export function useMediaUrl(id: string | null): MediaState {
  const [state, setState] = useState<MediaState>({ url: null, mime: "", name: "", bytes: 0, missing: false });
  useEffect(() => {
    if (!id) return;
    let alive = true;
    let url: string | null = null;
    void getMedia(id)
      .then((rec) => {
        if (!alive) return;
        if (!rec) {
          setState({ url: null, mime: "", name: "", bytes: 0, missing: true });
          return;
        }
        const play = playbackBlob(rec);
        const next = URL.createObjectURL(play.blob);
        if (!alive) {
          URL.revokeObjectURL(next);
          return;
        }
        url = next;
        setState({ url: next, mime: play.mime, name: rec.name, bytes: rec.bytes, missing: false });
      })
      .catch(() => {
        if (alive) setState({ url: null, mime: "", name: "", bytes: 0, missing: true });
      });
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id]);
  return state;
}

export function BubbleMedia({
  message,
  onOpen,
  onLayout,
}: {
  message: Message;
  onOpen: (url: string, mime: string) => void;
  onLayout: () => void;
}) {
  if (!message.mediaId) return null;
  return <DeferredBubbleMedia message={message} onOpen={onOpen} onLayout={onLayout} />;
}

function DeferredBubbleMedia({
  message,
  onOpen,
  onLayout,
}: {
  message: Message;
  onOpen: (url: string, mime: string) => void;
  onLayout: () => void;
}) {
  const placeholder = useRef<HTMLDivElement>(null);
  const [nearViewport, setNearViewport] = useState(false);
  useEffect(() => {
    const element = placeholder.current;
    if (!element) return;
    if (typeof IntersectionObserver === "undefined") {
      setNearViewport(true);
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setNearViewport(true);
        observer.disconnect();
      }
    }, { rootMargin: "300px 0px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const media = useMediaUrl(nearViewport ? message.mediaId : null);
  if (!nearViewport || (!media.url && !media.missing)) {
    return <div ref={placeholder} className={`cv-media-deferred ${message.mediaRole || ""}`} aria-hidden="true" />;
  }
  if (media.missing) return <div className="cv-doc">This file isn’t in the export.</div>;
  if (!media.url) return <div className="cv-media-deferred" aria-hidden />;
  if (message.mediaRole === "voice" || message.mediaRole === "audio") {
    return <VoiceNote url={media.url} name={media.name} showName={message.mediaRole === "audio"} />;
  }
  if (message.mediaRole === "sticker") {
    return <img src={media.url} alt={media.name || "Sticker"} loading="lazy" onLoad={onLayout} onError={onLayout} />;
  }
  if (message.mediaRole === "video") {
    return (
      <div className="cv-media">
        <video
          src={media.url}
          controls
          playsInline
          preload="metadata"
          onLoadedMetadata={onLayout}
          onLoadedData={onLayout}
          onError={onLayout}
        />
      </div>
    );
  }
  if (message.mediaRole === "document") {
    return (
      <a className="cv-doc" href={media.url} download={media.name} target="_blank" rel="noreferrer">
        <FileText />
        <span>
          <span className="cv-doc-name">{media.name}</span>
          <span className="cv-dead-sub">{formatBytes(media.bytes)}</span>
        </span>
      </a>
    );
  }
  const time = formatBubbleTime(message.ts);
  return (
    <button type="button" className="cv-media" onClick={() => media.url && onOpen(media.url, media.mime)} aria-label="View photo">
      <img src={media.url} alt={message.text || media.name || "Photo"} loading="lazy" onLoad={onLayout} onError={onLayout} />
      {!message.text && (
        <span className="cv-media-time">
          {time}
          {message.outgoing && <Ticks />}
        </span>
      )}
    </button>
  );
}

function Ticks() {
  return (
    <svg className="cv-ticks" viewBox="0 0 16 15" aria-hidden>
      <path
        fill="currentColor"
        d="M15.01 3.316l-.478-.372a.365.365 0 0 0-.51.063L8.666 9.88a.32.32 0 0 1-.484.032l-.358-.325a.32.32 0 0 0-.484.032l-.378.48a.418.418 0 0 0 .036.541l1.32 1.266c.143.14.361.125.484-.033l6.272-8.048a.366.366 0 0 0-.064-.51zm-4.1 0l-.478-.372a.365.365 0 0 0-.51.063L4.566 9.88a.32.32 0 0 1-.484.032L1.892 7.77a.366.366 0 0 0-.516.005l-.423.433a.364.364 0 0 0 .006.514l3.255 3.185c.143.14.361.125.484-.033l6.272-8.048a.365.365 0 0 0-.063-.51z"
      />
    </svg>
  );
}

function VoiceNote({ url, name, showName }: { url: string; name: string; showName: boolean }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [time, setTime] = useState(0);
  const [broken, setBroken] = useState(false);
  const rememberDuration = () => {
    const next = ref.current?.duration ?? 0;
    if (Number.isFinite(next) && next > 0) setDuration(next);
  };
  return (
    <div className="cv-voice">
      <button
        type="button"
        className="cv-play"
        aria-label={playing ? "Pause voice note" : "Play voice note"}
        onClick={() => {
          const audio = ref.current;
          if (!audio || broken) return;
          if (audio.paused) void audio.play().catch(() => setBroken(true));
          else audio.pause();
        }}
      >
        {playing ? <Pause size={18} /> : <Play size={18} />}
      </button>
      <input
        className="cv-scrub"
        type="range"
        min={0}
        max={duration || 0}
        step={0.01}
        value={duration ? Math.min(time, duration) : 0}
        aria-label="Seek voice note"
        onChange={(event) => {
          const next = Number(event.target.value);
          if (!Number.isFinite(next)) return;
          if (ref.current && Number.isFinite(ref.current.duration)) ref.current.currentTime = next;
          setTime(next);
        }}
      />
      <span className="cv-voice-dur">
        {broken ? (
          <>
            Can’t play this file · <a className="cv-audio-download" href={url} download={name || "voice-note.opus"}>Download file</a>
          </>
        ) : (
          <>{showName && name ? `${name} · ` : ""}{formatDuration(playing || time > 0 ? time : duration)}</>
        )}
      </span>
      <audio
        ref={ref}
        src={url}
        preload="metadata"
        playsInline
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setTime(0);
        }}
        onTimeUpdate={() => setTime(ref.current?.currentTime || 0)}
        onLoadedMetadata={rememberDuration}
        onDurationChange={rememberDuration}
        onError={() => setBroken(true)}
      />
    </div>
  );
}
