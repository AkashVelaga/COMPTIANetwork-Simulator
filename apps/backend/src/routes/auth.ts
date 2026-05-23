import bcrypt from "bcrypt";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { currentUser, requireAuth, signToken } from "../middleware/auth.js";
import { asyncHandler, HttpError } from "../middleware/error.js";

export const authRouter = Router();

const authSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(2).optional()
});

authRouter.post(
  "/register",
  asyncHandler(async (req, res) => {
    const input = authSchema.parse(req.body);
    const exists = await prisma.user.findUnique({ where: { email: input.email.toLowerCase() } });
    if (exists) throw new HttpError(409, "Email already registered");

    const user = await prisma.user.create({
      data: {
        email: input.email.toLowerCase(),
        name: input.name ?? "Network+ Candidate",
        passwordHash: await bcrypt.hash(input.password, 12)
      },
      select: { id: true, email: true, name: true, role: true }
    });

    const token = signToken({ id: user.id, email: user.email, role: user.role });
    res.status(201).json({ user, token });
  })
);

authRouter.post(
  "/login",
  asyncHandler(async (req, res) => {
    const input = authSchema.pick({ email: true, password: true }).parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: input.email.toLowerCase() } });
    if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
      throw new HttpError(401, "Invalid email or password");
    }

    const token = signToken({ id: user.id, email: user.email, role: user.role });
    res.json({ user: { id: user.id, email: user.email, name: user.name, role: user.role }, token });
  })
);

authRouter.post(
  "/demo",
  asyncHandler(async (_req, res) => {
    const user = await prisma.user.upsert({
      where: { email: "demo@networkplus.local" },
      update: {},
      create: {
        email: "demo@networkplus.local",
        name: "Demo Candidate",
        passwordHash: await bcrypt.hash("Network+Demo123", 12)
      },
      select: { id: true, email: true, name: true, role: true }
    });
    const token = signToken({ id: user.id, email: user.email, role: user.role });
    res.json({ user, token });
  })
);

authRouter.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = currentUser(req);
    const profile = await prisma.user.findUnique({
      where: { id: user.id },
      select: { id: true, email: true, name: true, role: true, createdAt: true }
    });
    res.json({ user: profile });
  })
);
