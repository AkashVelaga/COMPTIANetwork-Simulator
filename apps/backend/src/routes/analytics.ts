import { Router } from "express";
import { currentUser, requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/error.js";
import { getDashboard, updateDashboardAnalytics } from "../services/analyticsEngine.js";

export const analyticsRouter = Router();

analyticsRouter.use(requireAuth);

analyticsRouter.get(
  "/dashboard",
  asyncHandler(async (req, res) => {
    const dashboard = await getDashboard(currentUser(req).id);
    res.json(dashboard);
  })
);

analyticsRouter.post(
  "/refresh",
  asyncHandler(async (req, res) => {
    const analytics = await updateDashboardAnalytics(currentUser(req).id);
    res.json({ analytics });
  })
);
