"use client";
import { useEffect, useState } from "react";
import { wrappedOf, type Wrapped } from "@shared/wrapped";
import { api } from "@/lib/api";
import { HCS_TOPIC_ID, hcsTopicUrl } from "@/lib/config";
import { useFeatures } from "@/lib/features";
import { inr } from "@/lib/format";
import { NeedAccount } from "@/components/NeedAccount";
import { ErrorCard } from "@/components/ErrorCard";
import { TxChip } from "@/components/TxChip";

const W = 1080;
const H = 1350;

// Drawn straight onto a canvas, so the preview is the exact PNG that downloads (no screenshot library).
function draw(name: string, w: Wrapped): string {
  const c = Object.assign(document.createElement("canvas"), { width: W, height: H });
  const g = c.getContext("2d")!;
  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#07221c");
  bg.addColorStop(0.55, "#0a0e16");
  bg.addColorStop(1, "#1d1238");
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  // Shrinks a line until it fits: names and items come from users.
  const text = (s: string, y: number, size: number, color = "#e6ebf5", weight = 600) => {
    do g.font = `${weight} ${size}px system-ui, "Segoe UI", Roboto, sans-serif`;
    while (g.measureText(s).width > W - 160 && --size > 16);
    g.fillStyle = color;
    g.fillText(s, 80, y);
  };
  text("SecondThought Wrapped", 120, 56, "#34d399", 800);
  text(name, 180, 38, "#94a3b8");
  text("I did not spend", 320, 44, "#94a3b8");
  text(inr(w.savedInr), 460, 150, "#ffffff", 800);
  text(`${w.blocked} impulse ${w.blocked === 1 ? "purchase" : "purchases"} blocked`, 540, 46, "#fcd34d", 700);
  if (w.best) {
    text("Best save", 670, 36, "#94a3b8");
    text(`${w.best.item} · ${inr(w.best.amountInr)}`, 730, 52, "#e6ebf5", 700);
  }
  text("Left to grow until I am 60", 870, 36, "#94a3b8");
  text(inr(w.at60Inr), 970, 96, "#c4b5fd", 800);
  text("An illustration at 12% a year, not a promise.", 1020, 28, "#64748b", 500);
  text("Check it yourself", 1130, 32, "#7dd3fc", 700);
  text(`Hedera audit log: hashscan.io/testnet/topic/${HCS_TOPIC_ID}`, 1180, 28, "#cbd5e1", 500);
  text(`Rules on ENS (Sepolia): ${name}`, 1224, 28, "#cbd5e1", 500);
  text(`${window.location.host} · testnet demo money`, 1290, 28, "#64748b", 500);
  return c.toDataURL("image/png");
}

function Card({ name }: { name: string }) {
  const [data, setData] = useState<{ w: Wrapped; png: string } | null>(null);
  const [error, setError] = useState("");
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let stop = false;
    setData(null);
    setError("");
    api.history(name)
      .then((h) => { const w = wrappedOf(h); if (!stop) setData({ w, png: draw(name, w) }); })
      .catch((e: Error) => !stop && setError(e.message));
    return () => { stop = true; };
  }, [name, tries]);

  async function share(png: string) {
    const file = new File([await (await fetch(png)).blob()], "secondthought-wrapped.png", { type: "image/png" });
    await navigator.share({ files: [file], title: "SecondThought Wrapped" }).catch(() => undefined); // closed share sheet
  }
  const canShare = typeof navigator !== "undefined" && !!navigator.canShare?.({ files: [new File([], "a.png", { type: "image/png" })] });

  if (error) return <ErrorCard message={error} onRetry={() => setTries((t) => t + 1)} />;
  if (!data) return <div className="card animate-pulse text-sm text-muted">Adding up your history…</div>;
  const { w, png } = data;
  if (!w.blocked) return <div className="card text-sm text-muted">Nothing blocked yet. Try the late-night order in Shop, then come back.</div>;
  return (
    <div className="space-y-4">
      <img src={png} alt={`${name} did not spend ${inr(w.savedInr)}. ${w.blocked} purchases blocked. Best save: ${w.best?.item}. ${inr(w.at60Inr)} at 60.`} className="mx-auto w-full max-w-sm rounded-2xl border border-line" />
      <div className="mx-auto flex max-w-sm gap-2">
        <a className="btn-primary flex-1" href={png} download={`secondthought-wrapped-${name.split(".")[0]}.png`}>Download PNG</a>
        {canShare && <button className="btn-ghost flex-1" onClick={() => share(png)}>Share</button>}
      </div>
      <div className="card flex flex-wrap gap-2">
        {w.best?.hcsUrl && <TxChip href={w.best.hcsUrl} label="Best save · HCS proof" tone="sky" />}
        <TxChip href={hcsTopicUrl} label="All decisions · HCS topic" tone="sky" />
        <TxChip href={`https://sepolia.app.ens.domains/${name}`} label="ENS name" tone="sky" />
      </div>
    </div>
  );
}

export default function Page() {
  const on = useFeatures().wrapped;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Wrapped</h1>
        <p className="text-sm text-muted">What your second thoughts saved, as a card you can share.</p>
      </div>
      {on ? <NeedAccount>{(name) => <Card name={name} />}</NeedAccount> : <div className="card text-sm text-muted">This feature is switched off right now.</div>}
    </div>
  );
}
