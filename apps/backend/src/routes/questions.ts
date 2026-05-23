import { Router } from "express";
import { z } from "zod";
import { DOMAINS, EXAM_BLUEPRINT, OSI_LAYERS, PROTOCOL_REFERENCES, allocateDomainCounts } from "../data/syllabus.js";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/error.js";
import { generateQuestionDraft } from "../services/aiQuestionEngine.js";

export const questionsRouter = Router();

questionsRouter.get("/syllabus", (_req, res) => {
  res.json({
    exam: EXAM_BLUEPRINT,
    domains: DOMAINS,
    domainAllocationFor90: allocateDomainCounts(90),
    osiLayers: OSI_LAYERS,
    protocolReferences: PROTOCOL_REFERENCES
  });
});

questionsRouter.get(
  "/",
  requireAuth,
  asyncHandler(async (req, res) => {
    const questions = await prisma.question.findMany({
      where: {
        active: true,
        domain: typeof req.query.domain === "string" ? req.query.domain : undefined,
        topic: typeof req.query.topic === "string" ? req.query.topic : undefined
      },
      take: Number(req.query.take ?? 25),
      orderBy: { createdAt: "desc" }
    });
    res.json({ questions });
  })
);

questionsRouter.post(
  "/generate",
  requireAuth,
  asyncHandler(async (req, res) => {
    const input = z
      .object({
        domain: z.string(),
        topic: z.string().optional(),
        type: z
          .enum([
            "MULTIPLE_CHOICE",
            "MULTIPLE_RESPONSE",
            "SCENARIO",
            "DRAG_DROP",
            "MATCHING",
            "PBQ",
            "TROUBLESHOOTING_LAB",
            "CLI_SIMULATION",
            "LOG_ANALYSIS",
            "NETWORK_DIAGRAM",
            "SUBNETTING"
          ])
          .default("MULTIPLE_CHOICE"),
        difficulty: z.enum(["BEGINNER", "INTERMEDIATE", "CERTIFICATION", "HARD_PBQ"]).default("CERTIFICATION")
      })
      .parse(req.body);

    const draft = await generateQuestionDraft(input);
    const question = await prisma.question.create({
      data: {
        ...draft,
        examCode: EXAM_BLUEPRINT.examCode,
        diagram: draft.diagram ?? undefined,
        pbqConfig: draft.pbqConfig ?? undefined
      }
    });
    res.status(201).json({ question });
  })
);
