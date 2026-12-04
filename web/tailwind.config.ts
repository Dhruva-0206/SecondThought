import type { Config } from "tailwindcss";

export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: { ink: "#0a0e16", card: "#111827", line: "#1f2a3d", muted: "#8b97ad" },
    },
  },
  plugins: [],
} satisfies Config;
