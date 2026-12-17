-- ============================================================================
-- EduFund CEBBD — donation cap (no over-funding)
--
-- Run AFTER supabase/donors-schema.sql.
-- Run once in the Supabase SQL Editor: Dashboard -> SQL Editor -> New query.
-- Safe to re-run.
--
-- What it does:
--   1. public.student_funding_capacity(student_id) returns the target, the
--      approved total, the pending total and the remaining need.
--   2. A trigger blocks any new pending/approved donation that would push
--      approved + pending above the student's required_amount.
-- ============================================================================

create or replace function public.student_funding_capacity(p_student_id text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with s as (
    select coalesce(required_amount, 0)::numeric as required
    from public.students
    where id = p_student_id
  ),
  d as (
    select
      coalesce(sum(amount) filter (where status = 'approved'), 0)::numeric as approved,
      coalesce(sum(amount) filter (where status = 'pending'), 0)::numeric as pending
    from public.donations
    where student_id = p_student_id
  )
  select case
    when not exists (select 1 from s) then null
    else jsonb_build_object(
      'required',  (select required from s),
      'approved',  d.approved,
      'pending',   d.pending,
      'remaining', greatest(0, (select required from s) - d.approved - d.pending)
    )
  end
  from d;
$$;

revoke all on function public.student_funding_capacity(text) from public;
grant execute on function public.student_funding_capacity(text) to anon, authenticated;

-- Final safety net: the database refuses over-funding even if the UI or an
-- API call skips the checks above. Rejected donations do not count.
create or replace function public.enforce_donation_cap()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_required numeric;
  v_other    numeric;
begin
  if new.status not in ('pending', 'approved') then
    return new;
  end if;

  select coalesce(required_amount, 0) into v_required
  from public.students
  where id = new.student_id;

  if v_required is null or v_required <= 0 then
    return new;
  end if;

  select coalesce(sum(amount), 0) into v_other
  from public.donations
  where student_id = new.student_id
    and status in ('pending', 'approved')
    and id <> new.id;

  if v_other + new.amount > v_required + 0.01 then
    raise exception
      'DONATION_CAP_EXCEEDED: This student only needs % in total.',
      greatest(0, v_required - v_other)
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

drop trigger if exists donations_enforce_cap on public.donations;
create trigger donations_enforce_cap
  before insert or update of amount, status, student_id on public.donations
  for each row
  execute function public.enforce_donation_cap();

notify pgrst, 'reload schema';
