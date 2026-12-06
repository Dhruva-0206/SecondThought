"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { useUser } from "./Providers";

// Renders children once an account is chosen; otherwise points to Home.
export function NeedAccount({ children }: { children: (name: string) => ReactNode }) {
  const { name, ready } = useUser();
  if (!ready) return <div className="h-40" aria-hidden />;
  if (!name)
    return (
      <div className="space-y-4 py-10">
        <h1 className="text-2xl font-semibold">Pick an account first.</h1>
        <Link href="/" className="btn-primary">Go to Home</Link>
      </div>
    );
  return <>{children(name)}</>;
}
