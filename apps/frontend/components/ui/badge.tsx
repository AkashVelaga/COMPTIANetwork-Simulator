import { cn } from "@/lib/utils";

export function Badge({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "neutral" | "good" | "warn" | "bad" | "info" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-1 text-xs font-medium",
        tone === "neutral" && "border-borderline bg-panel2 text-muted",
        tone === "good" && "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
        tone === "warn" && "border-amber-400/30 bg-amber-400/10 text-amber-300",
        tone === "bad" && "border-rose-400/30 bg-rose-400/10 text-rose-300",
        tone === "info" && "border-cyan-400/30 bg-cyan-400/10 text-cyan-300"
      )}
    >
      {children}
    </span>
  );
}
