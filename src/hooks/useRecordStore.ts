"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fail, type ActionResult } from "@/lib/actions/result";

/** The server operations a record list needs. Implemented by server actions. */
export interface RecordGateway<T extends { id: string }, TInput> {
  list(): Promise<ActionResult<T[]>>;
  create(input: TInput): Promise<ActionResult<T>>;
  update(id: string, input: TInput): Promise<ActionResult<T>>;
  remove(id: string): Promise<ActionResult<null>>;
}

export type LoadStatus = "loading" | "ready";

/** A signed-out user can't do anything useful; send them to the login page. */
export function redirectIfSignedOut(result: ActionResult<unknown>): void {
  if (!result.ok && result.code === "unauthenticated") {
    window.location.assign(`/login?error=session&next=${encodeURIComponent(window.location.pathname)}`);
  }
}

/** Calls a server action, turning a network failure into an ordinary failed result. */
export async function call<T>(action: () => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  try {
    const result = await action();
    redirectIfSignedOut(result);
    return result;
  } catch {
    return fail("Couldn't reach the server. Check your connection and try again.");
  }
}

/** Client-side cache of one user's records, kept in sync with the server through a gateway. */
export function useRecordStore<T extends { id: string }, TInput>(
  gateway: RecordGateway<T, TInput>,
  pluralNoun: string
) {
  const [items, setItems] = useState<T[]>([]);
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  const reload = useCallback(async () => {
    const result = await call(() => gateway.list());
    if (result.ok) {
      setItems(result.data);
      setLoadError(null);
    } else {
      setLoadError(`Couldn't load your ${pluralNoun}. ${result.error}`);
    }
    setStatus("ready");
  }, [gateway, pluralNoun]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const create = useCallback(
    async (input: TInput) => {
      const result = await call(() => gateway.create(input));
      if (result.ok) setItems((prev) => [result.data, ...prev]);
      return result;
    },
    [gateway]
  );

  const update = useCallback(
    async (id: string, input: TInput) => {
      const result = await call(() => gateway.update(id, input));
      if (result.ok) setItems((prev) => prev.map((x) => (x.id === id ? result.data : x)));
      return result;
    },
    [gateway]
  );

  /** Removes optimistically; puts the record back if the server refuses. Returns the removed record. */
  const remove = useCallback(
    async (id: string): Promise<ActionResult<T>> => {
      const target = itemsRef.current.find((x) => x.id === id);
      if (!target) return fail("That record no longer exists.", "not_found");
      setItems((prev) => prev.filter((x) => x.id !== id));
      const result = await call(() => gateway.remove(id));
      if (!result.ok) {
        setItems((prev) => (prev.some((x) => x.id === id) ? prev : [target, ...prev]));
        return fail(result.error, result.code);
      }
      return { ok: true, data: target };
    },
    [gateway]
  );

  /** Runs a bulk action that returns the full list (sample data, import, delete all). */
  const replaceFrom = useCallback(async (action: () => Promise<ActionResult<T[]>>) => {
    const result = await call(action);
    if (result.ok) setItems(result.data);
    return result;
  }, []);

  const dismissLoadError = useCallback(() => setLoadError(null), []);

  return {
    items,
    status,
    loadError,
    dismissLoadError,
    reload,
    create,
    update,
    remove,
    replaceFrom,
  };
}
