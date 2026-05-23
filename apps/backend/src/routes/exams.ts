import { Router } from "express";
import { z } from "zod";
import { currentUser, requireAuth } from "../middleware/auth.js";
import { asyncHandler, HttpError } from "../middleware/error.js";
import { createExam, getExamForUser, getExamHistory, submitExam } from "../services/examEngine.js";

export const examsRouter = Router();

examsRouter.use(requireAuth);

examsRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const input = z
      .object({
        mode: z.enum(["CERTIFICATION", "PRACTICE", "PBQ", "ADAPTIVE"]).optional(),
        totalQuestions: z.number().int().min(5).max(90).optional(),
        difficulty: z.enum(["BEGINNER", "INTERMEDIATE", "CERTIFICATION", "HARD_PBQ"]).optional()
      })
      .parse(req.body);
    const exam = await createExam(currentUser(req).id, input);
    res.status(201).json({ exam });
  })
);

examsRouter.get(
  "/history",
  asyncHandler(async (req, res) => {
    const exams = await getExamHistory(currentUser(req).id);
    res.json({ exams });
  })
);

examsRouter.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const exam = await getExamForUser(currentUser(req).id, req.params.id);
    if (!exam) throw new HttpError(404, "Exam not found");
    res.json({ exam });
  })
);

examsRouter.post(
  "/:id/submit",
  asyncHandler(async (req, res) => {
    const input = z
      .object({
        autoSubmitted: z.boolean().optional().default(false),
        answers: z.array(
          z.object({
            questionId: z.string(),
            answer: z.unknown(),
            timeSpentSeconds: z.number().int().min(0).optional(),
            markedForReview: z.boolean().optional()
          })
        )
      })
      .parse(req.body);
    const result = await submitExam(currentUser(req).id, req.params.id, input.answers, input.autoSubmitted);
    res.json(result);
  })
);
