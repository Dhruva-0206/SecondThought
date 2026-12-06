import type { Metadata, Viewport } from "next";
import "./globals.css";
import { TAGLINE } from "@/lib/config";
import { Providers } from "@/components/Providers";
import { Nav } from "@/components/Nav";

export const metadata: Metadata = {
  title: "SecondThought",
  description: TAGLINE,
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0a0e16" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen">
        <Providers>
          <Nav />
          <main className="mx-auto max-w-xl px-5 pb-28 pt-6 sm:pb-16">{children}</main>
          <footer className="mx-auto hidden max-w-xl px-5 pb-10 text-xs text-muted sm:block">Simulated shop. Real transactions on Hedera testnet and Sepolia.</footer>
        </Providers>
      </body>
    </html>
  );
}
