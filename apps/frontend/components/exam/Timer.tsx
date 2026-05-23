"use client";

import { Clock } from "lucide-react";
import { formatSeconds } from "@/lib/utils";

export function Timer({ remainingSeconds }: { remainingSeconds: number }) {
  const danger = remainingSeconds <= 300;
  return (
    <div className={`flex h-10 items-center gap-2 rounded-md border px-3 text-sm font-semibold ${danger ? "border-rose-400/50 bg-rose-500/10 text-rose-200" : "border-borderline bg-panel2 text-ink"}`}>
      <Clock className="h-4 w-4" />
      {formatSeconds(remainingSeconds)}
    </div>
  );
}
