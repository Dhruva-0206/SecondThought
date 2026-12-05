"use client";
import { useState, type FormEvent } from "react";
import { api } from "@/lib/api";
import { useFeatures } from "@/lib/features";
import { unlockSpeech } from "@/lib/speech";

// Phone screenshots are several MB; the model needs far less. Redraws as a JPEG at most 1568 px on the long side.
async function shrink(file: File): Promise<string> {
  const img = await createImageBitmap(file);
  const k = Math.min(1, 1568 / Math.max(img.width, img.height));
  const c = Object.assign(document.createElement("canvas"), { width: Math.round(img.width * k), height: Math.round(img.height * k) });
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.85);
}

// Screenshot of a cart -> vision reads item and price -> the user checks them -> the normal decision.
export function CartUpload({ busy, onAsk }: { busy: boolean; onAsk: (item: string, amount: number, merchant: string) => void }) {
  const on = useFeatures().screenshot;
  const [reading, setReading] = useState(false);
  const [preview, setPreview] = useState("");
  const [cart, setCart] = useState<{ item: string; amount: string; merchant: string } | null>(null);
  const [note, setNote] = useState("");
  if (!on) return null;

  async function pick(file: File | undefined) {
    if (!file) return;
    setCart(null);
    setNote("");
    setPreview("");
    setReading(true);
    try {
      let image: string;
      try { image = await shrink(file); } catch { throw new Error("That file is not a picture this browser can open."); }
      setPreview(image);
      const r = await api.readCart(image);
      setCart({ item: r.item, amount: r.amount ? String(r.amount) : "", merchant: r.merchant ?? "Cart screenshot" });
      if (!r.amount) setNote("I could not see a rupee price. Type the total.");
    } catch (e) {
      setNote((e as Error).message);
    } finally {
      setReading(false);
    }
  }

  function ask(e: FormEvent) {
    e.preventDefault();
    if (!cart || !(Number(cart.amount) > 0)) return;
    unlockSpeech();
    onAsk(cart.item.trim() || "Cart", Number(cart.amount), cart.merchant);
  }

  return (
    <div className="card space-y-3 border-sky-500/30">
      <label className={`btn w-full cursor-pointer border border-sky-500/50 text-sky-200 hover:bg-sky-500/10 ${reading || busy ? "pointer-events-none opacity-50" : ""}`}>
        {reading ? "Reading your cart…" : "📸 Upload a cart screenshot"}
        <input type="file" accept="image/*" className="sr-only" aria-label="Upload a cart screenshot" disabled={reading || busy} onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }} />
      </label>
      {!preview && !note && <p className="text-xs text-muted">From any shopping or food app. The picture is read by the AI model and not stored by us.</p>}
      {preview && <img src={preview} alt="Your screenshot" className="mx-auto max-h-40 rounded-lg border border-line" />}
      {note && <p className="text-xs text-amber-200" role="status">{note}</p>}
      {cart && (
        <form className="space-y-2" onSubmit={ask}>
          <p className="text-xs text-muted" role="status">Read from {cart.merchant}. Check it, then ask.</p>
          <div className="grid grid-cols-[1fr_7rem] gap-2">
            <input className="input" aria-label="Item in the cart" value={cart.item} maxLength={80} onChange={(e) => setCart({ ...cart, item: e.target.value })} />
            <input className="input" aria-label="Cart total in rupees" placeholder="₹ total" inputMode="decimal" value={cart.amount} onChange={(e) => setCart({ ...cart, amount: e.target.value.replace(/[^0-9.]/g, "") })} />
          </div>
          <button className="btn-primary w-full" type="submit" disabled={busy || !(Number(cart.amount) > 0)}>Ask my agents</button>
        </form>
      )}
    </div>
  );
}
