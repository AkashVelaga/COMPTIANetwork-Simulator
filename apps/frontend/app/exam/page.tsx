"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { apiFetch } from "@/lib/api";
import { Clock, FileQuestion, ListChecks, Radar } from "lucide-react";

export default function ExamLaunchPage() {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function start(mode: "CERTIFICATION" | "PRACTICE" | "PBQ" | "ADAPTIVE", totalQuestions: number) {
    try {
      setBusy(mode);
      const data = await apiFetch<{ exam: { id: string } }>("/exams", {
        method: "POST",
        body: JSON.stringify({ mode, totalQuestions })
      });
      router.push(`/exam/${data.exam.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to start exam");
    } finally {
      setBusy(null);
    }
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="info">90 minutes</Badge>
          <Badge tone="warn">90 questions</Badge>
          <Badge>PBQs included</Badge>
        </div>
        <h1 className="mt-3 text-3xl font-semibold text-ink">Exam Launcher</h1>
        {error ? <Card className="mt-5 border-rose-400/40 bg-rose-950/20 text-sm text-rose-200">{error}</Card> : null}
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <LaunchCard icon={<FileQuestion />} title="Certification Exam" detail="Full weighted N10-009 simulation." action="Start Full Exam" busy={busy === "CERTIFICATION"} onClick={() => start("CERTIFICATION", 90)} />
          <LaunchCard icon={<Clock />} title="Practice Exam" detail="Shorter timed run with the same grading engine." action="Start Practice" busy={busy === "PRACTICE"} onClick={() => start("PRACTICE", 25)} />
          <LaunchCard icon={<ListChecks />} title="Hard PBQ Mode" detail="Labs, ACLs, matching, CLI, and troubleshooting tasks." action="Start PBQs" busy={busy === "PBQ"} onClick={() => start("PBQ", 12)} />
          <LaunchCard icon={<Radar />} title="Adaptive Exam" detail="Prioritizes your weakest domains and objectives." action="Start Adaptive" busy={busy === "ADAPTIVE"} onClick={() => start("ADAPTIVE", 35)} />
        </div>
      </div>
    </AppShell>
  );
}

function LaunchCard({ icon, title, detail, action, busy, onClick }: { icon: React.ReactNode; title: string; detail: string; action: string; busy: boolean; onClick: () => void }) {
  return (
    <Card className="min-h-[220px]">
      <div className="flex h-11 w-11 items-center justify-center rounded-md border border-cyan-400/40 bg-cyan-400/10 text-cyan-300">{icon}</div>
      <h2 className="mt-5 text-xl font-semibold text-ink">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-muted">{detail}</p>
      <Button className="mt-6" onClick={onClick} disabled={busy}>{busy ? "Preparing" : action}</Button>
    </Card>
  );
}
