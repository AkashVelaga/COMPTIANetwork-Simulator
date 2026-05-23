import { EXAM_BLUEPRINT } from "../data/syllabus.js";

export type GradeInput = {
  pointsEarned: number;
  maxPoints: number;
  pbqPointsEarned?: number;
  pbqMaxPoints?: number;
};

export function calculateScaledScore({ pointsEarned, maxPoints }: GradeInput) {
  if (maxPoints <= 0) return EXAM_BLUEPRINT.minScaledScore;
  const percent = Math.max(0, Math.min(1, pointsEarned / maxPoints));
  return Math.round(EXAM_BLUEPRINT.minScaledScore + percent * (EXAM_BLUEPRINT.maxScaledScore - EXAM_BLUEPRINT.minScaledScore));
}

export function percentScore(pointsEarned: number, maxPoints: number) {
  return maxPoints <= 0 ? 0 : Number(((pointsEarned / maxPoints) * 100).toFixed(2));
}

export function didPass(scaledScore: number) {
  return scaledScore >= EXAM_BLUEPRINT.passingScaledScore;
}

export function readinessLevel(percent: number) {
  if (percent >= 90) return "HIGH_PROBABILITY_PASS";
  if (percent >= 82) return "EXAM_READY";
  if (percent >= 74) return "NEAR_EXAM_READY";
  if (percent >= 58) return "INTERMEDIATE";
  return "BEGINNER";
}

export function compareAnswers(expected: unknown, actual: unknown) {
  return canonicalize(expected) === canonicalize(actual);
}

function canonicalize(value: unknown): string {
  if (Array.isArray(value)) return JSON.stringify([...value].sort());
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, item]) => [key, Array.isArray(item) ? [...item].sort() : item]);
    return JSON.stringify(entries);
  }
  return JSON.stringify(value);
}
