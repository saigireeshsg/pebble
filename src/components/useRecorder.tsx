"use client";
import { useCallback, useEffect, useRef, useState } from "react";

export type RecState = "idle" | "starting" | "recording" | "stopped";

function pickMime() {
  if (typeof MediaRecorder === "undefined") return "";
  for (const m of ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"]) if (MediaRecorder.isTypeSupported(m)) return m;
  return "";
}

/** Microphone recorder with live level, a rolling waveform, elapsed time and an optional hard limit. */
export function useRecorder(opts: { limitSec?: number; onLimit?: () => void } = {}) {
  const [state, setState] = useState<RecState>("idle");
  const [level, setLevel] = useState(0);
  const [wave, setWave] = useState<number[]>([]);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const rec = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const ctx = useRef<AudioContext | null>(null);
  const raf = useRef<number>(0);
  const t0 = useRef(0);
  const chunks = useRef<BlobPart[]>([]);
  const resolveStop = useRef<((b: Blob | null) => void) | null>(null);
  const optsRef = useRef(opts);
  useEffect(() => { optsRef.current = opts; });

  const cleanup = useCallback(() => {
    cancelAnimationFrame(raf.current);
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    ctx.current?.close().catch(() => {});
    ctx.current = null;
    setLevel(0);
  }, []);
  useEffect(() => () => cleanup(), [cleanup]);

  const start = useCallback(async () => {
    setError(null); setBlob(null); setWave([]); setElapsed(0);
    if (url) URL.revokeObjectURL(url);
    setUrl(null);
    setState("starting");
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
      stream.current = s;
      const ac = new AudioContext();
      ctx.current = ac;
      const an = ac.createAnalyser();
      an.fftSize = 1024;
      ac.createMediaStreamSource(s).connect(an);
      const buf = new Uint8Array(an.fftSize);
      const mime = pickMime();
      const mr = new MediaRecorder(s, mime ? { mimeType: mime, audioBitsPerSecond: 32000 } : undefined);
      chunks.current = [];
      mr.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      mr.onstop = () => {
        const b = new Blob(chunks.current, { type: mr.mimeType || mime || "audio/webm" });
        setBlob(b); setUrl(URL.createObjectURL(b)); setState("stopped");
        cleanup();
        resolveStop.current?.(b); resolveStop.current = null;
      };
      rec.current = mr;
      mr.start(500);
      t0.current = performance.now();
      setState("recording");
      let lastWave = 0;
      const tick = () => {
        an.getByteTimeDomainData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; sum += v * v; }
        const rms = Math.min(1, Math.sqrt(sum / buf.length) * 3.2);
        setLevel(rms);
        const now = performance.now();
        const sec = (now - t0.current) / 1000;
        setElapsed(sec);
        if (now - lastWave > 90) { lastWave = now; setWave((w) => [...w.slice(-59), rms]); }
        const lim = optsRef.current.limitSec;
        if (lim && sec >= lim && mr.state === "recording") { mr.stop(); optsRef.current.onLimit?.(); return; }
        raf.current = requestAnimationFrame(tick);
      };
      tick();
    } catch (e) {
      cleanup();
      setState("idle");
      const name = (e as DOMException).name;
      setError(name === "NotAllowedError" || name === "SecurityError" ? "mic_denied" : name === "NotFoundError" ? "no_mic" : "mic_error");
    }
  }, [cleanup, url]);

  const stop = useCallback((): Promise<Blob | null> => {
    return new Promise((resolve) => {
      if (rec.current && rec.current.state === "recording") { resolveStop.current = resolve; rec.current.stop(); }
      else resolve(blob);
    });
  }, [blob]);

  const reset = useCallback(() => {
    if (url) URL.revokeObjectURL(url);
    setBlob(null); setUrl(null); setWave([]); setElapsed(0); setState("idle");
  }, [url]);

  return { state, level, wave, elapsed, error, blob, url, start, stop, reset };
}

/** Speak text with an Indian English voice when available. */
export function speak(text: string, onEnd?: () => void) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) { onEnd?.(); return; }
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const voices = window.speechSynthesis.getVoices();
  u.voice = voices.find((v) => v.lang === "en-IN") || voices.find((v) => v.lang.startsWith("en-IN")) || voices.find((v) => v.lang.startsWith("en")) || null;
  u.lang = u.voice?.lang || "en-IN";
  u.rate = 1;
  u.onend = () => onEnd?.();
  u.onerror = () => onEnd?.();
  window.speechSynthesis.speak(u);
}
export function stopSpeaking() {
  if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
}

export function Waveform({ wave, color = "#7650f7", height = 56 }: { wave: number[]; color?: string; height?: number }) {
  const bars = Array.from({ length: 60 }, (_, i) => wave[wave.length - 60 + i] ?? 0);
  return (
    <div className="flex items-center justify-center gap-[3px]" style={{ height }} aria-hidden>
      {bars.map((v, i) => <span key={i} className="w-[4px] rounded-full transition-[height] duration-75" style={{ height: Math.max(4, v * height), background: color, opacity: 0.35 + v * 0.65 }} />)}
    </div>
  );
}
