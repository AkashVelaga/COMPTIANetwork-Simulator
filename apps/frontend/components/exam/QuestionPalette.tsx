"use client";

import { Flag } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ExamItem } from "@/lib/types";

export function QuestionPalette({
  items,
  currentIndex,
  answers,
  marked,
  onSelect
}: {
  items: ExamItem[];
  currentIndex: number;
  answers: Record<string, unknown>;
  marked: Record<string, boolean>;
  onSelect: (index: number) => void;
}) {
  return (
    <div className="grid grid-cols-6 gap-2 sm:grid-cols-9 lg:grid-cols-5">
      {items.map((item, index) => {
        const answered = answers[item.questionId] !== undefined && answers[item.questionId] !== "";
        return (
          <button
            key={item.id}
            onClick={() => onSelect(index)}
            className={cn(
              "relative h-9 rounded-md border text-xs font-semibold transition",
              index === currentIndex && "border-cyan-400 bg-cyan-400 text-slate-950",
              index !== currentIndex && answered && "border-emerald-400/40 bg-emerald-400/10 text-emerald-200",
              index !== currentIndex && !answered && "border-borderline bg-panel2 text-muted hover:border-cyan-400/40 hover:text-ink"
            )}
            title={`Question ${index + 1}`}
          >
            {index + 1}
            {marked[item.questionId] ? <Flag className="absolute right-1 top-1 h-3 w-3 text-amber-300" /> : null}
          </button>
        );
      })}
    </div>
  );
}
