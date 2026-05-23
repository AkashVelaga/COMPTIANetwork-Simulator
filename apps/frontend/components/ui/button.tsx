import * as React from "react";
import { cn } from "@/lib/utils";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "icon";
};

export function Button({ className, variant = "primary", size = "md", ...props }: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-md border font-medium transition focus:outline-none focus:shadow-focus disabled:cursor-not-allowed disabled:opacity-50",
        variant === "primary" && "border-cyan-400/40 bg-cyan-400 px-4 text-sm text-slate-950 hover:bg-cyan-300",
        variant === "secondary" && "border-borderline bg-panel2 px-4 text-sm text-ink hover:border-cyan-400/50",
        variant === "ghost" && "border-transparent bg-transparent px-3 text-sm text-muted hover:bg-panel2 hover:text-ink",
        variant === "danger" && "border-rose-400/50 bg-rose-500 px-4 text-sm text-white hover:bg-rose-400",
        size === "sm" && "h-8 px-3 text-xs",
        size === "md" && "h-10",
        size === "icon" && "h-9 w-9 px-0",
        className
      )}
      {...props}
    />
  );
}
