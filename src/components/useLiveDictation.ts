"use client";
import { useCallback, useRef, useState } from "react";

type SR = { lang: string; continuous: boolean; interimResults: boolean; start: () => void; stop: () => void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null };

/** Live speech-to-text in the browser: words appear while the teacher speaks (Indian English). */
export function useLiveDictation(onText: (finalText: string) => void) {
  const [live, setLive] = useState("");
  const [on, setOn] = useState(false);
  const ref = useRef<SR | null>(null);
  const supported = typeof window !== "undefined" && !!((window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition || (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition);
  const start = useCallback(() => {
    const W = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
    const C = W.SpeechRecognition || W.webkitSpeechRecognition; if (!C) return false;
    const r = new C(); r.lang = "en-IN"; r.continuous = true; r.interimResults = true;
    r.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) onText(t.trim()); else interim += t;
      }
      setLive(interim);
    };
    r.onend = () => { setOn(false); setLive(""); };
    r.onerror = () => { setOn(false); setLive(""); };
    ref.current = r; r.start(); setOn(true); return true;
  }, [onText]);
  const stop = useCallback(() => { ref.current?.stop(); }, []);
  return { supported, on, live, start, stop };
}
