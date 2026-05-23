import type { Exam, ExamItem, Question } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { didPass, readinessLevel } from "../utils/scoring.js";

export type GradedItem = ExamItem & {
  question: Question;
};

export async function createReportForExam(exam: Exam, items: GradedItem[]) {
  const domainStats = aggregate(items, (item) => item.domain);
  const topicStats = aggregate(items, (item) => item.question.topic);
  const pbqItems = items.filter((item) => ["PBQ", "TROUBLESHOOTING_LAB", "CLI_SIMULATION", "DRAG_DROP", "MATCHING"].includes(item.type));
  const troubleshootingItems = items.filter((item) =>
    [item.question.topic, item.domain, item.question.stem].join(" ").toLowerCase().includes("troubleshoot")
  );
  const protocolItems = items.filter((item) =>
    [item.question.topic, JSON.stringify(item.question.tags), item.question.stem].join(" ").toLowerCase().match(/port|protocol|tcp|udp|dns|dhcp|ssh|http/)
  );

  const weakestDomains = Object.entries(domainStats)
    .sort(([, a], [, b]) => a.accuracy - b.accuracy)
    .slice(0, 3)
    .map(([name, stat]) => ({ name, ...stat }));
  const strongestDomains = Object.entries(domainStats)
    .sort(([, a], [, b]) => b.accuracy - a.accuracy)
    .slice(0, 3)
    .map(([name, stat]) => ({ name, ...stat }));
  const weakestTopics = Object.entries(topicStats)
    .sort(([, a], [, b]) => a.accuracy - b.accuracy)
    .slice(0, 8)
    .map(([name, stat]) => ({ name, ...stat }));

  const totalSeconds = items.reduce((sum, item) => sum + item.timeSpentSeconds, 0);
  const pbqAccuracy = accuracy(pbqItems);
  const troubleshootingSkillRating = accuracy(troubleshootingItems.length ? troubleshootingItems : items);
  const protocolMemorizationRating = accuracy(protocolItems.length ? protocolItems : items);
  const feedback = buildFeedback(weakestDomains, weakestTopics, pbqAccuracy, troubleshootingSkillRating, protocolMemorizationRating);

  const report = await prisma.report.upsert({
    where: { examId: exam.id },
    update: {
      finalScore: exam.scoreScaled,
      percentage: exam.scorePercent,
      passFail: didPass(exam.scoreScaled) ? "PASS" : "FAIL",
      readinessScore: Number((exam.scorePercent * 0.72 + pbqAccuracy * 0.12 + troubleshootingSkillRating * 0.1 + protocolMemorizationRating * 0.06).toFixed(2)),
      readinessLevel: readinessLevel(exam.scorePercent) as never,
      weakestDomains,
      strongestDomains,
      timeAnalysis: {
        totalSeconds,
        averageSecondsPerQuestion: items.length ? Math.round(totalSeconds / items.length) : 0,
        questionsOverTwoMinutes: items.filter((item) => item.timeSpentSeconds > 120).length
      },
      accuracyAnalysis: {
        overall: exam.scorePercent,
        pbqAccuracy,
        troubleshootingSkillRating,
        protocolMemorizationRating
      },
      topicBreakdown: Object.entries(topicStats).map(([topic, stat]) => ({ topic, ...stat })),
      suggestedImprovementAreas: weakestTopics,
      recommendedStudyPlan: buildStudyPlan(weakestTopics, "7-day crash plan"),
      recommendedRevisionTopics: weakestTopics.map((item) => item.name),
      pbqPerformance: {
        attempted: pbqItems.length,
        accuracy: pbqAccuracy,
        missedObjectives: pbqItems.filter((item) => !item.correct).map((item) => item.question.topic)
      },
      troubleshootingSkillRating,
      protocolMemorizationRating,
      feedback
    },
    create: {
      userId: exam.userId,
      examId: exam.id,
      finalScore: exam.scoreScaled,
      percentage: exam.scorePercent,
      passFail: didPass(exam.scoreScaled) ? "PASS" : "FAIL",
      readinessScore: Number((exam.scorePercent * 0.72 + pbqAccuracy * 0.12 + troubleshootingSkillRating * 0.1 + protocolMemorizationRating * 0.06).toFixed(2)),
      readinessLevel: readinessLevel(exam.scorePercent) as never,
      weakestDomains,
      strongestDomains,
      timeAnalysis: {
        totalSeconds,
        averageSecondsPerQuestion: items.length ? Math.round(totalSeconds / items.length) : 0,
        questionsOverTwoMinutes: items.filter((item) => item.timeSpentSeconds > 120).length
      },
      accuracyAnalysis: {
        overall: exam.scorePercent,
        pbqAccuracy,
        troubleshootingSkillRating,
        protocolMemorizationRating
      },
      topicBreakdown: Object.entries(topicStats).map(([topic, stat]) => ({ topic, ...stat })),
      suggestedImprovementAreas: weakestTopics,
      recommendedStudyPlan: buildStudyPlan(weakestTopics, "7-day crash plan"),
      recommendedRevisionTopics: weakestTopics.map((item) => item.name),
      pbqPerformance: {
        attempted: pbqItems.length,
        accuracy: pbqAccuracy,
        missedObjectives: pbqItems.filter((item) => !item.correct).map((item) => item.question.topic)
      },
      troubleshootingSkillRating,
      protocolMemorizationRating,
      feedback
    }
  });

  await updateWeakAreas(exam.userId, topicStats, items);
  await updateDashboardAnalytics(exam.userId);
  return report;
}

export async function updateDashboardAnalytics(userId: string) {
  const exams = await prisma.exam.findMany({
    where: { userId, status: { in: ["SUBMITTED", "AUTO_SUBMITTED"] } },
    orderBy: { submittedAt: "desc" },
    take: 20,
    include: { items: { include: { question: true } } }
  });
  const reports = await prisma.report.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 20 });
  const pbqResults = await prisma.pBQResult.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 50 });

  const averageScore = exams.length ? round(exams.reduce((sum, exam) => sum + exam.scorePercent, 0) / exams.length) : 0;
  const pbqAccuracy = pbqResults.length ? round((pbqResults.reduce((sum, result) => sum + result.score / result.maxScore, 0) / pbqResults.length) * 100) : 0;
  const allItems = exams.flatMap((exam) => exam.items);
  const topicMastery = aggregate(allItems as GradedItem[], (item) => item.question.topic);
  const heatmap = Object.entries(topicMastery).map(([topic, stat]) => ({
    topic,
    value: stat.accuracy,
    attempts: stat.attempts
  }));
  const rankEstimate = averageScore >= 88 ? "Top 10% readiness" : averageScore >= 78 ? "Likely pass cohort" : averageScore >= 65 ? "Needs focused revision" : "Foundation building";

  const analytics = await prisma.analytics.create({
    data: {
      userId,
      window: "last-20-exams",
      averageScore,
      pbqAccuracy,
      troubleshooting: reports[0]?.troubleshootingSkillRating ?? 0,
      protocolMemory: reports[0]?.protocolMemorizationRating ?? 0,
      studyStreak: calculateStudyStreak(exams.map((exam) => exam.startedAt)),
      heatmap,
      topicMastery,
      rankEstimate
    }
  });

  await prisma.leaderboard.upsert({
    where: { userId },
    update: {
      bestScore: Math.max(...exams.map((exam) => exam.scoreScaled), 100),
      averageScore,
      examsCompleted: exams.length,
      rankEstimate
    },
    create: {
      userId,
      displayName: "Network+ Candidate",
      bestScore: Math.max(...exams.map((exam) => exam.scoreScaled), 100),
      averageScore,
      examsCompleted: exams.length,
      rankEstimate
    }
  });

  return analytics;
}

export async function getDashboard(userId: string) {
  const [user, exams, reports, weakAreas, analytics, leaderboard] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { id: true, name: true, email: true, createdAt: true } }),
    prisma.exam.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 10 }),
    prisma.report.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 5 }),
    prisma.weakArea.findMany({ where: { userId }, orderBy: [{ severity: "desc" }, { lastSeenAt: "desc" }], take: 10 }),
    prisma.analytics.findFirst({ where: { userId }, orderBy: { createdAt: "desc" } }),
    prisma.leaderboard.findUnique({ where: { userId } })
  ]);

  return {
    user,
    summary: {
      examsCompleted: exams.filter((exam) => exam.status !== "IN_PROGRESS").length,
      averageScore: analytics?.averageScore ?? 0,
      pbqAccuracy: analytics?.pbqAccuracy ?? 0,
      studyStreak: analytics?.studyStreak ?? 0,
      rankEstimate: analytics?.rankEstimate ?? leaderboard?.rankEstimate ?? "Unranked"
    },
    examHistory: exams,
    reports,
    weakAreas,
    topicMastery: analytics?.topicMastery ?? {},
    heatmap: analytics?.heatmap ?? []
  };
}

function aggregate<T extends { pointsEarned: number; maxPoints: number }>(items: T[], key: (item: T) => string) {
  const stats: Record<string, { attempts: number; pointsEarned: number; maxPoints: number; accuracy: number }> = {};
  for (const item of items) {
    const name = key(item);
    stats[name] ??= { attempts: 0, pointsEarned: 0, maxPoints: 0, accuracy: 0 };
    stats[name].attempts += 1;
    stats[name].pointsEarned += item.pointsEarned;
    stats[name].maxPoints += item.maxPoints;
  }
  for (const stat of Object.values(stats)) {
    stat.accuracy = stat.maxPoints ? round((stat.pointsEarned / stat.maxPoints) * 100) : 0;
  }
  return stats;
}

function accuracy(items: Array<{ pointsEarned: number; maxPoints: number }>) {
  const maxPoints = items.reduce((sum, item) => sum + item.maxPoints, 0);
  return maxPoints ? round((items.reduce((sum, item) => sum + item.pointsEarned, 0) / maxPoints) * 100) : 0;
}

function buildFeedback(
  weakestDomains: Array<{ name: string; accuracy: number }>,
  weakestTopics: Array<{ name: string; accuracy: number }>,
  pbqAccuracy: number,
  troubleshooting: number,
  protocolMemory: number
) {
  const feedback = [];
  const weakestTopicNames = weakestTopics.map((topic) => topic.name.toLowerCase());
  if (weakestTopicNames.some((topic) => topic.includes("subnet"))) feedback.push("You are weak in subnetting. Practice CIDR, block size, usable ranges, and broadcast calculations under a timer.");
  if (troubleshooting < 70) feedback.push("You struggle with troubleshooting questions. Use OSI-layer isolation and confirm symptoms before selecting fixes.");
  if (weakestTopicNames.some((topic) => topic.includes("routing"))) feedback.push("You need improvement in routing protocols and default-route diagnosis.");
  if (weakestTopicNames.some((topic) => topic.includes("wireless"))) feedback.push("Wireless security concepts require revision, especially enterprise authentication and encryption choices.");
  if (protocolMemory < 75) feedback.push("Protocol and port memorization needs more repetition.");
  if (pbqAccuracy < 70) feedback.push("PBQ performance is below exam-ready level. Practice ACLs, VLANs, DNS, DHCP, and CLI labs.");
  if (!feedback.length && weakestDomains[0]) feedback.push(`Your closest improvement area is ${weakestDomains[0].name}; push this above 80% for stronger exam readiness.`);
  return feedback;
}

function buildStudyPlan(weakestTopics: Array<{ name: string; accuracy: number }>, title: string) {
  const focus = weakestTopics.length ? weakestTopics : [{ name: "Subnetting", accuracy: 0 }, { name: "Ports and Protocols", accuracy: 0 }, { name: "Troubleshooting", accuracy: 0 }];
  return {
    title,
    days: Array.from({ length: 7 }, (_, index) => ({
      day: index + 1,
      focus: focus[index % focus.length].name,
      tasks: [
        "Review the syllabus objective and protocol facts.",
        "Complete 25 timed questions.",
        "Do one PBQ or CLI simulation.",
        "Write down missed-answer patterns."
      ]
    }))
  };
}

async function updateWeakAreas(userId: string, topicStats: Record<string, { attempts: number; accuracy: number }>, items: GradedItem[]) {
  const topicDomain = new Map(items.map((item) => [item.question.topic, item.domain]));
  for (const [topic, stat] of Object.entries(topicStats)) {
    if (stat.accuracy >= 80) continue;
    await prisma.weakArea.upsert({
      where: {
        userId_domain_topic: {
          userId,
          domain: topicDomain.get(topic) ?? "Unknown",
          topic
        }
      },
      update: {
        attempts: { increment: stat.attempts },
        accuracy: stat.accuracy,
        severity: round(100 - stat.accuracy),
        lastSeenAt: new Date()
      },
      create: {
        userId,
        domain: topicDomain.get(topic) ?? "Unknown",
        topic,
        attempts: stat.attempts,
        accuracy: stat.accuracy,
        severity: round(100 - stat.accuracy)
      }
    });
  }
}

function calculateStudyStreak(dates: Date[]) {
  const uniqueDays = new Set(dates.map((date) => date.toISOString().slice(0, 10)));
  let streak = 0;
  const cursor = new Date();
  while (uniqueDays.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function round(value: number) {
  return Number(value.toFixed(2));
}
