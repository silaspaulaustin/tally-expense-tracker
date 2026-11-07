# Code analysis: data export branches (v1, v2, v3)

Based on `git diff main <branch>` for each branch. All three branch from the same `main` commit, so every number below is "what this branch adds on top of the base app".

## At a glance

| | v1: simple CSV | v2: advanced export | v3: cloud sharing |
|---|---|---|---|
| Files touched | 2 modified | 1 modified, 2 new | 1 modified, 3 new |
| Lines (added / removed) | +29 / -5 | +255 / -5 | +648 / -0 |
| New dependencies | none | none | none |
| What the user gets | "Export Data" button on Overview, CSV in the order Date, Category, Amount, Description | Export dialog: CSV, JSON or TSV, with date, category and amount filters and a live match count | Share links, collaborators (view or edit), a shared page where editors can add, change and delete expenses |
| Needs a backend | no | no | no in the demo, yes for real use |

## Architecture

**v1** adds no structure. It edits the existing `toCSV` function and puts a button and a handler into the dashboard page. Because the handler lives inside the page component, the export logic can't be reused anywhere else without copying it.

**v2** separates concerns well: `lib/export.ts` holds pure functions (validate options, filter, convert, download) and `ExportDialog.tsx` holds only the screen. The formats live in one `FORMATS` table, so adding a format means one table entry and one converter function.

**v3** is the most layered. `lib/cloud.ts` defines a `CloudStore` interface plus a demo implementation behind it, and the screens only talk to the interface. This is the right shape for replacing the fake with a real backend later. The risk is size: `shared/[id]/page.tsx` is 294 lines and mixes loading, access checks, the edit form and the list in one component.

## Components and code reuse

- v1 reuses `downloadCSV` and `toCSV` (already in `utils.ts`) and adds nothing new.
- v2 reuses `toCSV` for the CSV format, so the CSV output stays consistent with the rest of the app. It adds one large component (169 lines).
- v3 reuses `SegmentBar`, `ExpenseRow`, `EmptyState`, `Skeleton` and `validateDraft` from the base app. That reuse keeps the shared page consistent with the main app, but the edit form on the shared page duplicates the Add/Edit modal instead of reusing it.

## Dependencies

None of the three branches touch `package.json`. All use standard browser APIs: `Blob`, `URL.createObjectURL`, `localStorage`, the `storage` event and `navigator.clipboard`. That keeps install size and supply-chain risk at zero for all three. A real v3 would add a database client and an auth library.

## Error handling

| | Handling | Gaps |
|---|---|---|
| v1 | `try/catch` around the download, toast on failure | none significant |
| v2 | Options validated before export (date order, at least one category, number format, min not above max). The export button is disabled while invalid. `try/catch` around the download | none significant |
| v3 | A `CloudError` class with user-friendly messages. Loading, missing-share and error states on the shared page. Errors shown inline in the dialog and the form | Reads and writes are not atomic. `applyChange` reads the latest copy then writes, but two tabs saving at the same moment can still overwrite each other (last write wins) |

## Security

- **v1 and v2:** No new risk. v1 reuses the CSV formula guard (`csvCell` prefixes cells starting with `=`, `+`, `-`, `@`). **v2 gap:** the TSV converter strips tabs and line breaks but does *not* apply that formula guard, so a description like `=HYPERLINK(...)` would be written as-is into a TSV opened in Excel. JSON needs no guard.
- **v3:** The demo is not secure by design, and the document should say so plainly:
  - Identity is "type an email". Anyone who knows an invited address gets that role.
  - Role checks run in the browser, so anyone can edit the stored data from DevTools.
  - Share IDs are 8 hex characters (about 32 bits), which is guessable at scale. A real backend needs long random IDs plus server-side permission checks.
  - Strengths: input is validated (email format, expense fields), the copy button fails safely, and deleting a share needs a confirmation.

## Performance

- v1 and v2 build the export text in memory in one pass, which is fine for thousands of expenses. v2 re-runs the filter on every keystroke in the dialog, which is also fine at this size.
- v3 deep-copies the whole expense list with `JSON.parse(JSON.stringify(...))` and rewrites the entire shared collection on each save. `localStorage` has a limit of about 5 MB shared across the whole app, so heavy use would eventually fail. The error is caught and shown, but it is still a ceiling. A real backend would store each expense as a row and update only what changed.

## Extensibility

| Future need | v1 | v2 | v3 |
|---|---|---|---|
| Another format (for example XLSX) | rewrite | one table entry plus a converter | n/a |
| Export only filtered or selected rows | rewrite | already built | n/a |
| Real database or accounts | n/a | n/a | replace one class (`LocalCloudStore`) |
| Sync shared edits back to your own expenses | n/a | n/a | not built, needs conflict handling |

## Maintenance issues found in the diffs

- **v1** changes the CSV column order inside the shared `toCSV` function, so it also changes the output of the base app's **Export CSV** button on the Expenses page, not just the new Overview button. It also leaves inconsistent indentation and removes a blank line before `downloadCSV`.
- **v2** leaves the old `exportCSV` function and its imports in `expenses/page.tsx` after the button that used it was replaced, so it is now dead code. Its export filters are independent of the page's own filters, which can surprise a user who filtered the list first and then exported.
- **v3** keeps the base **Export CSV** button and adds **Share** beside it, so the page has two overlapping features. The edit to `expenses/page.tsx` has small indentation and trailing-whitespace problems.
- **v2 and v3 both edit the same area of `src/app/expenses/page.tsx`** (the import block and the button row), so merging them will produce a Git conflict. That conflict is predictable and easy to resolve.

## Recommendation

1. **Adopt v2 as the export foundation.** It has the best structure, no extra dependencies and the most useful features. Fix its TSV formula gap and remove the dead `exportCSV` code.
2. **Keep v1's idea, not its code.** An "Export Data" shortcut on Overview is useful, but it should call v2's `buildExport(expenses, "csv")` instead of changing the shared `toCSV`. That avoids the side effect on the Expenses page. Decide the column order once, in one place.
3. **Take v3's cloud layer as a separate module.** Keep `cloud.ts` and the interface, but treat the shared page and dialog as a prototype until a real backend and server-side permissions exist. Break the 294-line shared page into smaller components, and reuse the main expense form.
4. **Merge order:** v2 first (it is the base), then v3, resolving the conflict in `expenses/page.tsx` by keeping both the **Export** and **Share** buttons.
5. **Before calling v3 done:** write down the limits above (identity by email, client-side checks, localStorage size, no sync back) as known limitations.

## Outcome: what was actually merged

The recommendations above were carried out on a new branch, `feature-data-export-combined`, and `main` now points at the same final commit (`c8fe1a1`).

| Step | Result |
|---|---|
| Base | v2 merged first. It was a fast-forward, so no conflict was possible. |
| v3 merge | One conflict, in `src/app/expenses/page.tsx`. Resolved by keeping both the **Export** and **Share** buttons. The old `exportCSV` function and its unused imports were removed at the same time. |
| TSV formula guard | Fixed. Cells starting with `=`, `+`, `-` or `@` now get a leading apostrophe, as CSV already did. |
| Overview shortcut | Added. The **Export Data** button calls v2's `buildExport(expenses, "csv")`, so the shared `toCSV` was not changed for it. |
| Column order | Changed to Date, Category, Amount, Description for CSV and TSV. JSON uses named fields and is unaffected. |
| v1 | Not merged. Its idea (a one-click export on Overview) lives on through the shortcut above. |

## Still open

- **Column order lives in two places** (`toCSV` in `utils.ts` and `toTSV` in `export.ts`). A future change must be made in both, or the two converters should share one column list.
- **v3 limitations remain as documented above:** identity by typed email, permission checks in the browser, `localStorage` size limit, no sync of shared edits back to the owner's own expenses, and share links that only work in the browser that created them.
- **The 294-line shared page** has not been split into smaller components, and its edit form still duplicates the main expense form.
- **Housekeeping:** the `feature-data-export-v3` branch ends with a commit labelled `WIP`. It is harmless, but it is not a descriptive history entry.
