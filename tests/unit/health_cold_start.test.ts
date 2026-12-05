import { describe, expect, it } from "vitest";
import {
  checkDatabaseHealthWithRetry,
  isTransientDatabaseConnectionError,
} from "@/lib/db";

describe("Phase 12 Database Cold-Start Resilience", () => {
  it("recognizes transient Supabase/Prisma connection errors", () => {
    expect(
      isTransientDatabaseConnectionError(
        new Error(
          "Can't reach database server at aws-0-ap-southeast-2.pooler.supabase.com:5432"
        )
      )
    ).toBe(true);
    const p1001 = Object.assign(new Error("Timed out"), { code: "P1001" });
    expect(isTransientDatabaseConnectionError(p1001)).toBe(true);
    expect(
      isTransientDatabaseConnectionError(new Error("Invalid SQL syntax"))
    ).toBe(false);
  });

  it("recovers from an initial transient cold-start failure within bounded retries", async () => {
    let calls = 0;
    const delays: number[] = [];

    const result = await checkDatabaseHealthWithRetry({
      maxAttempts: 3,
      baseDelayMs: 50,
      queryFn: async () => {
        calls += 1;
        if (calls < 3) {
          throw new Error(
            "Can't reach database server at aws-0-ap-southeast-2.pooler.supabase.com:5432"
          );
        }
        return [{ "?column?": 1 }];
      },
      sleepFn: async (ms) => {
        delays.push(ms);
      },
    });

    expect(result).toEqual({ ok: true, attempts: 3 });
    expect(calls).toBe(3);
    expect(delays).toEqual([50, 100]);
  });

  it("stops after bounded retries on genuine persistent outage (no indefinite retry)", async () => {
    let calls = 0;
    const delays: number[] = [];

    await expect(
      checkDatabaseHealthWithRetry({
        maxAttempts: 3,
        baseDelayMs: 25,
        queryFn: async () => {
          calls += 1;
          throw new Error("ETIMEDOUT connecting to Supabase");
        },
        sleepFn: async (ms) => {
          delays.push(ms);
        },
      })
    ).rejects.toThrow("ETIMEDOUT");

    expect(calls).toBe(3);
    expect(delays).toEqual([25, 50]);
  });

  it("fails immediately on non-transient database errors without retrying", async () => {
    let calls = 0;

    await expect(
      checkDatabaseHealthWithRetry({
        maxAttempts: 3,
        baseDelayMs: 25,
        queryFn: async () => {
          calls += 1;
          throw new Error("permission denied for table SourceRecord");
        },
        sleepFn: async () => {},
      })
    ).rejects.toThrow("permission denied");

    expect(calls).toBe(1);
  });
});
