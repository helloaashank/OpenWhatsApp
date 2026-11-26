import { buildArchive, type LoadedExport } from "@/lib/chatvault/ingest";
import type { BuiltArchive, SrcFile } from "@/lib/chatvault/types";

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function stamp(ts: number): string {
  const d = new Date(ts);
  return `[${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}, ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}]`;
}

function at(daysAgo: number, h: number, m: number, s = 0): number {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(h, m, s, 0);
  return d.getTime();
}

function line(ts: number, rest: string): string {
  return `${stamp(ts)} ${rest}`;
}

function canvasBlob(draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = 960;
  canvas.height = 640;
  const ctx = canvas.getContext("2d");
  if (!ctx) return Promise.reject(new Error("Couldn’t draw the sample photo."));
  draw(ctx, canvas.width, canvas.height);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) reject(new Error("Couldn’t save the sample photo."));
      else resolve(blob);
    }, "image/png");
  });
}

function drawRiver(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.62);
  sky.addColorStop(0, "#16324a");
  sky.addColorStop(0.55, "#e07a3d");
  sky.addColorStop(1, "#f2c14e");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#f4e2b0";
  ctx.beginPath();
  ctx.arc(w * 0.72, h * 0.42, 54, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1c3b34";
  ctx.beginPath();
  ctx.moveTo(0, h * 0.58);
  ctx.lineTo(w * 0.28, h * 0.46);
  ctx.lineTo(w * 0.48, h * 0.56);
  ctx.lineTo(w * 0.7, h * 0.4);
  ctx.lineTo(w, h * 0.52);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.fill();
  const water = ctx.createLinearGradient(0, h * 0.62, 0, h);
  water.addColorStop(0, "#245c62");
  water.addColorStop(1, "#0e2a33");
  ctx.fillStyle = water;
  ctx.fillRect(0, h * 0.62, w, h * 0.38);
  ctx.strokeStyle = "rgba(242, 193, 78, 0.45)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(w * 0.18, h * 0.7);
  ctx.bezierCurveTo(w * 0.35, h * 0.66, w * 0.5, h * 0.78, w * 0.82, h * 0.72);
  ctx.stroke();
}

function drawTable(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const table = ctx.createLinearGradient(0, 0, 0, h);
  table.addColorStop(0, "#8a5a32");
  table.addColorStop(1, "#3e2918");
  ctx.fillStyle = table;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "rgba(255,255,255,0.05)";
  for (let i = 0; i < 8; i++) ctx.fillRect(0, 40 + i * 78, w, 2);
  ctx.fillStyle = "#f4f1ea";
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.52, 210, 150, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#d8efe4";
  ctx.beginPath();
  ctx.ellipse(w * 0.42, h * 0.5, 70, 48, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e25b45";
  ctx.beginPath();
  ctx.arc(w * 0.58, h * 0.46, 36, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f2c14e";
  ctx.beginPath();
  ctx.arc(w * 0.62, h * 0.58, 22, 0, Math.PI * 2);
  ctx.fill();
}

function drawStreet(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#0b141a");
  sky.addColorStop(1, "#1b3a4b");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  const blocks = [
    { x: 40, y: 180, bw: 140, bh: 340, win: "#f2c14e" },
    { x: 200, y: 90, bw: 170, bh: 430, win: "#d8efe4" },
    { x: 390, y: 140, bw: 120, bh: 380, win: "#e07a3d" },
    { x: 530, y: 60, bw: 200, bh: 460, win: "#f4e2b0" },
    { x: 750, y: 160, bw: 160, bh: 360, win: "#9ad7c8" },
  ];
  for (const b of blocks) {
    ctx.fillStyle = "#122028";
    ctx.fillRect(b.x, b.y, b.bw, b.bh);
    ctx.fillStyle = b.win;
    for (let y = b.y + 16; y < b.y + b.bh - 20; y += 28) {
      for (let x = b.x + 14; x < b.x + b.bw - 16; x += 26) {
        if ((x + y) % 52 === 0) continue;
        ctx.globalAlpha = 0.85;
        ctx.fillRect(x, y, 12, 16);
        ctx.globalAlpha = 1;
      }
    }
  }
  ctx.fillStyle = "#070d11";
  ctx.fillRect(0, h * 0.82, w, h * 0.18);
}

function synthWav(): Blob {
  const seconds = 1.35;
  const rate = 22050;
  const count = Math.floor(rate * seconds);
  const buffer = new ArrayBuffer(44 + count * 2);
  const view = new DataView(buffer);
  const write = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
  };
  write(0, "RIFF");
  view.setUint32(4, 36 + count * 2, true);
  write(8, "WAVE");
  write(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  write(36, "data");
  view.setUint32(40, count * 2, true);
  for (let i = 0; i < count; i++) {
    const t = i / rate;
    const env = Math.min(1, t / 0.03) * Math.min(1, (seconds - t) / 0.12);
    const freq = t < 0.45 ? 523.25 : t < 0.9 ? 659.25 : 392;
    const sample = Math.sin(2 * Math.PI * freq * t) * 0.22 * env;
    view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, sample)) * 0x7fff, true);
  }
  return new Blob([buffer], { type: "audio/wav" });
}

async function recordTone(): Promise<{ blob: Blob; name: string; mime: string }> {
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx || typeof MediaRecorder === "undefined") {
    return { blob: synthWav(), name: "PTT-evening.wav", mime: "audio/wav" };
  }
  const ctx = new AudioCtx();
  try {
    const dest = ctx.createMediaStreamDestination();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    const now = ctx.currentTime;
    osc.frequency.setValueAtTime(523.25, now);
    osc.frequency.linearRampToValueAtTime(659.25, now + 0.45);
    osc.frequency.linearRampToValueAtTime(392, now + 0.95);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.18, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.3);
    osc.connect(gain);
    gain.connect(dest);
    const mime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
      ? "audio/webm;codecs=opus"
      : MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : "";
    const rec = new MediaRecorder(dest.stream, mime ? { mimeType: mime } : undefined);
    const chunks: Blob[] = [];
    rec.ondataavailable = (event) => {
      if (event.data.size) chunks.push(event.data);
    };
    const stopped = new Promise<Blob>((resolve) => {
      rec.onstop = () => resolve(new Blob(chunks, { type: rec.mimeType || "audio/webm" }));
    });
    rec.start();
    osc.start(now);
    osc.stop(now + 1.35);
    await new Promise((resolve) => setTimeout(resolve, 1450));
    if (rec.state !== "inactive") rec.stop();
    const blob = await stopped;
    if (!blob.size) return { blob: synthWav(), name: "PTT-evening.wav", mime: "audio/wav" };
    const type = blob.type || "audio/webm";
    const ext = type.includes("wav") ? "wav" : "webm";
    return { blob, name: `PTT-evening.${ext}`, mime: type };
  } catch {
    return { blob: synthWav(), name: "PTT-evening.wav", mime: "audio/wav" };
  } finally {
    await ctx.close().catch(() => undefined);
  }
}

export async function buildSample(): Promise<BuiltArchive[]> {
  const [river, table, street, voice] = await Promise.all([
    canvasBlob(drawRiver),
    canvasBlob(drawTable),
    canvasBlob(drawStreet),
    recordTone(),
  ]);
  const media = (name: string, blob: Blob, mime: string): SrcFile => ({ name, blob, mime });
  const direct: LoadedExport = {
    fileName: "WhatsApp Chat with Maya Chen.txt",
    title: "Maya Chen",
    media: new Map<string, SrcFile>([
      ["img-river.png", media("IMG-river.png", river, "image/png")],
      [voice.name.toLowerCase(), media(voice.name, voice.blob, voice.mime)],
    ]),
    text: [
      line(at(8, 10, 12), "Messages and calls are end-to-end encrypted. Only people in this chat can read them."),
      line(at(8, 10, 14), "Maya Chen: Save the weekend — I’m booking the grove."),
      line(at(3, 9, 2), "Maya Chen: Are you still coming by the river this evening?"),
      line(at(3, 9, 3), "You: Yes. I’ll be there after 6."),
      line(at(3, 18, 12), "Maya Chen: IMG-river.png (file attached)\nThis light won’t last"),
      line(at(3, 18, 14), "You: On my way."),
      line(at(1, 19, 2), "Missed voice call"),
      line(at(1, 19, 5), `You: ${voice.name} (file attached)`),
      line(at(1, 19, 8), "Maya Chen: This message was deleted"),
      line(at(1, 19, 11), "You deleted this message"),
    ].join("\n"),
  };
  const group: LoadedExport = {
    fileName: "WhatsApp Chat with Weekend plans.txt",
    title: "Weekend plans",
    media: new Map<string, SrcFile>([
      ["img-table.png", media("IMG-table.png", table, "image/png")],
      ["img-street.png", media("IMG-street.png", street, "image/png")],
    ]),
    text: [
      line(at(2, 11, 0), "Messages and calls are end-to-end encrypted. Only people in this chat can read them."),
      line(at(2, 11, 1), 'Maya Chen created group "Weekend plans"'),
      line(at(2, 11, 1, 4), "You're now an admin"),
      line(at(2, 11, 4), "Arun Shah: Who’s bringing the speaker?"),
      line(at(2, 11, 5, 20), "You: > Who’s bringing the speaker?\nI’ll bring the small one."),
      line(at(2, 11, 6, 10), "You: It’s the grey one from the shelf."),
      line(at(2, 18, 0), "Missed video call"),
      line(at(2, 18, 4), "Leela Iyer: IMG-table.png (file attached)"),
      line(at(1, 16, 20), "Maya Chen: Forwarded\nGate closes at 8. Don’t be late."),
      line(at(1, 16, 22), "Leela Iyer: IMG-street.png (file attached)\nFrom last time"),
      line(Date.now() - 20_000, "Arun Shah: I’ll get ice."),
      line(Date.now() - 12_000, "You: See you there."),
    ].join("\n"),
  };
  const built = [direct, group].map((item) => buildArchive(item, true));
  const ready: BuiltArchive[] = [];
  for (const item of built) {
    if ("empty" in item) throw new Error("Sample chat could not be read.");
    ready.push(item);
  }
  return ready;
}
