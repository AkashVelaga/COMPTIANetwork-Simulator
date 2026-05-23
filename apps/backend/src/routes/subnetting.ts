import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/error.js";
import { generateSubnetProblem, gradeSubnetAnswer } from "../services/subnettingService.js";

export const subnettingRouter = Router();

subnettingRouter.use(requireAuth);

subnettingRouter.post("/generate", (_req, res) => {
  res.json({ problem: generateSubnetProblem() });
});

subnettingRouter.post(
  "/grade",
  asyncHandler(async (req, res) => {
    const input = z
      .object({
        problem: z.any(),
        answer: z.any()
      })
      .parse(req.body);
    res.json(gradeSubnetAnswer(input.problem, input.answer));
  })
);
