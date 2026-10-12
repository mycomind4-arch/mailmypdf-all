-- Allow certified mail with electronic return receipt as an approvable mail class.
-- Additive: widens the check constraint only; existing rows and the immutable
-- approval/hash/idempotency columns are untouched.
alter table public.case_approvals
  drop constraint if exists case_approvals_mail_class_check;

alter table public.case_approvals
  add constraint case_approvals_mail_class_check
  check (mail_class in ('standard', 'certified', 'certified_return_receipt', 'registered'));
