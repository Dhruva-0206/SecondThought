"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { AgentDecision, Decision } from "@shared/types";
import { parseAsk } from "@shared/ask";
import { useFeatures } from "@/lib/features";
import { canListen, canSpeak, isMuted, listen, say, setMuted, unlockSpeech } from "@/lib/speech";

const VERDICT: Record<Decision, string> = {
  ALLOW: "Allowed.",
  BLOCK_AND_SAVE: "Blocked, and saved instead.",
  NEEDS_APPROVAL: "This one needs your friend.",
};
export const spokenText = (d: AgentDecision) => `${VERDICT[d.decision]} ${d.futureYouSays ?? ""}`.trim(); // the short verdict and the Future You line, not the whole reason

// Header switch. It also unlocks speech on the first tap anywhere (needed on iPhone).
export function VoiceToggle() {
  const on = useFeatures().voice;
  const [muted, setM] = useState(false);
  useEffect(() => {
    if (!on) return;
    setM(isMuted());
    const unlock = () => !isMuted() && unlockSpeech();
    window.addEventListener("click", unlock, { once: true, capture: true });
    return () => window.removeEventListener("click", unlock, { capture: true });
  }, [on]);
  if (!on || !canSpeak()) return null;
  return (
    <button className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/5 text-muted hover:text-white" aria-pressed={!muted}
      aria-label={muted ? "Turn spoken second thoughts on" : "Turn spoken second thoughts off"} title="Second thought in your ear"
      onClick={() => { setMuted(!muted); setM(!muted); if (muted) say("Second thought, in your ear."); }}>
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/>{muted ? <path d="M16 9l5 6M21 9l-5 6"/> : <path d="M15.5 9a4 4 0 010 6M18 6.5a8 8 0 010 11"/>}</svg>
    </button>
  );
}

// Speaks a fresh decision once; the button repeats it.
export function SpeakDecision({ d }: { d: AgentDecision }) {
  const on = useFeatures().voice;
  const spoken = useRef(false);
  useEffect(() => {
    if (!on || spoken.current || isMuted() || Date.now() - Date.parse(d.createdAt) > 60_000) return;
    spoken.current = true;
    say(spokenText(d));
  }, [on, d]);
  if (!on || !canSpeak()) return null;
  return <button className="btn-ghost min-h-9 px-4 py-1.5 text-xs" onClick={() => say(spokenText(d))}>Hear it again</button>;
}

// "Should I buy this?" -> speech to text -> the user checks what was heard -> the normal decision.
export function AskByVoice({ busy, onAsk }: { busy: boolean; onAsk: (item: string, amount: number) => void }) {
  const on = useFeatures().voice;
  const [open, setOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState("");
  const [item, setItem] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const stop = useRef<() => void>(() => {});
  useEffect(() => () => stop.current(), []);
  if (!on) return null;

  function start() {
    unlockSpeech();
    setOpen(true);
    setNote("");
    setHeard("");
    if (!canListen()) return setNote("This browser has no voice input. Type the item and price.");
    if (canSpeak()) speechSynthesis.cancel(); // do not record our own voice
    setListening(true);
    try {
      stop.current = listen(
        (t) => {
          const a = parseAsk(t);
          setHeard(t);
          setItem(a.item);
          setAmount(a.amount ? String(a.amount) : "");
          if (!a.amount) { setNote("What does it cost?"); if (!isMuted()) say("What does it cost?"); }
        },
        setNote,
        () => setListening(false),
      );
    } catch {
      setListening(false);
      setNote("Voice input did not start. Type the item and price.");
    }
  }

  function ask(e: FormEvent) {
    e.preventDefault();
    if (!(Number(amount) > 0)) return;
    unlockSpeech();
    onAsk(item.trim() || "this purchase", Number(amount));
  }

  return (
    <div className="space-y-3">
      <button className="btn-ghost w-full justify-between" disabled={busy} onClick={listening ? () => stop.current() : start}>
        <span>{listening ? "Listening. Tap to stop" : "Ask by voice"}</span><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 18v3"/></svg>
      </button>
      {!open && <p className="text-xs text-muted">Say "Should I buy sneakers for 4500 rupees?" The answer is spoken back.</p>}
      {open && (
        <form className="space-y-2" onSubmit={ask}>
          {heard && <p className="text-sm" role="status">Heard: “{heard}”</p>}
          {note && <p className="text-xs text-slate-300" role="status">{note}</p>}
          <div className="grid grid-cols-[1fr_7rem] gap-2">
            <input className="input" aria-label="Item" placeholder="Item" value={item} maxLength={80} onChange={(e) => setItem(e.target.value)} />
            <input className="input" aria-label="Price in rupees" placeholder="₹ price" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))} />
          </div>
          <button className="btn-primary w-full" type="submit" disabled={busy || !(Number(amount) > 0)}>Ask my agents</button>
        </form>
      )}
    </div>
  );
}
