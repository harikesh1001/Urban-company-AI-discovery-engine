import { describe, it, expect } from "vitest";
import path from "path";
import {
  findWorkspaceRoot,
  assertPathWithinWorkspace,
  resolveDatabaseUrl,
  DatabaseIsolationError,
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

  it("allows remote PostgreSQL URLs without filesystem path traversal check", () => {
    const root = findWorkspaceRoot();
    const postgresUrl = "postgresql://postgres:secret@db.supabase.co:5432/postgres";
    const resolved = resolveDatabaseUrl({
      workspaceRoot: root,
      envUrl: postgresUrl,
    });
    expect(resolved).toBe(postgresUrl);
  });
});
