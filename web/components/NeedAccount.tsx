"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { useUser } from "./Providers";

// Renders children once an account is chosen; otherwise points to Setup.
export function NeedAccount({ children }: { children: (name: string) => ReactNode }) {
  const { name, ready } = useUser();
  if (!ready) return null;
  if (!name)
    return (
      <div className="card space-y-3 text-center">
        <p>Pick an account first.</p>
        <Link href="/" className="btn-primary">Go to Setup</Link>
      </div>
    );
  return <>{children(name)}</>;
}
