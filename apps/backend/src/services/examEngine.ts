import type { Difficulty, Exam, ExamItem, Prisma, Question, QuestionType } from "@prisma/client";
import { allocateDomainCounts, DOMAINS, EXAM_BLUEPRINT } from "../data/syllabus.js";
import { prisma } from "../lib/prisma.js";
import { compareAnswers, didPass, percentScore, readinessLevel, calculateScaledScore } from "../utils/scoring.js";
import { createReportForExam, type GradedItem } from "./analyticsEngine.js";
import { generateQuestionDraft } from "./aiQuestionEngine.js";

type CreateExamInput = {
  mode?: "CERTIFICATION" | "PRACTICE" | "PBQ" | "ADAPTIVE";
  totalQuestions?: number;
  difficulty?: Difficulty;
};

type SubmittedAnswer = {
  questionId: string;
  answer?: unknown;
  timeSpentSeconds?: number;
  markedForReview?: boolean;
};

export async function createExam(userId: string, input: CreateExamInput = {}) {
  const totalQuestions = input.totalQuestions ?? EXAM_BLUEPRINT.totalQuestions;
  const mode = input.mode ?? "CERTIFICATION";
  const difficulty = input.difficulty ?? "CERTIFICATION";
  const weakAreas = await prisma.weakArea.findMany({ where: { userId }, orderBy: { severity: "desc" }, take: 10 });
  const weakTopics = weakAreas.map((area) => area.topic);
  const selectedQuestionIds: string[] = [];
  const items: Array<{ questionId: string; position: number; domain: string; type: QuestionType; maxPoints: number }> = [];
  const domainCounts = allocateDomainCounts(totalQuestions);
  const typeQueue = buildTypeQueue(totalQuestions, mode);
  let position = 1;

  const orderedDomains = [...domainCounts].sort((a, b) => {
    const aWeak = weakAreas.some((area) => area.domain === a.name) ? -1 : 0;
    const bWeak = weakAreas.some((area) => area.domain === b.name) ? -1 : 0;
    return aWeak - bWeak;
  });

  for (const domainCount of orderedDomains) {
    const domain = DOMAINS.find((item) => item.name === domainCount.name) ?? DOMAINS[0];
    for (let i = 0; i < domainCount.count; i += 1) {
      const type = typeQueue[position - 1] ?? "MULTIPLE_CHOICE";
      const topic = weakTopics.find((weakTopic) => domain.topics.includes(weakTopic)) ?? domain.topics[(i + position) % domain.topics.length];
      const question = await getOrCreateQuestion({
        domain: domain.name,
        topic,
        type,
        difficulty: mode === "PBQ" ? "HARD_PBQ" : difficulty,
        weakTopics,
        selectedQuestionIds
      });
      selectedQuestionIds.push(question.id);
      items.push({
        questionId: question.id,
        position,
        domain: domain.name,
        type: question.type,
        maxPoints: maxPointsForType(question.type)
      });
      position += 1;
    }
  }

  items.sort((a, b) => a.position - b.position);

  return prisma.exam.create({
    data: {
      userId,
      mode,
      totalQuestions,
      durationSeconds: mode === "PRACTICE" ? totalQuestions * 90 : EXAM_BLUEPRINT.durationSeconds,
      items: {
        create: items.map((item, index) => ({
          ...item,
          position: index + 1
        }))
      }
    },
    include: {
      items: {
        orderBy: { position: "asc" },
        include: { question: true }
      }
    }
  });
}

export async function submitExam(userId: string, examId: string, submittedAnswers: SubmittedAnswer[], autoSubmitted = false) {
  const exam = await prisma.exam.findFirst({
    where: { id: examId, userId },
    include: { items: { include: { question: true }, orderBy: { position: "asc" } } }
  });

  if (!exam) throw new Error("Exam not found");
  if (exam.status !== "IN_PROGRESS") throw new Error("Exam has already been submitted");

  const answerMap = new Map(submittedAnswers.map((answer) => [answer.questionId, answer]));
  const graded: GradedItem[] = [];

  await prisma.answer.deleteMany({ where: { examId } });

  for (const item of exam.items) {
    const submitted = answerMap.get(item.questionId);
    const grade = gradeQuestion(item.question, submitted?.answer);
    const updated = await prisma.examItem.update({
      where: { id: item.id },
      data: {
        answer: toJson(submitted?.answer ?? null),
        correct: grade.pointsEarned === item.maxPoints,
        pointsEarned: grade.pointsEarned,
        timeSpentSeconds: submitted?.timeSpentSeconds ?? 0,
        markedForReview: submitted?.markedForReview ?? false
      },
      include: { question: true }
    });

    await prisma.answer.create({
      data: {
        userId,
        examId,
        questionId: item.questionId,
        answer: toJson(submitted?.answer ?? null),
        isCorrect: grade.pointsEarned === item.maxPoints,
        pointsEarned: grade.pointsEarned,
        maxPoints: item.maxPoints,
        timeSpentSeconds: submitted?.timeSpentSeconds ?? 0,
        markedForReview: submitted?.markedForReview ?? false
      }
    });

    if (["PBQ", "TROUBLESHOOTING_LAB", "CLI_SIMULATION", "DRAG_DROP", "MATCHING"].includes(item.type)) {
      await prisma.pBQResult.create({
        data: {
          userId,
          examId,
          questionId: item.questionId,
          labType: item.question.type,
          score: grade.pointsEarned,
          maxScore: item.maxPoints,
          stepsCompleted: grade.stepsCompleted,
          missedObjectives: grade.missedObjectives
        }
      });
    }

    graded.push(updated);
  }

  const pointsEarned = graded.reduce((sum, item) => sum + item.pointsEarned, 0);
  const maxPoints = graded.reduce((sum, item) => sum + item.maxPoints, 0);
  const scorePercent = percentScore(pointsEarned, maxPoints);
  const scoreScaled = calculateScaledScore({ pointsEarned, maxPoints });

  const updatedExam = await prisma.exam.update({
    where: { id: exam.id },
    data: {
      status: autoSubmitted ? "AUTO_SUBMITTED" : "SUBMITTED",
      submittedAt: new Date(),
      scoreRaw: pointsEarned,
      scorePercent,
      scoreScaled,
      passed: didPass(scoreScaled),
      readinessLevel: readinessLevel(scorePercent) as never
    }
  });

  const report = await createReportForExam(updatedExam, graded);
  return { exam: updatedExam, report, gradedItems: graded };
}

export async function getExamForUser(userId: string, examId: string) {
  return prisma.exam.findFirst({
    where: { id: examId, userId },
    include: {
      items: {
        orderBy: { position: "asc" },
        include: {
          question: true
        }
      },
      report: true
    }
  });
}

export async function getExamHistory(userId: string) {
  return prisma.exam.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 25,
    include: { report: true }
  });
}

async function getOrCreateQuestion(input: {
  domain: string;
  topic: string;
  type: QuestionType;
  difficulty: Difficulty;
  weakTopics: string[];
  selectedQuestionIds: string[];
}) {
  const existing = await prisma.question.findFirst({
    where: {
      active: true,
      domain: input.domain,
      id: { notIn: input.selectedQuestionIds },
      OR: [{ type: input.type }, { topic: input.topic }]
    },
    orderBy: [{ generatedByAi: "asc" }, { createdAt: "asc" }]
  });
  if (existing) return existing;

  const draft = await generateQuestionDraft(input);
  return prisma.question.create({
    data: {
      examCode: EXAM_BLUEPRINT.examCode,
      domain: draft.domain,
      topic: draft.topic,
      type: draft.type,
      difficulty: draft.difficulty,
      stem: draft.stem,
      scenario: draft.scenario,
      commandOutput: draft.commandOutput,
      diagram: draft.diagram ?? undefined,
      options: draft.options,
      correctAnswer: draft.correctAnswer,
      explanation: draft.explanation,
      pbqConfig: draft.pbqConfig ?? undefined,
      tags: draft.tags,
      generatedByAi: draft.generatedByAi
    }
  });
}

function buildTypeQueue(total: number, mode: string): QuestionType[] {
  if (mode === "PBQ") return Array.from({ length: total }, (_, index) => (index % 3 === 0 ? "PBQ" : "TROUBLESHOOTING_LAB") as QuestionType);
  const pbqCount = Math.max(4, Math.round(total * 0.07));
  const queue: QuestionType[] = [];
  for (let i = 0; i < pbqCount; i += 1) queue.push(i % 2 === 0 ? "PBQ" : "TROUBLESHOOTING_LAB");
  const mix: QuestionType[] = ["MULTIPLE_CHOICE", "SCENARIO", "MULTIPLE_RESPONSE", "LOG_ANALYSIS", "CLI_SIMULATION", "SUBNETTING", "DRAG_DROP", "MATCHING", "NETWORK_DIAGRAM"];
  while (queue.length < total) queue.push(mix[queue.length % mix.length]);
  return queue;
}

function gradeQuestion(question: Question, answer: unknown) {
  const maxPoints = maxPointsForType(question.type);
  if (answer === undefined || answer === null || answer === "") {
    return { pointsEarned: 0, stepsCompleted: [], missedObjectives: ["No answer submitted"] };
  }

  if (["PBQ", "TROUBLESHOOTING_LAB", "DRAG_DROP", "MATCHING"].includes(question.type)) {
    const partial = partialScore(question.correctAnswer, answer, maxPoints);
    return partial;
  }

  const correct = compareAnswers(question.correctAnswer, answer);
  return {
    pointsEarned: correct ? maxPoints : 0,
    stepsCompleted: correct ? ["Correct answer selected"] : [],
    missedObjectives: correct ? [] : ["Selected answer did not match expected objective"]
  };
}

function partialScore(expected: Prisma.JsonValue, actual: unknown, maxPoints: number) {
  const expectedUnits = flattenAnswer(expected);
  const actualUnits = new Set(flattenAnswer(actual));
  const completed = expectedUnits.filter((unit) => actualUnits.has(unit));
  const missed = expectedUnits.filter((unit) => !actualUnits.has(unit));
  const pointsEarned = expectedUnits.length ? Number(((completed.length / expectedUnits.length) * maxPoints).toFixed(2)) : 0;
  return {
    pointsEarned,
    stepsCompleted: completed,
    missedObjectives: missed
  };
}

function flattenAnswer(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(flattenAnswer);
  if (value && typeof value === "object") {
    return Object.entries(value as Record<string, unknown>).flatMap(([key, item]) => {
      if (Array.isArray(item)) return item.map((entry) => `${key}:${String(entry).toLowerCase()}`);
      if (item && typeof item === "object") return flattenAnswer(item).map((entry) => `${key}:${entry}`);
      return [`${key}:${String(item).toLowerCase()}`];
    });
  }
  return [String(value).toLowerCase()];
}

function maxPointsForType(type: QuestionType) {
  if (["PBQ", "TROUBLESHOOTING_LAB"].includes(type)) return 3;
  if (["DRAG_DROP", "MATCHING", "CLI_SIMULATION", "NETWORK_DIAGRAM"].includes(type)) return 2;
  return 1;
}

function toJson(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}
