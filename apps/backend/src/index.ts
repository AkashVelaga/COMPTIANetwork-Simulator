import cors from "cors";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env.js";
import { analyticsRouter } from "./routes/analytics.js";
import { authRouter } from "./routes/auth.js";
import { examsRouter } from "./routes/exams.js";
import { questionsRouter } from "./routes/questions.js";
import { studyPlansRouter } from "./routes/studyPlans.js";
import { subnettingRouter } from "./routes/subnetting.js";
import { terminalRouter } from "./routes/terminal.js";
import { errorHandler } from "./middleware/error.js";

const app = express();

app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
app.use(express.json({ limit: "2mb" }));
app.use(morgan("dev"));
app.use(
  rateLimit({
    windowMs: 60_000,
    limit: 240,
    standardHeaders: true,
    legacyHeaders: false
  })
);

app.get("/health", (_req, res) => {
  res.json({ ok: true, name: "CompTIA Network+ Master Simulator API" });
});

app.use("/api/auth", authRouter);
app.use("/api/questions", questionsRouter);
app.use("/api/exams", examsRouter);
app.use("/api/analytics", analyticsRouter);
app.use("/api/subnetting", subnettingRouter);
app.use("/api/terminal", terminalRouter);
app.use("/api/study-plans", studyPlansRouter);
app.use(errorHandler);

app.listen(env.PORT, () => {
  console.log(`Network+ Master Simulator API listening on http://localhost:${env.PORT}`);
});
