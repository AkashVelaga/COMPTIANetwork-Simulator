import bcrypt from "bcrypt";
import { Prisma, PrismaClient } from "@prisma/client";
import { seedQuestions } from "../src/data/seedQuestions.js";

const prisma = new PrismaClient();

async function main() {
  const demo = await prisma.user.upsert({
    where: { email: "demo@networkplus.local" },
    update: {},
    create: {
      email: "demo@networkplus.local",
      name: "Demo Candidate",
      passwordHash: await bcrypt.hash("Network+Demo123", 12)
    }
  });

  for (const question of seedQuestions) {
    const existing = await prisma.question.findFirst({ where: { stem: question.stem } });
    if (existing) continue;
    await prisma.question.create({
      data: {
        examCode: "N10-009",
        domain: question.domain,
        topic: question.topic,
        type: question.type,
        difficulty: question.difficulty,
        stem: question.stem,
        scenario: question.scenario,
        commandOutput: question.commandOutput,
        diagram: jsonOrUndefined(question.diagram),
        options: toJson(question.options),
        correctAnswer: toJson(question.correctAnswer),
        explanation: toJson(question.explanation),
        pbqConfig: jsonOrUndefined(question.pbqConfig),
        tags: toJson(question.tags),
        source: "prompt-syllabus",
        generatedByAi: false
      }
    });
  }

  console.log(`Seed complete. Demo user: ${demo.email}. Seed question library: ${seedQuestions.length}.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

function toJson(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}

function jsonOrUndefined(value: unknown): Prisma.InputJsonValue | undefined {
  return value === undefined ? undefined : toJson(value);
}
