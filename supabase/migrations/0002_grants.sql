-- Tally: table privileges for signed-in users.
-- Some Supabase projects don't automatically grant access to new tables in
-- the public schema. Row Level Security (0001_init.sql) still limits every
-- user to their own rows; these grants only allow the queries to be attempted.
-- Safe to run more than once.

grant usage on schema public to authenticated;
grant select on public.categories to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.expenses, public.income, public.budgets to authenticated;

-- Make the API pick up the new tables and privileges straight away.
notify pgrst, 'reload schema';
