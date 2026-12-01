import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { ForbiddenError, NotFoundError, RepositoryError, ValidationError } from "@/lib/errors";
import { toRepositoryError } from "./errors";
import { budgetMapper, expenseMapper } from "./mappers";
import { SupabaseRecordRepository } from "./record-repository";

type Call = [method: string, args: unknown[]];

/** A stand-in for the Supabase query builder: records every call and resolves to `result`. */
function fakeDb(result: { data: unknown; error: unknown }) {
  const calls: Call[] = [];
  const builder: unknown = new Proxy(
    {},
    {
      get(_target, prop) {
        if (prop === "then") return (resolve: (v: unknown) => void) => resolve(result);
        return (...args: unknown[]) => {
          calls.push([String(prop), args]);
          return builder;
        };
      },
    }
  );
  const db = {
    from: (table: string) => {
      calls.push(["from", [table]]);
      return builder;
    },
  };
  return { db: db as unknown as SupabaseClient, calls };
}

const USER = "11111111-1111-4111-8111-111111111111";

describe("SupabaseRecordRepository", () => {
  it("always scopes reads to the current user", async () => {
    const { db, calls } = fakeDb({ data: [], error: null });
    await new SupabaseRecordRepository(db, "expenses", USER, expenseMapper).list();
    expect(calls).toContainEqual(["eq", ["user_id", USER]]);
  });

  it("stamps the user id on inserts, ignoring anything in the input", async () => {
    const row = { id: "x", date: "2026-11-01", cents: 100, category: "Food", description: "a" };
    const { db, calls } = fakeDb({ data: row, error: null });
    const repo = new SupabaseRecordRepository(db, "expenses", USER, expenseMapper);
    const created = await repo.create({ date: "2026-11-01", cents: 100, category: "Food", description: "a" });
    const insert = calls.find(([m]) => m === "insert");
    expect(insert?.[1][0]).toMatchObject({ user_id: USER, cents: 100 });
    expect(created).toEqual(row);
  });

  it("scopes updates and deletes by id and user", async () => {
    const { db, calls } = fakeDb({ data: [{ id: "x" }], error: null });
    await new SupabaseRecordRepository(db, "income", USER, expenseMapper).remove("x");
    expect(calls).toContainEqual(["eq", ["id", "x"]]);
    expect(calls).toContainEqual(["eq", ["user_id", USER]]);
  });

  it("reports a missing (or someone else's) record as not found", async () => {
    const { db } = fakeDb({ data: [], error: null });
    await expect(new SupabaseRecordRepository(db, "expenses", USER, expenseMapper).remove("x")).rejects.toBeInstanceOf(
      NotFoundError
    );
  });
});

describe("toRepositoryError", () => {
  const cases: [string, new (...args: never[]) => Error][] = [
    ["PGRST116", NotFoundError],
    ["23514", ValidationError],
    ["23503", ValidationError],
    ["42501", ForbiddenError],
    ["XX000", RepositoryError],
  ];

  it.each(cases)("maps %s", (code, type) => {
    const original = console.error;
    console.error = () => {};
    expect(toRepositoryError({ code, message: "raw detail" })).toBeInstanceOf(type);
    console.error = original;
  });

  it("explains a missing schema instead of blaming the connection", () => {
    const original = console.error;
    console.error = () => {};
    expect(toRepositoryError({ code: "PGRST205", message: "x" }).message).toContain("0001_init.sql");
    console.error = original;
  });

  it("never exposes the raw database message", () => {
    const original = console.error;
    console.error = () => {};
    expect(toRepositoryError({ code: "XX000", message: "secret internals" }).message).not.toContain("secret");
    console.error = original;
  });
});

describe("budgetMapper", () => {
  it("stores months as the first day and reads them back as YYYY-MM", () => {
    expect(budgetMapper.toRow({ month: "2026-11", category: null, cents: 5 })).toEqual({
      month: "2026-11-01",
      category: null,
      cents: 5,
    });
    expect(budgetMapper.toDomain({ id: 1, month: "2026-11-01", category: null, cents: "5" })).toEqual({
      id: "1",
      month: "2026-11",
      category: null,
      cents: 5,
    });
  });
});
