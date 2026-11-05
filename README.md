# Tally: personal expense tracker

Next.js 14 (App Router), TypeScript, Tailwind CSS. Data lives in your browser's localStorage.

## Run it

1. Install Node.js 18.17 or newer (LTS): https://nodejs.org
2. In a terminal, from this folder:

```
npm install
npm run dev
```

3. Open http://localhost:3000

Production build: `npm run build` then `npm start`.

## Where things are

- `src/app/page.tsx`: Overview dashboard
- `src/app/expenses/page.tsx`: list, search, filters, CSV export
- `src/components/ExpensesContext.tsx`: state, localStorage, add/edit/delete, undo
- `src/components/ExpenseModal.tsx`: add/edit form with validation
- `src/lib/`: types, formatting, validation, analytics, CSV, sample data
