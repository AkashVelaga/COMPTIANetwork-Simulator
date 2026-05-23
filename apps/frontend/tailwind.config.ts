import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        background: "#0b0f12",
        panel: "#11161b",
        panel2: "#151d22",
        borderline: "#26323a",
        ink: "#e8eef2",
        muted: "#92a2ad",
        cyan: {
          400: "#22d3ee",
          500: "#06b6d4"
        },
        amber: {
          400: "#fbbf24",
          500: "#f59e0b"
        },
        emerald: {
          400: "#34d399",
          500: "#10b981"
        },
        rose: {
          400: "#fb7185",
          500: "#f43f5e"
        }
      },
      boxShadow: {
        focus: "0 0 0 2px rgba(34, 211, 238, 0.35)"
      }
    }
  },
  plugins: []
};

export default config;
