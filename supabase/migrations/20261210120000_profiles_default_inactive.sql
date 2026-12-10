-- New profiles start inactive until an admin explicitly approves them.
-- Previously `is_active` defaulted to true, so anyone completing Google
-- OAuth got a fully active account with zero admin involvement. Every
-- admin-driven creation path (pre-register student, invite teacher,
-- promote existing account) now sets is_active = true explicitly right
-- after creating the row, so only unsupervised self-service sign-ups
-- (Google OAuth with no prior admin action, or the new email/password
-- sign-up form) land in this pending state.
alter table public.profiles
  alter column is_active set default false;
