import { describe, it, expect, beforeEach, afterEach } from "vitest";
import path from "path";
import {
  findWorkspaceRoot,
  assertPathWithinWorkspace,
  resolveDatabaseUrl,
  DatabaseIsolationError,
  isRemotePostgresUrl,
  isProductionDatabaseHost,
  extractSupabaseProjectRef,
  sanitizeDatabaseUrlForError,
  normalizeAndValidateHostname,
} from "@/lib/db";

const APPROVED_UC_REF = "ucprojref2026abcd";
const UNRELATED_SUPABASE_REF = "otherprojref99999";

const savedEnv: Record<string, string | undefined> = {};

function setTestEnv(vars: Record<string, string | undefined>) {
  for (const [key, val] of Object.entries(vars)) {
    if (!(key in savedEnv)) {
      savedEnv[key] = process.env[key];
    }
    if (val === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = val;
    }
  }
}

beforeEach(() => {
  setTestEnv({
    DATABASE_URL: undefined,
    DIRECT_URL: undefined,
    UC_APPROVED_SUPABASE_PROJECT_REF: undefined,
    UC_APPROVED_DB_HOST: undefined,
    ALLOW_REMOTE_DATABASE: undefined,
    ALLOW_PRODUCTION_DB_IN_DEV: undefined,
  });
});

afterEach(() => {
  for (const [key, val] of Object.entries(savedEnv)) {
    if (val === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = val;
    }
    delete savedEnv[key];
  }
});

describe("P0 — Database Isolation & Adversarial Security Guard Tests", () => {
  it("reliably identifies the urban-company-discovery-engine workspace root", () => {
    const root = findWorkspaceRoot();
    expect(root).toContain("urban-company-discovery-engine");
    expect(root.endsWith("urban-company-discovery-engine")).toBe(true);
  });

  it("permits local filesystem paths safely located within the workspace when Postgres is not forced", () => {
    const root = findWorkspaceRoot();
    const safePath = path.join(root, "prisma", "dev.db");
    const resolved = assertPathWithinWorkspace(safePath, root);
    expect(resolved).toBe(safePath);
  });

  it("strictly rejects relative path traversal escaping the workspace", () => {
    const root = findWorkspaceRoot();
    const escapingPath = path.join(root, "..", "..", "outside.db");

    expect(() => assertPathWithinWorkspace(escapingPath, root)).toThrow(DatabaseIsolationError);
    expect(() => assertPathWithinWorkspace(escapingPath, root)).toThrow(/escapes the isolated workspace/);
  });

  it("strictly rejects absolute and relative paths targeting the parent devotional database", () => {
    const root = findWorkspaceRoot();
    const parentDevotionalDb = "/Users/harikesh/Downloads/grad 1/prisma/dev.db";

    expect(() => assertPathWithinWorkspace(parentDevotionalDb, root)).toThrow(DatabaseIsolationError);
    expect(() => assertPathWithinWorkspace(parentDevotionalDb, root)).toThrow(/parent devotional database/);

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

  describe("1. Independent Validation of DATABASE_URL & DIRECT_URL", () => {
    it("allows the explicitly approved Urban Company project across both DATABASE_URL (pooler & direct) and DIRECT_URL", () => {
      setTestEnv({
        UC_APPROVED_SUPABASE_PROJECT_REF: APPROVED_UC_REF,
        UC_APPROVED_DB_HOST: undefined,
      });

      const root = findWorkspaceRoot();
      const approvedPoolerUrl = `postgresql://postgres.${APPROVED_UC_REF}:SuperSecretPw123@aws-0-ap-south-1.pooler.supabase.com:6543/postgres?pgbouncer=true`;
      const approvedDirectUrl = `postgresql://postgres:SuperSecretPw123@db.${APPROVED_UC_REF}.supabase.co:5432/postgres`;

      expect(
        resolveDatabaseUrl({
          workspaceRoot: root,
          envUrl: approvedDirectUrl,
          allowRemote: true,
          requireRemotePostgres: true,
        })
      ).toBe(approvedDirectUrl);

      const resolved = resolveDatabaseUrl({
        workspaceRoot: root,
        envUrl: approvedPoolerUrl,
        directEnvUrl: approvedDirectUrl,
        allowRemote: true,
        requireRemotePostgres: true,
      });

      expect(resolved).toBe(approvedPoolerUrl);
    });

    it("rejects unrelated direct Supabase project on DATABASE_URL without broad flags", () => {
      setTestEnv({
        UC_APPROVED_SUPABASE_PROJECT_REF: APPROVED_UC_REF,
        UC_APPROVED_DB_HOST: undefined,
      });

      const root = findWorkspaceRoot();
      const unrelatedDirectUrl = `postgresql://postgres:SecretDirectPw@db.${UNRELATED_SUPABASE_REF}.supabase.co:5432/postgres`;
      let caught: unknown;
      try {
        resolveDatabaseUrl({
          workspaceRoot: root,
          envUrl: unrelatedDirectUrl,
          allowRemote: true,
          requireRemotePostgres: true,
        });
      } catch (err) {
        caught = err;
      }

      expect(caught).toBeInstanceOf(DatabaseIsolationError);
      expect((caught as Error).message).toContain("DATABASE_URL authorization rejected");
      expect((caught as Error).message).toContain(`does not match approved Urban Company Supabase project '${APPROVED_UC_REF}'`);
      expect((caught as Error).message).not.toContain("SecretDirectPw");
    });

    it("rejects configuration when DATABASE_URL points to the approved project but DIRECT_URL points to an unrelated Supabase project", () => {
      setTestEnv({
        UC_APPROVED_SUPABASE_PROJECT_REF: APPROVED_UC_REF,
        UC_APPROVED_DB_HOST: undefined,
      });

      const root = findWorkspaceRoot();
      const approvedPoolerUrl = `postgresql://postgres.${APPROVED_UC_REF}:SuperSecretPw123@aws-0-ap-south-1.pooler.supabase.com:6543/postgres`;
      const unrelatedDirectUrl = `postgresql://postgres:AttackerPw999@db.${UNRELATED_SUPABASE_REF}.supabase.co:5432/postgres`;

      let caught: unknown;
      try {
        resolveDatabaseUrl({
          workspaceRoot: root,
          envUrl: approvedPoolerUrl,
          directEnvUrl: unrelatedDirectUrl,
          allowRemote: true,
          requireRemotePostgres: true,
        });
      } catch (err) {
        caught = err;
      }

      expect(caught).toBeInstanceOf(DatabaseIsolationError);
      expect((caught as Error).message).toContain("DIRECT_URL authorization rejected");
      expect((caught as Error).message).toContain(`does not match approved Urban Company Supabase project '${APPROVED_UC_REF}'`);
      expect((caught as Error).message).not.toContain("SuperSecretPw123");
      expect((caught as Error).message).not.toContain("AttackerPw999");
    });

    it("rejects process.env.DIRECT_URL targeting an unapproved host even during local/default resolution", () => {
      setTestEnv({
        UC_APPROVED_SUPABASE_PROJECT_REF: APPROVED_UC_REF,
        DIRECT_URL: `postgresql://postgres:LeakCheckPw@db.${UNRELATED_SUPABASE_REF}.supabase.co:5432/postgres`,
      });

      const root = findWorkspaceRoot();
      let caught: unknown;
      try {
        resolveDatabaseUrl({
          workspaceRoot: root,
          envUrl: `postgresql://postgres:LeakCheckPw@db.${APPROVED_UC_REF}.supabase.co:5432/postgres`,
          allowRemote: true,
        });
      } catch (err) {
        caught = err;
      }

      expect(caught).toBeInstanceOf(DatabaseIsolationError);
      expect((caught as Error).message).toContain("DIRECT_URL authorization rejected");
      expect((caught as Error).message).not.toContain("LeakCheckPw");
    });
  });

  describe("2. Exact Normalized Equality on UC_APPROVED_DB_HOST (Deceptive Host Defense)", () => {
    it("allows exact normalized hostname match and rejects deceptive prefix/suffix hosts", () => {
      setTestEnv({
        UC_APPROVED_SUPABASE_PROJECT_REF: undefined,
        UC_APPROVED_DB_HOST: "approved-project.example.com",
      });

      const root = findWorkspaceRoot();
      const validUrl = "postgresql://user:SecretPw@approved-project.example.com:5432/uc_db";
      const upperValidUrl = "postgresql://user:SecretPw@APPROVED-PROJECT.EXAMPLE.COM:5432/uc_db";
      expect(
        resolveDatabaseUrl({
          workspaceRoot: root,
          envUrl: validUrl,
          allowRemote: true,
        })
      ).toBe(validUrl);
      expect(
        resolveDatabaseUrl({
          workspaceRoot: root,
          envUrl: upperValidUrl,
          allowRemote: true,
        })
      ).toBe(upperValidUrl);

      const deceptiveUrls = [
        "postgresql://user:SecretPw@approved-project.example.com.attacker.com:5432/uc_db",
        "postgresql://user:SecretPw@attacker-approved-project.example.com:5432/uc_db",
        "postgresql://user:SecretPw@approved-project.example.com.evil:5432/uc_db",
      ];

      for (const badUrl of deceptiveUrls) {
        let caught: unknown;
        try {
          resolveDatabaseUrl({
            workspaceRoot: root,
            envUrl: badUrl,
            allowRemote: true,
          });
        } catch (err) {
          caught = err;
        }
        expect(caught).toBeInstanceOf(DatabaseIsolationError);
        expect((caught as Error).message).toMatch(/exact host mismatch|not authorized/);
        expect((caught as Error).message).not.toContain("SecretPw");
      }

      expect(() =>
        resolveDatabaseUrl({
          workspaceRoot: root,
          envUrl: "postgresql://user:SecretPw@approved-project.example.com.:5432/uc_db",
          allowRemote: true,
        })
      ).toThrow(/trailing, or consecutive dots/);
    });
  });

  describe("3. Supabase Direct & Supavisor Pooler Parsing", () => {
    it("rejects valid Supavisor pooler host when username carries incorrect, malformed, or ambiguous project ref", () => {
      setTestEnv({
        UC_APPROVED_SUPABASE_PROJECT_REF: APPROVED_UC_REF,
        UC_APPROVED_DB_HOST: undefined,
      });

      const root = findWorkspaceRoot();
      const adversarialPoolerUrls = [
        // Wrong project ref in Supavisor username
        `postgresql://postgres.${UNRELATED_SUPABASE_REF}:PoolSecret1@aws-0-ap-south-1.pooler.supabase.com:6543/postgres`,
        // Missing project ref in username
        `postgresql://postgres:PoolSecret1@aws-0-ap-south-1.pooler.supabase.com:6543/postgres`,
        // Multi-dot ambiguous username trying to smuggle approved ref
        `postgresql://postgres.${UNRELATED_SUPABASE_REF}.${APPROVED_UC_REF}:PoolSecret1@aws-0-ap-south-1.pooler.supabase.com:6543/postgres`,
        // Spoofed via query parameter
        `postgresql://postgres.${UNRELATED_SUPABASE_REF}:PoolSecret1@aws-0-ap-south-1.pooler.supabase.com:6543/postgres?options=project%3D${APPROVED_UC_REF}`,
      ];

      for (const poolerUrl of adversarialPoolerUrls) {
        let caught: unknown;
        try {
          resolveDatabaseUrl({
            workspaceRoot: root,
            envUrl: poolerUrl,
            allowRemote: true,
          });
        } catch (err) {
          caught = err;
        }
        expect(caught).toBeInstanceOf(DatabaseIsolationError);
        expect((caught as Error).message).toContain("DATABASE_URL authorization rejected");
        expect((caught as Error).message).not.toContain("PoolSecret1");
      }
    });
  });

  describe("4. Server-Side Configuration Exclusivity & No Broad Bypass", () => {
    it("cannot be overridden by runtime options, untrusted properties, or broad ALLOW_PRODUCTION_DB_IN_DEV env flag", () => {
      setTestEnv({
        UC_APPROVED_SUPABASE_PROJECT_REF: APPROVED_UC_REF,
        UC_APPROVED_DB_HOST: undefined,
        ALLOW_PRODUCTION_DB_IN_DEV: "true",
      });

      const root = findWorkspaceRoot();
      const roguePayload = {
        workspaceRoot: root,
        envUrl: `postgresql://postgres:SecretPw@db.${UNRELATED_SUPABASE_REF}.supabase.co:5432/postgres`,
        allowRemote: true,
        // Simulate attacker attempting to inject override keys at runtime
        approvedSupabaseProjectRef: UNRELATED_SUPABASE_REF,
        approvedDbHost: `db.${UNRELATED_SUPABASE_REF}.supabase.co`,
      } as unknown as Parameters<typeof resolveDatabaseUrl>[0];

      expect(() => resolveDatabaseUrl(roguePayload)).toThrow(/does not match approved Urban Company Supabase project/);

      expect(() => {
        resolveDatabaseUrl({
          workspaceRoot: root,
          envUrl: "postgresql://user:SecretPw@ep-prod-app.neon.tech:5432/main",
          allowRemote: true,
        });
      }).toThrow(/DATABASE_URL authorization rejected/);
    });

    it("rejects Supabase and production hosts when no server-side approved project env var is set", () => {
      setTestEnv({
        UC_APPROVED_SUPABASE_PROJECT_REF: undefined,
        UC_APPROVED_DB_HOST: undefined,
      });

      const root = findWorkspaceRoot();
      expect(() => {
        resolveDatabaseUrl({
          workspaceRoot: root,
          envUrl: `postgresql://postgres:Secret123@db.${APPROVED_UC_REF}.supabase.co:5432/postgres`,
          allowRemote: true,
        });
      }).toThrow(/No dedicated Urban Company database identity approved in trusted server environment/);
    });

    it("rejects malformed or wildcard UC_APPROVED_SUPABASE_PROJECT_REF and UC_APPROVED_DB_HOST server env values", () => {
      const root = findWorkspaceRoot();
      const targetUrl = `postgresql://postgres:Secret@db.${APPROVED_UC_REF}.supabase.co:5432/postgres`;

      setTestEnv({
        UC_APPROVED_SUPABASE_PROJECT_REF: "*",
        UC_APPROVED_DB_HOST: undefined,
      });
      expect(() =>
        resolveDatabaseUrl({ workspaceRoot: root, envUrl: targetUrl, allowRemote: true })
      ).toThrow(/Invalid UC_APPROVED_SUPABASE_PROJECT_REF format/);

      setTestEnv({
        UC_APPROVED_SUPABASE_PROJECT_REF: undefined,
        UC_APPROVED_DB_HOST: "*.supabase.co",
      });
      expect(() =>
        resolveDatabaseUrl({ workspaceRoot: root, envUrl: targetUrl, allowRemote: true })
      ).toThrow(/Invalid UC_APPROVED_DB_HOST hostname format/);
    });

    it("blocks remote PostgreSQL connections by default without ALLOW_REMOTE_DATABASE or allowRemote", () => {
      setTestEnv({
        UC_APPROVED_SUPABASE_PROJECT_REF: APPROVED_UC_REF,
        UC_APPROVED_DB_HOST: undefined,
        ALLOW_REMOTE_DATABASE: undefined,
      });

      const root = findWorkspaceRoot();
      expect(() =>
        resolveDatabaseUrl({
          workspaceRoot: root,
          envUrl: `postgresql://postgres:Secret123@db.${APPROVED_UC_REF}.supabase.co:5432/postgres`,
        })
      ).toThrow(/Remote PostgreSQL connection blocked by default/);
    });

    it("permits non-production local/staging PostgreSQL when explicitly authorized via allowRemote and no conflicting server pin exists", () => {
      setTestEnv({
        UC_APPROVED_SUPABASE_PROJECT_REF: undefined,
        UC_APPROVED_DB_HOST: undefined,
      });

      const root = findWorkspaceRoot();
      const devStagingUrl = "postgresql://user:pass@dev-staging.internal:5432/uc_dev";
      expect(
        resolveDatabaseUrl({
          workspaceRoot: root,
          envUrl: devStagingUrl,
          allowRemote: true,
        })
      ).toBe(devStagingUrl);
    });
  });

  describe("5. URL Normalization Bypass Defenses (Case, Trailing Dots, Encoding, Ports, Malformed URIs)", () => {
    it("normalizes safe uppercase host/scheme consistently while rejecting trailing dots, encoded chars, alternate ports, and malformed authority", () => {
      setTestEnv({
        UC_APPROVED_SUPABASE_PROJECT_REF: APPROVED_UC_REF,
        UC_APPROVED_DB_HOST: undefined,
      });

      const root = findWorkspaceRoot();

      // Valid uppercase scheme/host still resolves cleanly to exact project
      const upperApproved = `POSTGRESQL://postgres:CasePw123@DB.${APPROVED_UC_REF.toUpperCase()}.SUPABASE.CO:5432/postgres`;
      expect(
        resolveDatabaseUrl({
          workspaceRoot: root,
          envUrl: upperApproved,
          allowRemote: true,
        })
      ).toBe(upperApproved);

      // Trailing dots (attempting DNS trailing-dot bypass on both unrelated and approved hosts)
      const trailingDotBypass = `postgresql://postgres:SecretTrail1@db.${UNRELATED_SUPABASE_REF}.supabase.co.:5432/postgres`;
      expect(() =>
        resolveDatabaseUrl({ workspaceRoot: root, envUrl: trailingDotBypass, allowRemote: true })
      ).toThrow(/trailing, or consecutive dots/);

      // Encoded characters in host or Supavisor username
      const encodedHost = `postgresql://postgres:SecretEnc1@db.%75cprojref2026abcd.supabase.co:5432/postgres`;
      const encodedPoolerUser = `postgresql://postgres.%75cprojref2026abcd:SecretEnc1@aws-0-ap-south-1.pooler.supabase.com:6543/postgres`;
      expect(() =>
        resolveDatabaseUrl({ workspaceRoot: root, envUrl: encodedHost, allowRemote: true })
      ).toThrow(/Encoded characters are prohibited/);
      expect(() =>
        resolveDatabaseUrl({ workspaceRoot: root, envUrl: encodedPoolerUser, allowRemote: true })
      ).toThrow(/DATABASE_URL authorization rejected/);

      // Alternate non-approved ports
      const altPortUrls = [
        `postgresql://postgres:SecretPort1@db.${APPROVED_UC_REF}.supabase.co:5433/postgres`,
        `postgresql://postgres:SecretPort1@db.${APPROVED_UC_REF}.supabase.co:8080/postgres`,
        `postgresql://postgres:SecretPort1@db.${APPROVED_UC_REF}.supabase.co:99999/postgres`,
      ];
      for (const altUrl of altPortUrls) {
        let caught: unknown;
        try {
          resolveDatabaseUrl({ workspaceRoot: root, envUrl: altUrl, allowRemote: true });
        } catch (err) {
          caught = err;
        }
        expect(caught).toBeInstanceOf(DatabaseIsolationError);
        expect((caught as Error).message).not.toContain("SecretPort1");
      }

      // Malformed / ambiguous URI structures (multiple @, backslashes, whitespace, fragments, missing DB path)
      const malformedUris = [
        "postgresql://",
        `postgresql://postgres:BadUriPw1@approved@db.${UNRELATED_SUPABASE_REF}.supabase.co:5432/postgres`,
        `postgresql://postgres:BadUriPw1@db.${APPROVED_UC_REF}.supabase.co\\@evil.com:5432/postgres`,
        `postgresql://postgres:BadUriPw1@db.${APPROVED_UC_REF}.supabase.co:5432/postgres#frag`,
        `postgresql://postgres:BadUriPw1@db.${APPROVED_UC_REF}.supabase.co:5432/`,
        "mysql://user:BadUriPw1@localhost:3306/db",
      ];
      for (const badUri of malformedUris) {
        let caught: unknown;
        try {
          resolveDatabaseUrl({ workspaceRoot: root, envUrl: badUri, allowRemote: true });
        } catch (err) {
          caught = err;
        }
        expect(caught).toBeInstanceOf(DatabaseIsolationError);
        expect((caught as Error).message).not.toContain("BadUriPw1");
      }
    });
  });

  describe("6. Credential Redaction & Helper Invariants", () => {
    it("redacts passwords, usernames, and query tokens from sanitizeDatabaseUrlForError and rejects malformed hostnames", () => {
      const sanitized = sanitizeDatabaseUrlForError(
        "postgresql://adminuser:VerySecretPass!99@DB.ABCD1234567890.SUPABASE.CO:5432/postgres?sslmode=require"
      );
      expect(sanitized).toBe("postgresql://[REDACTED]@db.abcd1234567890.supabase.co:5432/postgres");
      expect(sanitized).not.toContain("adminuser");
      expect(sanitized).not.toContain("VerySecretPass!99");
      expect(sanitized).not.toContain("sslmode");

      expect(sanitizeDatabaseUrlForError("not-a-valid-url://bad:pw@")).toBe("<malformed-url>");
      expect(() => normalizeAndValidateHostname("db.test.supabase.co.")).toThrow(DatabaseIsolationError);
    });

    it("rejects missing DATABASE_URL and SQLite URLs when PostgreSQL is required", () => {
      const root = findWorkspaceRoot();
      expect(() =>
        resolveDatabaseUrl({ workspaceRoot: root, envUrl: "", requireRemotePostgres: true })
      ).toThrow(/Missing database configuration/);
      expect(() =>
        resolveDatabaseUrl({ workspaceRoot: root, envUrl: "file:./prisma/dev.db", requireRemotePostgres: true })
      ).toThrow(/SQLite 'file:' URL is not permitted/);
    });

    it("accurately extracts Supabase direct & pooler project refs and detects production hosts including trailing dots", () => {
      expect(
        extractSupabaseProjectRef(new URL(`postgresql://postgres:pw@db.${APPROVED_UC_REF}.supabase.co:5432/postgres`))
      ).toBe(APPROVED_UC_REF);
      expect(
        extractSupabaseProjectRef(
          new URL(`postgresql://postgres.${APPROVED_UC_REF}:pw@aws-0-ap-south-1.pooler.supabase.com:6543/postgres`)
        )
      ).toBe(APPROVED_UC_REF);
      expect(
        extractSupabaseProjectRef(new URL(`postgresql://postgres:pw@db.${APPROVED_UC_REF}.supabase.co.:5432/postgres`))
      ).toBeNull();
      expect(isRemotePostgresUrl("POSTGRESQL://user:pass@localhost:5432/db")).toBe(true);
      expect(isProductionDatabaseHost("postgresql://user:pass@db.evil.supabase.co.:5432/postgres")).toBe(true);
    });
  });
});
