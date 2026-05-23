"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Flag, Send, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { QuestionPalette } from "@/components/exam/QuestionPalette";
import { QuestionRenderer } from "@/components/exam/QuestionRenderer";
import { Timer } from "@/components/exam/Timer";
import { apiFetch } from "@/lib/api";
import type { Exam, Report } from "@/lib/types";
import { readinessLabel } from "@/lib/utils";

export function ExamRunner({ examId }: { examId: string }) {
  const [exam, setExam] = useState<Exam | null>(null);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [marked, setMarked] = useState<Record<string, boolean>>({});
  const [timeSpent, setTimeSpent] = useState<Record<string, number>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState<string | null>(null);
  const enteredAt = useRef(Date.now());
  const timeSpentRef = useRef<Record<string, number>>({});

  useEffect(() => {
    void loadExam();
  }, [examId]);

  useEffect(() => {
    if (!exam || exam.status !== "IN_PROGRESS") return;
    const timer = window.setInterval(() => {
      setRemaining((value) => {
        if (value <= 1) {
          window.clearInterval(timer);
          void submit(true);
          return 0;
        }
        return value - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [exam?.id, exam?.status]);

  async function loadExam() {
    try {
      const data = await apiFetch<{ exam: Exam }>(`/exams/${examId}`);
      setExam(data.exam);
      setReport(data.exam.report ?? null);
      const elapsed = Math.floor((Date.now() - new Date(data.exam.startedAt).getTime()) / 1000);
      setRemaining(Math.max(0, data.exam.durationSeconds - elapsed));
      setAnswers(Object.fromEntries(data.exam.items.filter((item) => item.answer !== undefined && item.answer !== null).map((item) => [item.questionId, item.answer])));
      setMarked(Object.fromEntries(data.exam.items.map((item) => [item.questionId, item.markedForReview])));
      const loadedTime = Object.fromEntries(data.exam.items.map((item) => [item.questionId, item.timeSpentSeconds ?? 0]));
      timeSpentRef.current = loadedTime;
      setTimeSpent(loadedTime);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load exam");
    }
  }

  const currentItem = exam?.items[currentIndex];
  const progress = exam ? ((currentIndex + 1) / exam.items.length) * 100 : 0;
  const submitted = exam?.status !== "IN_PROGRESS" || !!report;

  function commitTime() {
    if (!currentItem) return timeSpentRef.current;
    const seconds = Math.max(0, Math.round((Date.now() - enteredAt.current) / 1000));
    const next = { ...timeSpentRef.current, [currentItem.questionId]: (timeSpentRef.current[currentItem.questionId] ?? 0) + seconds };
    timeSpentRef.current = next;
    setTimeSpent(next);
    enteredAt.current = Date.now();
    return next;
  }

  function goTo(index: number) {
    commitTime();
    setCurrentIndex(Math.max(0, Math.min(index, (exam?.items.length ?? 1) - 1)));
  }

  async function submit(autoSubmitted = false) {
    if (!exam || submitting || exam.status !== "IN_PROGRESS") return;
    const committedTime = commitTime();
    setSubmitting(true);
    try {
      const payload = exam.items.map((item) => ({
        questionId: item.questionId,
        answer: answers[item.questionId] ?? null,
        markedForReview: marked[item.questionId] ?? false,
        timeSpentSeconds: committedTime[item.questionId] ?? 0
      }));
      const data = await apiFetch<{ exam: Exam; report: Report }>(`/exams/${exam.id}/submit`, {
        method: "POST",
        body: JSON.stringify({ autoSubmitted, answers: payload })
      });
      setExam({ ...exam, ...data.exam, status: data.exam.status });
      setReport(data.report);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to submit exam");
    } finally {
      setSubmitting(false);
    }
  }

  const answeredCount = useMemo(() => Object.values(answers).filter((value) => value !== undefined && value !== "").length, [answers]);

  if (error) {
    return (
      <Card className="border-rose-400/40 bg-rose-950/20">
        <p className="text-sm text-rose-200">{error}</p>
      </Card>
    );
  }

  if (!exam || !currentItem) {
    return <Card><p className="text-sm text-muted">Loading exam...</p></Card>;
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_300px]">
      <div className="space-y-5">
        <Card className="sticky top-0 z-10">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={submitted ? (exam.passed ? "good" : "bad") : "info"}>{submitted ? `${exam.scoreScaled}/900` : "In progress"}</Badge>
                <Badge>{exam.mode}</Badge>
                <Badge tone="warn">{answeredCount}/{exam.items.length} answered</Badge>
              </div>
              <div className="mt-3 text-sm text-muted">Question {currentIndex + 1} of {exam.items.length}</div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {!submitted ? <Timer remainingSeconds={remaining} /> : <Badge tone={exam.passed ? "good" : "bad"}>{readinessLabel(exam.readinessLevel)}</Badge>}
              <Button
                variant={marked[currentItem.questionId] ? "secondary" : "ghost"}
                onClick={() => setMarked((prev) => ({ ...prev, [currentItem.questionId]: !prev[currentItem.questionId] }))}
                disabled={submitted}
              >
                <Flag className="h-4 w-4" />
                Review
              </Button>
              <Button onClick={() => submit(false)} disabled={submitted || submitting}>
                <Send className="h-4 w-4" />
                Submit
              </Button>
            </div>
          </div>
          <Progress className="mt-4" value={progress} />
        </Card>

        {report ? <ReportPanel report={report} /> : null}

        <Card>
          <QuestionRenderer
            item={currentItem}
            value={answers[currentItem.questionId]}
            submitted={submitted}
            onChange={(value) => setAnswers((prev) => ({ ...prev, [currentItem.questionId]: value }))}
          />
        </Card>

        <div className="flex items-center justify-between gap-3">
          <Button variant="secondary" onClick={() => goTo(currentIndex - 1)} disabled={currentIndex === 0}>
            <ArrowLeft className="h-4 w-4" />
            Previous
          </Button>
          <Button variant="secondary" onClick={() => goTo(currentIndex + 1)} disabled={currentIndex === exam.items.length - 1}>
            Next
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <aside className="space-y-5">
        <Card>
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-[0.12em] text-muted">Question Palette</h2>
          <QuestionPalette items={exam.items} currentIndex={currentIndex} answers={answers} marked={marked} onSelect={goTo} />
        </Card>
        <Card>
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 text-amber-300" />
            <div>
              <h3 className="text-sm font-semibold text-ink">Exam Pressure</h3>
              <p className="mt-2 text-sm leading-6 text-muted">Answers lock on submit. PBQs and labs use partial credit; unanswered items score zero.</p>
            </div>
          </div>
        </Card>
        <Link href="/" className="block text-sm text-cyan-300 hover:text-cyan-200">Return to dashboard</Link>
      </aside>
    </div>
  );
}

function ReportPanel({ report }: { report: Report }) {
  return (
    <Card className="border-cyan-400/30 bg-cyan-400/10">
      <div className="grid gap-4 md:grid-cols-4">
        <div>
          <div className="text-xs uppercase tracking-[0.12em] text-muted">Scaled</div>
          <div className="mt-1 text-2xl font-semibold text-ink">{report.finalScore}/900</div>
        </div>
        <div>
          <div className="text-xs uppercase tracking-[0.12em] text-muted">Percent</div>
          <div className="mt-1 text-2xl font-semibold text-ink">{report.percentage}%</div>
        </div>
        <div>
          <div className="text-xs uppercase tracking-[0.12em] text-muted">Result</div>
          <div className="mt-1 text-2xl font-semibold text-ink">{report.passFail}</div>
        </div>
        <div>
          <div className="text-xs uppercase tracking-[0.12em] text-muted">Readiness</div>
          <div className="mt-1 text-xl font-semibold text-ink">{readinessLabel(report.readinessLevel)}</div>
        </div>
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {report.feedback?.slice(0, 4).map((item) => (
          <p key={item} className="rounded-md border border-borderline bg-background/60 p-3 text-sm leading-6 text-ink">{item}</p>
        ))}
      </div>
    </Card>
  );
}
