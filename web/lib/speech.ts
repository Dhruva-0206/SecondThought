// Web Speech API (built into Chrome and Safari; sound goes to whatever is connected, AirPods included).
const MUTE = "st.mute";

export const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window;
export const isMuted = () => { try { return localStorage.getItem(MUTE) === "1"; } catch { return false; } };
export const setMuted = (m: boolean) => {
  try { localStorage.setItem(MUTE, m ? "1" : "0"); } catch { /* storage may be blocked */ }
  if (m && canSpeak()) speechSynthesis.cancel();
};

export function say(text: string) {
  if (!canSpeak()) return;
  speechSynthesis.cancel();
  // "₹4,500" is read badly by many voices.
  const u = new SpeechSynthesisUtterance(text.replace(/₹\s?([\d,]+(?:\.\d+)?)/g, "$1 rupees"));
  u.lang = "en-IN";
  u.rate = 0.98;
  speechSynthesis.speak(u);
}

// iOS Safari only lets a page speak after it spoke once inside a tap; the decision arrives seconds later.
export function unlockSpeech() {
  if (canSpeak() && !speechSynthesis.speaking) speechSynthesis.speak(new SpeechSynthesisUtterance(""));
}

interface Recognition {
  lang: string;
  interimResults: boolean;
  onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
  onerror: (e: { error: string }) => void;
  onend: () => void;
  start(): void;
  stop(): void;
}
const recognitionClass = () => {
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};
export const canListen = () => typeof window !== "undefined" && !!recognitionClass();

// One sentence from the microphone.
export function listen(onText: (t: string) => void, onFail: (why: string) => void, onEnd: () => void): () => void {
  const C = recognitionClass()!;
  const r = new C();
  r.lang = "en-IN";
  r.interimResults = false;
  r.onresult = (e) => onText(e.results[0][0].transcript);
  r.onerror = (e) =>
    onFail(e.error === "not-allowed" || e.error === "service-not-allowed" ? "The microphone is blocked. Allow it, or type the question." : e.error === "no-speech" ? "I did not hear anything. Try again, or type it." : "Voice input did not work. Type the question instead.");
  r.onend = onEnd;
  r.start();
  return () => r.stop();
}
