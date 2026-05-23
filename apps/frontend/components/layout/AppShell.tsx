"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, BarChart3, Calculator, Network, ShieldCheck, TerminalSquare } from "lucide-react";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/", label: "Dashboard", icon: BarChart3 },
  { href: "/exam", label: "Exam", icon: ShieldCheck },
  { href: "/subnetting", label: "Subnetting", icon: Calculator },
  { href: "/terminal", label: "CLI Labs", icon: TerminalSquare }
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 border-r border-borderline bg-panel px-4 py-5 lg:block">
        <Link href="/" className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-md border border-cyan-400/40 bg-cyan-400/10">
            <Network className="h-5 w-5 text-cyan-300" />
          </span>
          <span>
            <span className="block text-sm font-semibold text-ink">CompTIA Network+</span>
            <span className="block text-xs text-muted">Master Simulator</span>
          </span>
        </Link>

        <nav className="mt-8 space-y-1">
          {nav.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex h-10 items-center gap-3 rounded-md px-3 text-sm transition",
                  active ? "bg-cyan-400 text-slate-950" : "text-muted hover:bg-panel2 hover:text-ink"
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="absolute bottom-5 left-4 right-4 rounded-lg border border-borderline bg-panel2 p-4">
          <div className="flex items-center gap-2 text-sm font-medium text-ink">
            <Activity className="h-4 w-4 text-emerald-300" />
            N10-009 Mode
          </div>
          <p className="mt-2 text-xs leading-5 text-muted">90 minutes, 90 questions, PBQs first, weighted by official domains.</p>
        </div>
      </aside>

      <header className="sticky top-0 z-10 border-b border-borderline bg-background/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="flex items-center justify-between">
          <Link href="/" className="font-semibold text-ink">Network+ Master Simulator</Link>
          <nav className="flex gap-1">
            {nav.map((item) => {
              const Icon = item.icon;
              return (
                <Link key={item.href} href={item.href} className="rounded-md p-2 text-muted hover:bg-panel2 hover:text-ink" title={item.label}>
                  <Icon className="h-5 w-5" />
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="lg:pl-64">{children}</main>
    </div>
  );
}
