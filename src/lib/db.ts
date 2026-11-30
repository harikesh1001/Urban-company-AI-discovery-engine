import { PrismaClient } from "@prisma/client";
import fs from "fs";
import path from "path";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export function resolveDatabaseUrl(): string {
  const envUrl = process.env.DATABASE_URL;

  // On Vercel / AWS Lambda / Serverless environments
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    const tmpDbPath = path.join("/tmp", "dev.db");

    // Copy to writable /tmp if not already present or if empty
    if (!fs.existsSync(tmpDbPath) || fs.statSync(tmpDbPath).size === 0) {
      const candidates = [
        path.join(process.cwd(), "prisma", "dev.db"),
        path.join(__dirname, "..", "prisma", "dev.db"),
        path.join(__dirname, "..", "..", "prisma", "dev.db"),
        path.join(process.cwd(), ".next", "server", "prisma", "dev.db"),
        path.join(process.cwd(), "dev.db"),
      ];

      let copied = false;
      for (const candidate of candidates) {
        if (fs.existsSync(candidate) && fs.statSync(candidate).size > 0) {
          try {
            fs.copyFileSync(candidate, tmpDbPath);
            copied = true;
            console.log(`[db] Bundled database copied from ${candidate} to ${tmpDbPath}`);
            break;
          } catch (e) {
            console.warn(`[db] Failed copying from ${candidate}:`, e);
          }
        }
      }

      // If candidates missing, restore from base64 backup
      if (!copied) {
        const backupCandidates = [
          path.join(process.cwd(), "prisma", "dev.db.b64"),
          path.join(__dirname, "..", "prisma", "dev.db.b64"),
          path.join(process.cwd(), ".next", "server", "prisma", "dev.db.b64"),
        ];

        for (const b64Path of backupCandidates) {
          if (fs.existsSync(b64Path)) {
            try {
              const b64Data = fs.readFileSync(b64Path, "utf-8").trim();
              fs.writeFileSync(tmpDbPath, Buffer.from(b64Data, "base64"));
              console.log(`[db] Restored database from base64 backup (${b64Path}) to ${tmpDbPath}`);
              copied = true;
              break;
            } catch (e) {
              console.error(`[db] Base64 database restoration failed:`, e);
            }
          }
        }
      }
    }

    if (fs.existsSync(tmpDbPath) && fs.statSync(tmpDbPath).size > 0) {
      return `file:${tmpDbPath}`;
    }
  }

  // If custom DATABASE_URL provided and not relative file
  if (envUrl && !envUrl.startsWith("file:.")) {
    return envUrl;
  }

  // In local development, resolve absolute path to prisma/dev.db
  const localDb = path.join(process.cwd(), "prisma", "dev.db");
  if (fs.existsSync(localDb)) {
    return `file:${localDb}`;
  }

  return envUrl || "file:./prisma/dev.db";
}

function createPrismaClient(): PrismaClient {
  const dbUrl = resolveDatabaseUrl();
  return new PrismaClient({
    datasources: {
      db: {
        url: dbUrl,
      },
    },
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });
}

export const db = globalForPrisma.prisma ?? createPrismaClient();
export const prisma = db;

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
