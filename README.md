\# Tally: personal expense tracker



A modern expense tracker built with Next.js 14, TypeScript and Tailwind CSS. Add expenses, search and filter them, see where your money goes, and export or share your data. Everything runs in the browser, so there is no account or server to set up.



\*\*Live demo:\*\* \_add your link here after deploying\_



\## Features



\- Add, edit and delete expenses with a date, amount, category and description

\- Form validation with clear messages; amounts are stored as integer cents to avoid rounding errors

\- Dashboard with this month's spending compared to last month, an all-time total, top categories and a 6-month trend chart

\- Search, category filter, date range and sorting on the Expenses page

\- Export to CSV, JSON or TSV, with date, category and amount filters and a live preview of how many rows match

\- Share a snapshot of your expenses through a link, with view-only or edit collaborators (simulated cloud layer, see Known limitations)

\- Undo after deleting, loading placeholders, error handling, a responsive layout, and dialogs that close with the Escape key



\## Tech stack



\- Next.js 14 (App Router) and React 18

\- TypeScript

\- Tailwind CSS

\- Browser localStorage for data; no backend and no extra runtime dependencies



\## Run it locally



You need Node.js 18.17 or newer.



```bash

npm install

npm run dev

```



Then open http://localhost:3000. For a production build, run `npm run build` and then `npm start`.



\## Project structure



\- `src/app/page.tsx`: Overview dashboard

\- `src/app/expenses/page.tsx`: expense list, search, filters, Export and Share buttons

\- `src/app/shared/\[id]/page.tsx`: page that opens a share link

\- `src/components/`: expense form, export dialog, share dialog, charts and shared UI

\- `src/lib/`: types, validation, formatting, analytics, export logic and the cloud-sharing layer



\## How it was built



The export feature was built three ways on separate Git branches: a simple CSV export, an advanced export dialog with formats and filters, and cloud-style sharing with collaborators. I compared them in \[code-analysis.md](code-analysis.md) (architecture, dependencies, error handling, security, performance, extensibility), then merged the best parts into `main` and fixed the problems the comparison found.



\## Known limitations



\- Data is saved in the browser's localStorage, so it stays on one device and browser.

\- Sharing is a demo. A share is a copy stored in the browser that created it, so links do not work on other devices. Collaborator access is checked by a typed email address, which is not real security, and edits to a shared copy do not sync back to the original.

\- Next step would be a real backend (a database plus sign-in with server-side permission checks) behind the existing cloud interface in `src/lib/cloud.ts`.

