export type ApiUser = {
  id: string;
  email: string;
  name: string;
  role: string;
};

export type Question = {
  id: string;
  domain: string;
  topic: string;
  type: QuestionType;
  difficulty: string;
  stem: string;
  scenario?: string;
  commandOutput?: string;
  options: unknown;
  correctAnswer: unknown;
  explanation: Record<string, unknown>;
  pbqConfig?: Record<string, unknown>;
  tags: string[];
};

export type QuestionType =
  | "MULTIPLE_CHOICE"
  | "MULTIPLE_RESPONSE"
  | "SCENARIO"
  | "DRAG_DROP"
  | "MATCHING"
  | "PBQ"
  | "TROUBLESHOOTING_LAB"
  | "CLI_SIMULATION"
  | "LOG_ANALYSIS"
  | "NETWORK_DIAGRAM"
  | "SUBNETTING";

export type ExamItem = {
  id: string;
  questionId: string;
  position: number;
  domain: string;
  type: QuestionType;
  maxPoints: number;
  pointsEarned: number;
  answer?: unknown;
  correct?: boolean;
  markedForReview: boolean;
  timeSpentSeconds: number;
  question: Question;
};

export type Exam = {
  id: string;
  mode: string;
  status: "IN_PROGRESS" | "SUBMITTED" | "AUTO_SUBMITTED";
  totalQuestions: number;
  durationSeconds: number;
  startedAt: string;
  submittedAt?: string;
  scorePercent: number;
  scoreScaled: number;
  passed: boolean;
  readinessLevel: string;
  items: ExamItem[];
  report?: Report;
};

export type Report = {
  id: string;
  finalScore: number;
  percentage: number;
  passFail: string;
  readinessScore: number;
  readinessLevel: string;
  weakestDomains: Array<{ name: string; accuracy: number; attempts: number }>;
  strongestDomains: Array<{ name: string; accuracy: number; attempts: number }>;
  suggestedImprovementAreas: Array<{ name: string; accuracy: number; attempts: number }>;
  recommendedRevisionTopics: string[];
  feedback: string[];
  timeAnalysis: Record<string, number>;
  accuracyAnalysis: Record<string, number>;
  pbqPerformance: Record<string, unknown>;
};

export type Dashboard = {
  user?: ApiUser;
  summary: {
    examsCompleted: number;
    averageScore: number;
    pbqAccuracy: number;
    studyStreak: number;
    rankEstimate: string;
  };
  examHistory: Exam[];
  reports: Report[];
  weakAreas: Array<{ domain: string; topic: string; severity: number; accuracy: number; attempts: number }>;
  topicMastery: Record<string, { attempts: number; accuracy: number }>;
  heatmap: Array<{ topic: string; value: number; attempts: number }>;
};
