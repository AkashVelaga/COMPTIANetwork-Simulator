import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/error.js";
import { runTerminalCommand, terminalScenarios } from "../services/terminalSimulator.js";

export const terminalRouter = Router();

terminalRouter.use(requireAuth);

terminalRouter.get("/scenarios", (_req, res) => {
  res.json({ scenarios: terminalScenarios });
});

terminalRouter.post(
  "/run",
  asyncHandler(async (req, res) => {
    const input = z
      .object({
        scenarioId: z.string(),
        command: z.string().min(1)
      })
      .parse(req.body);
    res.json(runTerminalCommand(input.scenarioId, input.command));
  })
);
