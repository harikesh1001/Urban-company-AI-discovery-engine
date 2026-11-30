import { PrismaClient } from "@prisma/client";
import fs from "fs";
import path from "path";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/**
 * Custom error class for database isolation boundary violations and connection safeguards.
 */
export class DatabaseIsolationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DatabaseIsolationError";
  }
}

export interface ResolveDatabaseOptions {
  workspaceRoot?: string;
  envUrl?: string;
  allowRemote?: boolean;
  allowProductionInDev?: boolean;
}

/**
 * Checks if a database connection URL targets a remote PostgreSQL instance.
 */
export function isRemotePostgresUrl(url?: string): boolean {
  if (!url) return false;
  return url.startsWith("postgresql://") || url.startsWith("postgres://");
}

/**
 * Identifies whether a remote connection string targets a production host.
 */
export function isProductionDatabaseHost(url?: string): boolean {
  if (!url) return false;
  const lower = url.toLowerCase();
  return (
    lower.includes("prod") ||
    lower.includes("production") ||
    lower.includes(".supabase.co") ||
    lower.includes(".neon.tech") ||
    lower.includes(".rds.amazonaws.com") ||
    lower.includes("pooler.supabase.com")
  );
}

/**
 * Finds the canonical workspace root for urban-company-discovery-engine.
 * Ensures the workspace boundary is strictly anchored and cannot escape
 * to parent directories or other projects.
 */
export function findWorkspaceRoot(startDir?: string): string {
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
 * Resolves the database URL safely:
 * - Local SQLite database access is the default.
 * - Explicit configuration required before connecting to a remote PostgreSQL database.
 * - Development-environment safeguards prevent accidental production database connections.
 * - Filesystem path traversal and parent workspace protections are strictly preserved.
 */
export function resolveDatabaseUrl(options?: ResolveDatabaseOptions): string {
  const root = options?.workspaceRoot || findWorkspaceRoot();
  const envUrl = options?.envUrl !== undefined ? options.envUrl : process.env.DATABASE_URL;

  // 1. Remote or Cloud PostgreSQL Database URL (e.g. Supabase / Neon)
  if (isRemotePostgresUrl(envUrl)) {
    // Safeguard 1: Require explicit authorization to connect to remote PostgreSQL in development
    const isRemoteAllowed =
      options?.allowRemote === true ||
      process.env.ALLOW_REMOTE_DATABASE === "true" ||
      process.env.NODE_ENV === "production";

    if (!isRemoteAllowed) {
      throw new DatabaseIsolationError(
        "Accidental remote database connection safeguard: Remote PostgreSQL connection is blocked by default in development. Set ALLOW_REMOTE_DATABASE='true' or pass allowRemote: true to explicitly authorize remote connections."
      );
    }

    // Safeguard 2: Prevent accidental connection to production database host in development
    const isDev = process.env.NODE_ENV !== "production";
    if (isDev && isProductionDatabaseHost(envUrl)) {
      const isProdInDevAllowed =
        options?.allowProductionInDev === true ||
        process.env.ALLOW_PRODUCTION_DB_IN_DEV === "true";

      if (!isProdInDevAllowed) {
        throw new DatabaseIsolationError(
          "Production database connection blocked: Detected potential production database host in development environment. To prevent accidental data pollution, connection is rejected. Set ALLOW_PRODUCTION_DB_IN_DEV='true' or pass allowProductionInDev: true to override."
        );
      }
    }

    return envUrl!;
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
