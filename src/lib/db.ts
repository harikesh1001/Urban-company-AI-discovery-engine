import { PrismaClient } from "@prisma/client";
import fs from "fs";
import path from "path";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/**
 * Custom error class for database isolation boundary violations.
 */
export class DatabaseIsolationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DatabaseIsolationError";
  }
}

/**
 * Finds the canonical workspace root for urban-company-discovery-engine.
 * Ensures the workspace boundary is strictly anchored and cannot escape
 * to parent directories or other projects.
 */
export function findWorkspaceRoot(startDir?: string): string {
  // If startDir provided, probe from there
  let curr = path.resolve(startDir || __dirname);
  const checkedDirs: string[] = [];

  while (true) {
    checkedDirs.push(curr);
    const pkgPath = path.join(curr, "package.json");
    if (fs.existsSync(pkgPath)) {
      try {
        const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf-8"));
        if (pkg.name === "urban-company-discovery-engine") {
          return curr;
        }
      } catch {
        // Continue searching
      }
    }
    const parent = path.dirname(curr);
    if (parent === curr) {
      break;
    }
    curr = parent;
  }

  // Check process.cwd()
  const cwd = path.resolve(process.cwd());
  const cwdPkg = path.join(cwd, "package.json");
  if (fs.existsSync(cwdPkg)) {
    try {
      const pkg = JSON.parse(fs.readFileSync(cwdPkg, "utf-8"));
      if (pkg.name === "urban-company-discovery-engine") {
        return cwd;
      }
    } catch {
      // Continue
    }
  }

  // Check if cwd has an urban-company-discovery-engine subfolder
  const subPkg = path.join(cwd, "urban-company-discovery-engine", "package.json");
  if (fs.existsSync(subPkg)) {
    try {
      const pkg = JSON.parse(fs.readFileSync(subPkg, "utf-8"));
      if (pkg.name === "urban-company-discovery-engine") {
        return path.join(cwd, "urban-company-discovery-engine");
      }
    } catch {
      // Continue
    }
  }

  throw new DatabaseIsolationError(
    `Unable to identify isolated 'urban-company-discovery-engine' workspace root. Checked paths: ${checkedDirs.join(", ")}`
  );
}

/**
 * Asserts that a target filesystem path is strictly within the designated workspace root.
 * Throws DatabaseIsolationError if path traversal or parent directory escaping is detected.
 */
export function assertPathWithinWorkspace(targetPath: string, workspaceRoot: string): string {
  const resolvedTarget = path.resolve(targetPath);
  const resolvedRoot = path.resolve(workspaceRoot);

  // Explicit safety check: Reject parent devotional database path specifically
  const lowerTarget = resolvedTarget.toLowerCase();
  if (
    lowerTarget.includes("/grad 1/prisma/dev.db") &&
    !lowerTarget.includes("/grad 1/urban-company-discovery-engine/prisma/dev.db")
  ) {
    throw new DatabaseIsolationError(
      `Database isolation breach prevented: Attempted access to parent devotional database '${resolvedTarget}' was explicitly blocked.`
    );
  }

  const relative = path.relative(resolvedRoot, resolvedTarget);

  // If path starts with '..' or is an absolute path on a different volume, it escapes root
  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    throw new DatabaseIsolationError(
      `Database path resolution violation: Target path '${targetPath}' resolves to '${resolvedTarget}', which escapes the isolated workspace '${resolvedRoot}'. Access rejected.`
    );
  }

  return resolvedTarget;
}

/**
 * Resolves the SQLite database URL safely within the isolated workspace.
 */
export function resolveDatabaseUrl(options?: {
  workspaceRoot?: string;
  envUrl?: string;
}): string {
  const root = options?.workspaceRoot || findWorkspaceRoot();
  const envUrl = options?.envUrl !== undefined ? options.envUrl : process.env.DATABASE_URL;

  // 1. Remote or Cloud PostgreSQL Database URL (e.g. Supabase)
  if (envUrl && (envUrl.startsWith("postgresql://") || envUrl.startsWith("postgres://"))) {
    return envUrl;
  }

  // 2. Serverless / Vercel Execution Environment
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    const tmpDbPath = path.join("/tmp", "dev.db");
    const bundledCandidate = path.join(root, "prisma", "dev.db");

    // Copy bundled database to writable /tmp if missing or empty
    if (!fs.existsSync(tmpDbPath) || fs.statSync(tmpDbPath).size === 0) {
      if (fs.existsSync(bundledCandidate) && fs.statSync(bundledCandidate).size > 0) {
        try {
          fs.copyFileSync(bundledCandidate, tmpDbPath);
          console.log(`[db] Copied bundled isolated database from ${bundledCandidate} to ${tmpDbPath}`);
        } catch (e) {
          console.warn(`[db] Could not copy database to /tmp:`, e);
        }
      }
    }

    if (fs.existsSync(tmpDbPath) && fs.statSync(tmpDbPath).size > 0) {
      return `file:${tmpDbPath}`;
    }
  }

  // 3. Explicit SQLite file: URL provided
  if (envUrl && envUrl.startsWith("file:")) {
    const rawPath = envUrl.slice("file:".length);
    const resolvedPath = path.isAbsolute(rawPath) ? rawPath : path.resolve(root, rawPath);
    assertPathWithinWorkspace(resolvedPath, root);
    return `file:${resolvedPath}`;
  }

  // 4. Default isolated local database in workspace prisma directory
  const defaultLocalDb = path.join(root, "prisma", "dev.db");
  assertPathWithinWorkspace(defaultLocalDb, root);
  return `file:${defaultLocalDb}`;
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
