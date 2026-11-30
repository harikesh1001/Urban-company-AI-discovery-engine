import { describe, it, expect } from "vitest";
import path from "path";
import {
  findWorkspaceRoot,
  assertPathWithinWorkspace,
  resolveDatabaseUrl,
  DatabaseIsolationError,
  isRemotePostgresUrl,
  isProductionDatabaseHost,
} from "@/lib/db";

describe("P0 — Database Isolation & Boundary Enforcement Tests", () => {
  it("reliably identifies the urban-company-discovery-engine workspace root", () => {
    const root = findWorkspaceRoot();
    expect(root).toContain("urban-company-discovery-engine");
    expect(root.endsWith("urban-company-discovery-engine")).toBe(true);
  });

  it("permits database paths safely located within the workspace", () => {
    const root = findWorkspaceRoot();
    const safePath = path.join(root, "prisma", "dev.db");
    const resolved = assertPathWithinWorkspace(safePath, root);
    expect(resolved).toBe(safePath);
  });

  it("strictly rejects relative path traversal escaping the workspace", () => {
    const root = findWorkspaceRoot();
    const escapingPath = path.join(root, "..", "..", "outside.db");

    expect(() => {
      assertPathWithinWorkspace(escapingPath, root);
    }).toThrow(DatabaseIsolationError);

    expect(() => {
      assertPathWithinWorkspace(escapingPath, root);
    }).toThrow(/escapes the isolated workspace/);
  });

  it("strictly rejects absolute path targeting the parent devotional database", () => {
    const root = findWorkspaceRoot();
    const parentDevotionalDb = "/Users/harikesh/Downloads/grad 1/prisma/dev.db";

    expect(() => {
      assertPathWithinWorkspace(parentDevotionalDb, root);
    }).toThrow(DatabaseIsolationError);

    expect(() => {
      assertPathWithinWorkspace(parentDevotionalDb, root);
    }).toThrow(/parent devotional database/);
  });

  it("resolveDatabaseUrl throws DatabaseIsolationError when envUrl points to parent database", () => {
    const root = findWorkspaceRoot();

    expect(() => {
      resolveDatabaseUrl({
        workspaceRoot: root,
        envUrl: "file:../prisma/dev.db",
      });
    }).toThrow(DatabaseIsolationError);

    expect(() => {
      resolveDatabaseUrl({
        workspaceRoot: root,
        envUrl: "file:/Users/harikesh/Downloads/grad 1/prisma/dev.db",
      });
    }).toThrow(DatabaseIsolationError);
  });

  it("resolveDatabaseUrl safely resolves default local database inside workspace root", () => {
    const root = findWorkspaceRoot();
    // Default fallback when envUrl is empty
    const resolvedDefaultUrl = resolveDatabaseUrl({ workspaceRoot: root, envUrl: "" });

    expect(resolvedDefaultUrl.startsWith("file:")).toBe(true);
    const defaultDbPath = resolvedDefaultUrl.slice("file:".length);
    expect(defaultDbPath).toContain("urban-company-discovery-engine");
    expect(defaultDbPath.endsWith("prisma/dev.db")).toBe(true);
    expect(defaultDbPath).not.toBe("/Users/harikesh/Downloads/grad 1/prisma/dev.db");

    // Relative SQLite file url
    const resolvedRelativeUrl = resolveDatabaseUrl({ workspaceRoot: root, envUrl: "file:./dev.db" });
    const relativeDbPath = resolvedRelativeUrl.slice("file:".length);
    expect(relativeDbPath).toBe(path.join(root, "dev.db"));
  });

  describe("Remote Database Connection Safeguards", () => {
    it("correctly identifies remote PostgreSQL URLs", () => {
      expect(isRemotePostgresUrl("postgresql://user:pass@localhost:5432/db")).toBe(true);
      expect(isRemotePostgresUrl("postgres://user:pass@localhost:5432/db")).toBe(true);
      expect(isRemotePostgresUrl("file:./dev.db")).toBe(false);
      expect(isRemotePostgresUrl(undefined)).toBe(false);
    });

    it("identifies potential production database hosts", () => {
      expect(isProductionDatabaseHost("postgresql://user:pass@db.supabase.co:5432/postgres")).toBe(true);
      expect(isProductionDatabaseHost("postgresql://user:pass@ep-prod-app.neon.tech/main")).toBe(true);
      expect(isProductionDatabaseHost("postgresql://user:pass@my-production-db.rds.amazonaws.com/db")).toBe(true);
      expect(isProductionDatabaseHost("postgresql://user:pass@localhost:5432/test_db")).toBe(false);
    });

    it("blocks unconfigured remote PostgreSQL connections in development by default", () => {
      const root = findWorkspaceRoot();
      const devRemoteUrl = "postgresql://user:pass@staging-db.local:5432/db";

      // By default in dev without explicit allowRemote, must throw
      expect(() => {
        resolveDatabaseUrl({
          workspaceRoot: root,
          envUrl: devRemoteUrl,
        });
      }).toThrow(DatabaseIsolationError);

      expect(() => {
        resolveDatabaseUrl({
          workspaceRoot: root,
          envUrl: devRemoteUrl,
        });
      }).toThrow(/Remote PostgreSQL connection is blocked by default/);
    });

    it("permits authorized non-production remote PostgreSQL connections when allowRemote is true", () => {
      const root = findWorkspaceRoot();
      const devRemoteUrl = "postgresql://user:pass@dev-staging.internal:5432/db";

      const resolved = resolveDatabaseUrl({
        workspaceRoot: root,
        envUrl: devRemoteUrl,
        allowRemote: true,
      });

      expect(resolved).toBe(devRemoteUrl);
    });

    it("blocks potential production database hosts in development even when allowRemote is true", () => {
      const root = findWorkspaceRoot();
      const prodUrl = "postgresql://user:pass@db.supabase.co:5432/postgres";

      expect(() => {
        resolveDatabaseUrl({
          workspaceRoot: root,
          envUrl: prodUrl,
          allowRemote: true,
        });
      }).toThrow(DatabaseIsolationError);

      expect(() => {
        resolveDatabaseUrl({
          workspaceRoot: root,
          envUrl: prodUrl,
          allowRemote: true,
        });
      }).toThrow(/Detected potential production database host/);
    });

    it("allows production database connection in dev only when both allowRemote and allowProductionInDev are explicitly set", () => {
      const root = findWorkspaceRoot();
      const prodUrl = "postgresql://user:pass@db.supabase.co:5432/postgres";

      const resolved = resolveDatabaseUrl({
        workspaceRoot: root,
        envUrl: prodUrl,
        allowRemote: true,
        allowProductionInDev: true,
      });

      expect(resolved).toBe(prodUrl);
    });
  });
});
