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

/**
 * Runtime options for database URL resolution.
 * SECURITY: Approved project identity (UC_APPROVED_SUPABASE_PROJECT_REF / UC_APPROVED_DB_HOST)
 * MUST NOT be accepted as runtime/caller options — it is read strictly from server-side process.env.
 */
export interface ResolveDatabaseOptions {
  workspaceRoot?: string;
  envUrl?: string;
  directEnvUrl?: string;
  allowRemote?: boolean;
  requireRemotePostgres?: boolean;
}

const SUPABASE_PROJECT_REF_REGEX = /^[a-z0-9]{10,32}$/;
const SAFE_HOSTNAME_REGEX = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/;
const ALLOWED_POSTGRES_PORTS = new Set(["5432", "6543"]);

/**
 * Redacts credentials before formatting a database URL into any diagnostic or error message.
 * Never returns username, password, query string, or unparsed raw credentials.
 */
export function sanitizeDatabaseUrlForError(rawUrl?: string): string {
  if (!rawUrl) return "<missing>";
  try {
    const trimmed = rawUrl.trim();
    const parsed = new URL(trimmed);
    const cleanHost = parsed.hostname.replace(/\.+$/, "").toLowerCase();
    const portSegment = parsed.port ? `:${parsed.port}` : "";
    const pathSegment = parsed.pathname.split("?")[0].split("#")[0];
    return `${parsed.protocol}//[REDACTED]@${cleanHost}${portSegment}${pathSegment}`;
  } catch {
    return "<malformed-url>";
  }
}

/**
 * Checks case-insensitively whether a database URL uses a PostgreSQL scheme.
 */
export function isRemotePostgresUrl(url?: string): boolean {
  if (!url) return false;
  const lower = url.trim().toLowerCase();
  return lower.startsWith("postgresql://") || lower.startsWith("postgres://");
}

/**
 * Normalizes a DNS hostname to lowercase without silent tolerance for trailing dots,
 * encoded bytes, spaces, or invalid characters.
 */
export function normalizeAndValidateHostname(rawHostname: string): string {
  const trimmed = rawHostname.trim().toLowerCase();

  if (!trimmed || trimmed.endsWith(".") || trimmed.startsWith(".") || trimmed.includes("..")) {
    throw new DatabaseIsolationError(
      "Malformed database configuration: Hostname contains invalid leading, trailing, or consecutive dots."
    );
  }

  if (trimmed.includes("%") || trimmed.includes("\\") || /[\s\u0000-\u001f]/.test(trimmed)) {
    throw new DatabaseIsolationError(
      "Malformed database configuration: Hostname contains disallowed encoded or whitespace characters."
    );
  }

  if (!SAFE_HOSTNAME_REGEX.test(trimmed)) {
    throw new DatabaseIsolationError(
      "Malformed database configuration: Hostname failed strict syntax validation."
    );
  }

  return trimmed;
}

/**
 * Parses and strictly validates a PostgreSQL connection URL.
 * Rejects case/trailing-dot/encoding tricks, ambiguous authority sections,
 * alternate non-PostgreSQL ports, missing DB names, and never leaks credentials.
 */
export function parseAndValidatePostgresUrl(rawUrl: string): { parsed: URL; normalizedHostname: string } {
  const trimmed = rawUrl.trim();
  if (!isRemotePostgresUrl(trimmed)) {
    throw new DatabaseIsolationError(
      "Invalid database configuration: PostgreSQL scheme ('postgresql://' or 'postgres://') is required."
    );
  }

  // Reject raw structural ambiguity (backslashes, whitespace, fragments, percent-encoded authority tricks)
  if (/[\\\r\n\t\s#]/.test(trimmed)) {
    throw new DatabaseIsolationError(
      "Malformed database configuration: PostgreSQL URL contains invalid whitespace, backslashes, or fragments."
    );
  }

  const schemeEnd = trimmed.indexOf("://") + 3;
  const pathStart = trimmed.indexOf("/", schemeEnd);
  const authority = pathStart === -1 ? trimmed.slice(schemeEnd) : trimmed.slice(schemeEnd, pathStart);
  const atMatches = authority.match(/@/g);
  if (atMatches && atMatches.length > 1) {
    throw new DatabaseIsolationError(
      "Malformed database configuration: Ambiguous multiple '@' tokens in connection authority."
    );
  }

  // Host segment after optional userinfo must not contain percent-encoded characters
  const hostPortSegment = authority.includes("@") ? authority.slice(authority.lastIndexOf("@") + 1) : authority;
  if (hostPortSegment.includes("%")) {
    throw new DatabaseIsolationError(
      "Malformed database configuration: Encoded characters are prohibited in database hostname."
    );
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new DatabaseIsolationError(
      "Malformed database configuration: Unable to parse PostgreSQL connection URL."
    );
  }

  const normalizedHostname = normalizeAndValidateHostname(parsed.hostname);

  if (parsed.port) {
    const portNum = Number(parsed.port);
    if (!Number.isInteger(portNum) || portNum < 1 || portNum > 65535) {
      throw new DatabaseIsolationError(
        `Malformed database configuration: Invalid PostgreSQL port on host '${normalizedHostname}'.`
      );
    }
    if (!ALLOWED_POSTGRES_PORTS.has(parsed.port)) {
      throw new DatabaseIsolationError(
        `Database security policy violation: Alternate port '${parsed.port}' on host '${normalizedHostname}' is prohibited (allowed PostgreSQL ports: 5432, 6543).`
      );
    }
  }

  const dbPath = parsed.pathname.replace(/^\/+/, "").trim();
  if (!dbPath || dbPath.includes("/")) {
    throw new DatabaseIsolationError(
      `Malformed database configuration: Invalid or missing database name on host '${normalizedHostname}'.`
    );
  }

  return { parsed, normalizedHostname };
}

/**
 * Identifies whether a normalized hostname targets a Supabase direct or pooler host.
 */
export function isSupabaseHost(hostname: string): boolean {
  const host = hostname.toLowerCase().trim().replace(/\.+$/, "");
  return host.endsWith(".supabase.co") || host.endsWith(".pooler.supabase.com");
}

/**
 * Extracts the exact Supabase project reference strictly from verified Supabase formats:
 * - Direct: db.<project_ref>.supabase.co
 * - Pooler: <user>.<project_ref>@<region>.pooler.supabase.com
 * Rejects raw percent-encoding or ambiguous multi-dot usernames, and never reads query params/paths.
 */
export function extractSupabaseProjectRef(parsed: URL): string | null {
  let host: string;
  try {
    host = normalizeAndValidateHostname(parsed.hostname);
  } catch {
    return null;
  }

  const directMatch = host.match(/^db\.([a-z0-9]{10,32})\.supabase\.co$/);
  if (directMatch) {
    return directMatch[1];
  }

  if (host.endsWith(".pooler.supabase.com") && parsed.username) {
    // Reject percent-encoded tricks in Supavisor username
    if (parsed.username.includes("%")) {
      return null;
    }
    const poolerMatch = parsed.username.match(/^[a-zA-Z0-9_]+\.([a-z0-9]{10,32})$/);
    if (poolerMatch) {
      return poolerMatch[1].toLowerCase();
    }
  }

  return null;
}

/**
 * Identifies whether a remote connection string targets a production or managed cloud database host.
 */
export function isProductionDatabaseHost(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url.trim());
    const host = parsed.hostname.toLowerCase().trim().replace(/\.+$/, "");
    return (
      host.includes("prod") ||
      host.includes("production") ||
      host.endsWith(".supabase.co") ||
      host.endsWith(".pooler.supabase.com") ||
      host.endsWith(".neon.tech") ||
      host.endsWith(".rds.amazonaws.com") ||
      host.endsWith(".render.com")
    );
  } catch {
    return false;
  }
}

/**
 * Validates a parsed PostgreSQL target strictly against trusted server-side configuration:
 * process.env.UC_APPROVED_SUPABASE_PROJECT_REF and/or process.env.UC_APPROVED_DB_HOST.
 * Never accepts caller/request overrides.
 */
export function isApprovedUrbanCompanyDatabase(parsed: URL): { approved: boolean; reason: string } {
  const approvedRef = process.env.UC_APPROVED_SUPABASE_PROJECT_REF?.trim().toLowerCase();
  const approvedHostRaw = process.env.UC_APPROVED_DB_HOST?.trim().toLowerCase();

  if (approvedRef !== undefined && approvedRef.length > 0 && !SUPABASE_PROJECT_REF_REGEX.test(approvedRef)) {
    return {
      approved: false,
      reason: "Invalid UC_APPROVED_SUPABASE_PROJECT_REF format; expected 10-32 lowercase alphanumeric characters.",
    };
  }

  let approvedHost: string | undefined;
  if (approvedHostRaw !== undefined && approvedHostRaw.length > 0) {
    try {
      approvedHost = normalizeAndValidateHostname(approvedHostRaw);
    } catch {
      return {
        approved: false,
        reason: "Invalid UC_APPROVED_DB_HOST hostname format.",
      };
    }
  }

  if (!approvedRef && !approvedHost) {
    return {
      approved: false,
      reason:
        "No dedicated Urban Company database identity approved in trusted server environment. Set UC_APPROVED_SUPABASE_PROJECT_REF or UC_APPROVED_DB_HOST.",
    };
  }

  let targetHost: string;
  try {
    targetHost = normalizeAndValidateHostname(parsed.hostname);
  } catch (err) {
    return {
      approved: false,
      reason: err instanceof Error ? err.message : "Invalid target hostname.",
    };
  }

  const extractedRef = extractSupabaseProjectRef(parsed);

  // 1. If Supabase project reference is pinned in server env:
  if (approvedRef) {
    if (extractedRef !== approvedRef) {
      return {
        approved: false,
        reason: `Target database host '${targetHost}'${
          extractedRef ? ` (Supabase ref '${extractedRef}')` : ""
        } does not match approved Urban Company Supabase project '${approvedRef}'.`,
      };
    }
    if (approvedHost && targetHost !== approvedHost) {
      return {
        approved: false,
        reason: `Database host '${targetHost}' does not match exact UC_APPROVED_DB_HOST '${approvedHost}'.`,
      };
    }
    return {
      approved: true,
      reason: `Verified approved Urban Company Supabase project '${approvedRef}'.`,
    };
  }

  // 2. If only exact UC_APPROVED_DB_HOST is pinned in server env:
  if (approvedHost && targetHost === approvedHost) {
    return {
      approved: true,
      reason: `Verified exact UC_APPROVED_DB_HOST '${approvedHost}'.`,
    };
  }

  return {
    approved: false,
    reason: `Target database host '${targetHost}' is not authorized (exact host mismatch).`,
  };
}

/**
 * Validates a single remote PostgreSQL connection URL (for DATABASE_URL or DIRECT_URL).
 */
function validateSingleRemotePostgresUrl(
  rawUrl: string,
  label: "DATABASE_URL" | "DIRECT_URL",
  allowRemoteFlag?: boolean
): { url: string; normalizedHostname: string; extractedRef: string | null } {
  const { parsed, normalizedHostname } = parseAndValidatePostgresUrl(rawUrl);

  const isRemoteAllowed =
    allowRemoteFlag === true ||
    process.env.ALLOW_REMOTE_DATABASE === "true" ||
    process.env.NODE_ENV === "production";

  if (!isRemoteAllowed) {
    throw new DatabaseIsolationError(
      `Remote PostgreSQL connection blocked by default for ${label} host '${normalizedHostname}'. Set ALLOW_REMOTE_DATABASE='true' or pass allowRemote: true to authorize remote connections.`
    );
  }

  const requiresProjectApproval =
    isSupabaseHost(normalizedHostname) ||
    isProductionDatabaseHost(rawUrl) ||
    Boolean(process.env.UC_APPROVED_SUPABASE_PROJECT_REF?.trim()) ||
    Boolean(process.env.UC_APPROVED_DB_HOST?.trim());

  if (requiresProjectApproval) {
    const approval = isApprovedUrbanCompanyDatabase(parsed);
    if (!approval.approved) {
      throw new DatabaseIsolationError(
        `${label} authorization rejected (${sanitizeDatabaseUrlForError(rawUrl)}): ${approval.reason}`
      );
    }
  }

  return {
    url: rawUrl.trim(),
    normalizedHostname,
    extractedRef: extractSupabaseProjectRef(parsed),
  };
}

/**
 * Finds the canonical workspace root for urban-company-discovery-engine.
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
 */
export function assertPathWithinWorkspace(targetPath: string, workspaceRoot: string): string {
  const resolvedTarget = path.resolve(targetPath);
  const resolvedRoot = path.resolve(workspaceRoot);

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

  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    throw new DatabaseIsolationError(
      `Database path resolution violation: Target path '${targetPath}' resolves to '${resolvedTarget}', which escapes the isolated workspace '${resolvedRoot}'. Access rejected.`
    );
  }

  return resolvedTarget;
}

/**
 * Resolves and independently validates both DATABASE_URL and DIRECT_URL (whenever present/required).
 * Ensures neither URL can point to an unrelated Supabase project, deceptive host, parent devotional DB,
 * or unapproved production host. Approved project identity originates solely from server-side env.
 */
export function resolveDatabaseUrl(options?: ResolveDatabaseOptions): string {
  const root = options?.workspaceRoot || findWorkspaceRoot();
  const rawDbUrl = options?.envUrl !== undefined ? options.envUrl : process.env.DATABASE_URL;
  const rawDirectUrl = options?.directEnvUrl !== undefined ? options.directEnvUrl : process.env.DIRECT_URL;
  const trimmedDbUrl = rawDbUrl?.trim();
  const trimmedDirectUrl = rawDirectUrl?.trim();

  // If DIRECT_URL is present, it MUST independently pass PostgreSQL + approved-project validation
  if (trimmedDirectUrl) {
    validateSingleRemotePostgresUrl(trimmedDirectUrl, "DIRECT_URL", options?.allowRemote);
  } else if (options?.requireRemotePostgres && trimmedDbUrl && isRemotePostgresUrl(trimmedDbUrl)) {
    // Allow directUrl to be omitted only when explicitly optional; if undefined, no silent bypass occurs
  }

  if (!trimmedDbUrl) {
    if (options?.requireRemotePostgres || process.env.NODE_ENV === "production") {
      throw new DatabaseIsolationError(
        "Missing database configuration: DATABASE_URL is required for PostgreSQL operation."
      );
    }

    if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
      throw new DatabaseIsolationError(
        "Missing database configuration: Serverless deployment requires an approved PostgreSQL DATABASE_URL."
      );
    }

    const defaultLocalDb = path.join(root, "prisma", "dev.db");
    assertPathWithinWorkspace(defaultLocalDb, root);
    return `file:${defaultLocalDb}`;
  }

  // 1. Remote PostgreSQL Connection (Validated for both DATABASE_URL and DIRECT_URL)
  if (isRemotePostgresUrl(trimmedDbUrl)) {
    const dbCheck = validateSingleRemotePostgresUrl(trimmedDbUrl, "DATABASE_URL", options?.allowRemote);

    if (trimmedDirectUrl) {
      const directCheck = validateSingleRemotePostgresUrl(trimmedDirectUrl, "DIRECT_URL", options?.allowRemote);
      if (dbCheck.extractedRef && directCheck.extractedRef && dbCheck.extractedRef !== directCheck.extractedRef) {
        throw new DatabaseIsolationError(
          `Database configuration mismatch: DATABASE_URL (ref '${dbCheck.extractedRef}') and DIRECT_URL (ref '${directCheck.extractedRef}') must target the same approved Urban Company project.`
        );
      }
    }

    return dbCheck.url;
  }

  // 2. Local SQLite file: URL (Legacy unit-test isolation guard only — rejected when PostgreSQL is required)
  if (trimmedDbUrl.toLowerCase().startsWith("file:")) {
    if (options?.requireRemotePostgres) {
      throw new DatabaseIsolationError(
        "Invalid database configuration: PostgreSQL connection string is required; SQLite 'file:' URL is not permitted."
      );
    }

    const rawPath = trimmedDbUrl.slice("file:".length);
    if (!rawPath.trim()) {
      throw new DatabaseIsolationError("Malformed database configuration: Empty SQLite file path.");
    }
    const resolvedPath = path.isAbsolute(rawPath) ? rawPath : path.resolve(root, rawPath);
    assertPathWithinWorkspace(resolvedPath, root);
    return `file:${resolvedPath}`;
  }

  throw new DatabaseIsolationError(
    "Malformed or unsupported database configuration: DATABASE_URL must be a valid PostgreSQL connection URL."
  );
}

function createPrismaClient(): PrismaClient {
  let dbUrl = resolveDatabaseUrl();
  try {
    const parsed = new URL(dbUrl);
    if (
      (parsed.protocol === "postgresql:" || parsed.protocol === "postgres:") &&
      parsed.port === "6543" &&
      !parsed.searchParams.has("pgbouncer")
    ) {
      parsed.searchParams.set("pgbouncer", "true");
      dbUrl = parsed.toString();
    }
  } catch {
    // Non-URL or file: URL already validated by resolveDatabaseUrl()
  }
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

const TRANSIENT_DB_ERROR_PATTERNS = [
  "P1001",
  "P1002",
  "P1008",
  "P1017",
  "Can't reach database server",
  "Connection timed out",
  "ETIMEDOUT",
  "ECONNRESET",
  "ECONNREFUSED",
  "Server has closed the connection",
];

export function isTransientDatabaseConnectionError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const code = (err as { code?: unknown }).code;
  if (typeof code === "string" && TRANSIENT_DB_ERROR_PATTERNS.includes(code)) {
    return true;
  }
  return TRANSIENT_DB_ERROR_PATTERNS.some((pattern) =>
    err.message.includes(pattern)
  );
}

export async function checkDatabaseHealthWithRetry(options?: {
  maxAttempts?: number;
  baseDelayMs?: number;
  queryFn?: () => Promise<unknown>;
  sleepFn?: (ms: number) => Promise<void>;
}): Promise<{ ok: true; attempts: number }> {
  const maxAttempts = Math.min(Math.max(options?.maxAttempts ?? 3, 1), 4);
  const baseDelayMs = Math.min(Math.max(options?.baseDelayMs ?? 150, 0), 1000);
  const queryFn = options?.queryFn ?? (() => prisma.$queryRaw`SELECT 1`);
  const sleepFn =
    options?.sleepFn ??
    ((ms: number) => new Promise((resolve) => setTimeout(resolve, ms)));

  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      await queryFn();
      return { ok: true, attempts: attempt };
    } catch (err) {
      lastError = err;
      if (attempt < maxAttempts && isTransientDatabaseConnectionError(err)) {
        const delayMs = baseDelayMs * Math.pow(2, attempt - 1);
        if (delayMs > 0) {
          await sleepFn(delayMs);
        }
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}
