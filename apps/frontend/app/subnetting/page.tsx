"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, RefreshCcw, TimerReset } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { apiFetch } from "@/lib/api";

type Problem = {
  id: string;
  ip: string;
  cidr: number;
  subnetMask: string;
  network: string;
  firstUsable: string;
  lastUsable: string;
  broadcast: string;
  hostCount: number;
  prompt: string;
};

type Grade = {
  score: number;
  maxScore: number;
  percent: number;
  results: Array<{ field: string; expected: string; actual: string; correct: boolean }>;
  explanation: string[];
};

const fields = [
  ["network", "Network address"],
  ["firstUsable", "First usable"],
  ["lastUsable", "Last usable"],
  ["broadcast", "Broadcast"],
  ["hostCount", "Usable hosts"],
  ["subnetMask", "Subnet mask"]
] as const;

export default function SubnettingPage() {
  const [problem, setProblem] = useState<Problem | null>(null);
  const [answer, setAnswer] = useState<Record<string, string>>({});
  const [grade, setGrade] = useState<Grade | null>(null);
  const [seconds, setSeconds] = useState(90);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void nextProblem();
  }, []);

  useEffect(() => {
    if (grade) return;
    const timer = window.setInterval(() => setSeconds((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [grade, problem?.id]);

  async function nextProblem() {
    try {
      const data = await apiFetch<{ problem: Problem }>("/subnetting/generate", { method: "POST" });
      setProblem(data.problem);
      setAnswer({});
      setGrade(null);
      setSeconds(90);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create subnetting drill");
    }
  }

  async function submit() {
    if (!problem) return;
    try {
      const data = await apiFetch<Grade>("/subnetting/grade", {
        method: "POST",
        body: JSON.stringify({ problem, answer })
      });
      setGrade(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to grade subnetting answer");
    }
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap gap-2">
              <Badge tone="info">CIDR</Badge>
              <Badge tone="warn">Timed drill</Badge>
              <Badge>Magic number</Badge>
            </div>
            <h1 className="mt-3 text-3xl font-semibold text-ink">Subnetting Trainer</h1>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex h-10 items-center gap-2 rounded-md border border-borderline bg-panel2 px-3 text-sm font-semibold text-ink">
              <TimerReset className="h-4 w-4 text-amber-300" />
              {seconds}s
            </div>
            <Button variant="secondary" onClick={nextProblem}>
              <RefreshCcw className="h-4 w-4" />
              New
            </Button>
          </div>
        </div>

        {error ? <Card className="mt-5 border-rose-400/40 bg-rose-950/20 text-sm text-rose-200">{error}</Card> : null}

        <Card className="mt-6">
          {problem ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="info">{problem.ip}/{problem.cidr}</Badge>
                <Badge>{problem.subnetMask}</Badge>
              </div>
              <h2 className="mt-4 text-xl font-semibold leading-8 text-ink">{problem.prompt}</h2>
              <div className="mt-6 grid gap-4 md:grid-cols-2">
                {fields.map(([key, label]) => (
                  <label key={key} className="space-y-2">
                    <span className="text-sm font-medium text-muted">{label}</span>
                    <input
                      className="h-11 w-full rounded-md border border-borderline bg-background px-3 text-ink outline-none focus:shadow-focus"
                      value={answer[key] ?? ""}
                      onChange={(event) => setAnswer((prev) => ({ ...prev, [key]: event.target.value }))}
                    />
                  </label>
                ))}
              </div>
              <div className="mt-6 flex justify-end">
                <Button onClick={submit}>
                  <CheckCircle2 className="h-4 w-4" />
                  Grade
                </Button>
              </div>
            </>
          ) : (
            <p className="text-sm text-muted">Loading drill...</p>
          )}
        </Card>

        {grade ? (
          <Card className="mt-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xl font-semibold text-ink">{grade.percent}%</h2>
                <p className="text-sm text-muted">{grade.score}/{grade.maxScore} subnetting objectives correct</p>
              </div>
              <Progress className="sm:w-72" value={grade.percent} />
            </div>
            <div className="mt-5 grid gap-3 md:grid-cols-2">
              {grade.results.map((result) => (
                <div key={result.field} className="rounded-md border border-borderline bg-panel2 p-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-ink">{result.field}</span>
                    <Badge tone={result.correct ? "good" : "bad"}>{result.correct ? "Correct" : "Missed"}</Badge>
                  </div>
                  <div className="mt-2 text-xs text-muted">Expected: {result.expected}</div>
                </div>
              ))}
            </div>
            <div className="mt-5 rounded-md border border-cyan-400/30 bg-cyan-400/10 p-4 text-sm leading-6 text-cyan-100">
              {grade.explanation.map((line) => <p key={line}>{line}</p>)}
            </div>
          </Card>
        ) : null}
      </div>
    </AppShell>
  );
}
