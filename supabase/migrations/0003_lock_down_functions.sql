-- Tally: stop the API from calling internal functions directly.
-- Fixes the Security Advisor warning "Public Can Execute SECURITY DEFINER Function".
--
-- handle_new_user() runs with elevated rights so it can create a profile when
-- someone signs up. It is only meant to be fired by the trigger on auth.users,
-- never called through the API. Triggers don't need EXECUTE rights, so revoking
-- them leaves sign-up working. Safe to run more than once.

revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- Not security definer, but also trigger-only; no reason to expose it.
revoke execute on function public.set_updated_at() from public, anon, authenticated;

notify pgrst, 'reload schema';
