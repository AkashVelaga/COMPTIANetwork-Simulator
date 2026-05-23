"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Brain, Clock, Flame, ListChecks, Play, RefreshCcw, ShieldCheck, Target } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, MetricCard } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { apiFetch } from "@/lib/api";
import type { Dashboard } from "@/lib/types";
import { readinessLabel } from "@/lib/utils";

type Syllabus = {
  exam: { examCode: string; durationSeconds: number; totalQuestions: number; passingScaledScore: number };
  domainAllocationFor90: Array<{ name: string; weight: number; count: number }>;
};

export default function DashboardPage() {
  const router = useRouter();
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [syllabus, setSyllabus] = useState<Syllabus | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void load();
  }, []);

  async function load() {
    try {
      setLoading(true);
      const [dashboardData, syllabusData] = await Promise.all([
        apiFetch<Dashboard>("/analytics/dashboard"),
        apiFetch<Syllabus>("/questions/syllabus")
      ]);
      setDashboard(dashboardData);
      setSyllabus(syllabusData);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load dashboard");
    } finally {
      setLoading(false);
    }
  }

  async function startExam(mode: "CERTIFICATION" | "PRACTICE" | "PBQ" | "ADAPTIVE", totalQuestions?: number) {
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

  const historyData = useMemo(() => {
    return (
      dashboard?.examHistory
        ?.slice()
        .reverse()
        .map((exam, index) => ({
          name: `Exam ${index + 1}`,
          score: exam.scorePercent || 0,
          scaled: exam.scoreScaled || 100
        })) ?? []
    );
  }, [dashboard]);

  const heatmap = dashboard?.heatmap?.length
    ? dashboard.heatmap.slice(0, 12)
    : [
        { topic: "Subnetting", value: 0, attempts: 0 },
        { topic: "Ports", value: 0, attempts: 0 },
        { topic: "Troubleshooting", value: 0, attempts: 0 }
      ];

  return (
    <AppShell>
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="info">N10-009</Badge>
              <Badge tone="warn">Passing target {syllabus?.exam.passingScaledScore ?? 720}/900</Badge>
            </div>
            <h1 className="mt-3 text-3xl font-semibold text-ink">CompTIA Network+ Master Simulator</h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-muted">
              Real exam pacing, weighted domains, PBQs, command simulations, adaptive weakness targeting, and post-exam analytics.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => startExam("CERTIFICATION", 90)} disabled={!!busy}>
              <Play className="h-4 w-4" />
              {busy === "CERTIFICATION" ? "Building Exam" : "Start 90Q Exam"}
            </Button>
            <Button variant="secondary" onClick={() => startExam("PRACTICE", 25)} disabled={!!busy}>
              <Clock className="h-4 w-4" />
              25Q Practice
            </Button>
            <Button variant="secondary" onClick={() => startExam("PBQ", 12)} disabled={!!busy}>
              <ListChecks className="h-4 w-4" />
              PBQ Mode
            </Button>
          </div>
        </div>

        {error ? (
          <Card className="mt-6 border-rose-400/40 bg-rose-950/20">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-rose-200">{error}</p>
              <Button variant="secondary" size="sm" onClick={load}>
                <RefreshCcw className="h-4 w-4" />
                Retry
              </Button>
            </div>
          </Card>
        ) : null}

        <section className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <MetricCard label="Average score" value={loading ? "--" : `${dashboard?.summary.averageScore ?? 0}%`} detail="Last 20 submitted exams" />
          <MetricCard label="PBQ accuracy" value={loading ? "--" : `${dashboard?.summary.pbqAccuracy ?? 0}%`} detail="Labs, matching, CLI, diagrams" />
          <MetricCard label="Study streak" value={loading ? "--" : dashboard?.summary.studyStreak ?? 0} detail="Active exam-practice days" />
          <MetricCard label="Rank estimate" value={loading ? "--" : dashboard?.summary.rankEstimate ?? "Unranked"} detail="Based on recent readiness" />
        </section>

        <section className="mt-6 grid gap-4 xl:grid-cols-[1.25fr_0.75fr]">
          <Card className="min-h-[360px]">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-ink">Score Trajectory</h2>
                <p className="text-sm text-muted">Scaled and percentage performance over time.</p>
              </div>
              <Badge tone="good">{readinessLabel(dashboard?.examHistory?.[0]?.readinessLevel)}</Badge>
            </div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={historyData.length ? historyData : [{ name: "No exams", score: 0, scaled: 100 }]}>
                  <defs>
                    <linearGradient id="scoreFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#22d3ee" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#26323a" vertical={false} />
                  <XAxis dataKey="name" stroke="#92a2ad" tickLine={false} axisLine={false} />
                  <YAxis stroke="#92a2ad" tickLine={false} axisLine={false} domain={[0, 100]} />
                  <Tooltip contentStyle={{ background: "#11161b", border: "1px solid #26323a", borderRadius: 8 }} />
                  <Area type="monotone" dataKey="score" stroke="#22d3ee" fill="url(#scoreFill)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card>
            <h2 className="text-lg font-semibold text-ink">Official Domain Mix</h2>
            <p className="mt-1 text-sm text-muted">The simulator allocates 90-question exams by N10-009 weight.</p>
            <div className="mt-5 space-y-4">
              {syllabus?.domainAllocationFor90.map((domain) => (
                <div key={domain.name}>
                  <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                    <span className="text-ink">{domain.name}</span>
                    <span className="text-muted">{domain.weight}% | {domain.count} Q</span>
                  </div>
                  <Progress value={domain.weight * 3} />
                </div>
              ))}
            </div>
          </Card>
        </section>

        <section className="mt-6 grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
          <Card className="min-h-[340px]">
            <div className="mb-5 flex items-center gap-3">
              <Target className="h-5 w-5 text-amber-300" />
              <div>
                <h2 className="text-lg font-semibold text-ink">Weak-Area Radar</h2>
                <p className="text-sm text-muted">Lowest topics get pulled into adaptive exams first.</p>
              </div>
            </div>
            <div className="space-y-3">
              {(dashboard?.weakAreas?.length ? dashboard.weakAreas : []).map((area) => (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  key={`${area.domain}-${area.topic}`}
                  className="rounded-md border border-borderline bg-panel2 p-3"
                >
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-ink">{area.topic}</span>
                    <Badge tone={area.accuracy >= 70 ? "warn" : "bad"}>{area.accuracy}%</Badge>
                  </div>
                  <div className="mt-1 text-xs text-muted">{area.domain} | {area.attempts} attempts</div>
                </motion.div>
              ))}
              {!dashboard?.weakAreas?.length ? <p className="text-sm text-muted">Submit an exam to unlock weak-area detection.</p> : null}
            </div>
          </Card>

          <Card className="min-h-[340px]">
            <div className="mb-5 flex items-center gap-3">
              <Brain className="h-5 w-5 text-cyan-300" />
              <div>
                <h2 className="text-lg font-semibold text-ink">Topic Mastery Heatmap</h2>
                <p className="text-sm text-muted">Accuracy by objective area.</p>
              </div>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={heatmap} layout="vertical" margin={{ left: 16, right: 16 }}>
                  <CartesianGrid stroke="#26323a" horizontal={false} />
                  <XAxis type="number" stroke="#92a2ad" domain={[0, 100]} />
                  <YAxis type="category" dataKey="topic" stroke="#92a2ad" width={130} tick={{ fontSize: 12 }} />
                  <Tooltip contentStyle={{ background: "#11161b", border: "1px solid #26323a", borderRadius: 8 }} />
                  <Bar dataKey="value" fill="#34d399" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </section>

        <section className="mt-6 grid gap-4 lg:grid-cols-3">
          <Card>
            <ShieldCheck className="h-6 w-6 text-cyan-300" />
            <h3 className="mt-4 text-base font-semibold text-ink">Real Exam Controls</h3>
            <p className="mt-2 text-sm leading-6 text-muted">Question palette, timer pressure, mark for review, auto-submit, PBQs first, and no answer reveals during the exam.</p>
          </Card>
          <Card>
            <Flame className="h-6 w-6 text-amber-300" />
            <h3 className="mt-4 text-base font-semibold text-ink">Adaptive AI Learning</h3>
            <p className="mt-2 text-sm leading-6 text-muted">The backend targets weak domains first and can generate fresh questions with an AI provider or deterministic fallback.</p>
          </Card>
          <Card>
            <ListChecks className="h-6 w-6 text-emerald-300" />
            <h3 className="mt-4 text-base font-semibold text-ink">Deep Reporting</h3>
            <p className="mt-2 text-sm leading-6 text-muted">Scaled score, pass/fail, PBQ performance, protocol memory, troubleshooting skill, and revision plans.</p>
          </Card>
        </section>
      </div>
    </AppShell>
  );
}
