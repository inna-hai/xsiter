import { execSync } from "child_process";
import { PrismaClient } from "@prisma/client";
import path from "path";
import fs from "fs";

const workerId = process.env.VITEST_POOL_ID || process.env.VITEST_WORKER_ID || "0";
const TEST_DB_PATH = path.join(__dirname, `test-${workerId}.db`);
process.env.DATABASE_URL = `file:${TEST_DB_PATH}`;
process.env.JWT_SECRET = "test-secret-key-for-testing";
process.env.NODE_ENV = "test";

// Fresh DB for each test run
beforeAll(async () => {
  if (fs.existsSync(TEST_DB_PATH)) fs.unlinkSync(TEST_DB_PATH);
  execSync("npx prisma db push --skip-generate", {
    cwd: path.join(__dirname, ".."),
    env: { ...process.env, DATABASE_URL: `file:${TEST_DB_PATH}` },
    stdio: "pipe",
  });
});

afterAll(() => {
  if (fs.existsSync(TEST_DB_PATH)) fs.unlinkSync(TEST_DB_PATH);
});

export function getTestPrisma() {
  return new PrismaClient({
    datasources: { db: { url: `file:${TEST_DB_PATH}` } },
  });
}
