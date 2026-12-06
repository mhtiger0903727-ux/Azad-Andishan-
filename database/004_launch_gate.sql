-- Fail closed until email confirmation, abuse protection and live browser tests are verified.
-- The UI flag is not an authorization boundary.
create policy profiles_launch_gate on public.profiles as restrictive for insert to authenticated with check (false);
