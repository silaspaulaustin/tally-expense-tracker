"use client";

import { useCallback, useState } from "react";
import type { ActionResult } from "@/lib/actions/result";
import { useToast } from "@/components/ToastProvider";
import { useRecordStore, type RecordGateway } from "./useRecordStore";

export interface RecordLabels {
  singular: string; // "expense"
  plural: string; // "expenses"
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Removes the id so a deleted record can be re-created by "Undo". */
function withoutId<T extends { id: string }>(item: T): Omit<T, "id"> {
  const { id: _id, ...rest } = item;
  return rest;
}

/**
 * Everything a page needs to manage one kind of record: the list, the add/edit form,
 * delete with undo, bulk actions, and user feedback through toasts.
 */
export function useRecordManager<T extends { id: string }>(
  gateway: RecordGateway<T, Omit<T, "id">>,
  labels: RecordLabels
) {
  const store = useRecordStore(gateway, labels.plural);
  const { create, update, remove: removeFromStore, replaceFrom } = store;
  const { notify, pushToast } = useToast();
  const [form, setForm] = useState<{ editing: T | null } | null>(null);
  const [busy, setBusy] = useState(false);
  const Title = capitalize(labels.singular);

  const openForm = useCallback((item?: T) => setForm({ editing: item ?? null }), []);
  const closeForm = useCallback(() => setForm(null), []);

  /** Saves the form. Returns an error message to show in the form, or null on success. */
  const submit = useCallback(
    async (input: Omit<T, "id">): Promise<string | null> => {
      const editing = form?.editing;
      const result = editing ? await update(editing.id, input) : await create(input);
      if (!result.ok) return result.error;
      notify(editing ? `${Title} updated` : `${Title} added`);
      setForm(null);
      return null;
    },
    [form, create, update, notify, Title]
  );

  const remove = useCallback(
    async (id: string) => {
      const result = await removeFromStore(id);
      if (!result.ok) {
        notify(result.error, "error");
        return;
      }
      const removed = withoutId(result.data);
      pushToast({
        message: `${Title} deleted`,
        tone: "info",
        action: {
          label: "Undo",
          run: () => {
            void create(removed).then((restored) => {
              if (!restored.ok) notify(`Couldn't restore the ${labels.singular}. ${restored.error}`, "error");
            });
          },
        },
      });
    },
    [removeFromStore, create, notify, pushToast, Title, labels.singular]
  );

  /** Runs a bulk server action that returns the whole list. Returns true on success. */
  const runBulk = useCallback(
    async (action: () => Promise<ActionResult<T[]>>, success: string, tone: "success" | "info" = "success") => {
      setBusy(true);
      const result = await replaceFrom(action);
      setBusy(false);
      if (result.ok) notify(success, tone);
      else notify(result.error, "error");
      return result.ok;
    },
    [replaceFrom, notify]
  );

  return {
    items: store.items,
    status: store.status,
    loadError: store.loadError,
    dismissLoadError: store.dismissLoadError,
    reload: store.reload,
    form,
    openForm,
    closeForm,
    submit,
    remove,
    runBulk,
    busy,
  };
}
