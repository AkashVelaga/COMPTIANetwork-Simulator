import { Router } from "express";
import { z } from "zod";
import { currentUser, requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/error.js";
import { prisma } from "../lib/prisma.js";

export const studyPlansRouter = Router();

studyPlansRouter.use(requireAuth);

studyPlansRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const plans = await prisma.studyPlan.findMany({ where: { userId: currentUser(req).id }, orderBy: { createdAt: "desc" } });
    res.json({ plans });
  })
);

studyPlansRouter.post(
  "/generate",
  asyncHandler(async (req, res) => {
    const input = z.object({ planType: z.enum(["7_DAY_CRASH", "30_DAY_MASTERY"]).default("7_DAY_CRASH") }).parse(req.body);
    const weakAreas = await prisma.weakArea.findMany({ where: { userId: currentUser(req).id }, orderBy: { severity: "desc" }, take: 10 });
    const length = input.planType === "30_DAY_MASTERY" ? 30 : 7;
    const defaultFocus = ["Subnetting", "Ports and Protocols", "Troubleshooting", "Wireless Encryption", "Routing Protocols", "VLANs"];
    const focus = weakAreas.length ? weakAreas.map((area) => area.topic) : defaultFocus;
    const plan = await prisma.studyPlan.create({
      data: {
        userId: currentUser(req).id,
        planType: input.planType,
        title: input.planType === "30_DAY_MASTERY" ? "30-day Network+ mastery plan" : "7-day Network+ crash plan",
        focus,
        days: Array.from({ length }, (_, index) => ({
          day: index + 1,
          focus: focus[index % focus.length],
          drill: index % 3 === 0 ? "Timed subnetting and protocol recall" : index % 3 === 1 ? "Scenario questions and log analysis" : "PBQ lab and CLI troubleshooting",
          target: "Score 80% or higher before moving on"
        }))
      }
    });
    res.status(201).json({ plan });
  })
);
