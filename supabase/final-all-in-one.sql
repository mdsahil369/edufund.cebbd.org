-- ============================================================================
-- EduFund CEBBD — final all-in-one migration
--
-- Paste this whole file into the Supabase SQL Editor and run it once.
-- Safe to re-run: every step checks before it changes anything.
--
-- What it does:
--   1. review note columns (admin note that the donor can read)
--   2. indexes for the new admin donation filters
--   3. admin insert / update / delete policies on donations
--      (record a payment for a donor, approve with a note, delete)
--   4. one plan only: 2,100 BDT ($17) monthly sponsorship
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- 1. Review note columns
--    The admin writes a note when approving or rejecting a payment. The donor
--    sees it in "My donations". Columns may be missing on an older database.
-- ----------------------------------------------------------------------------
alter table public.donations add column if not exists submitted_at timestamptz not null default now();
alter table public.donations add column if not exists reviewed_at   timestamptz;
alter table public.donations add column if not exists reviewed_by   uuid references auth.users (id) on delete set null;
alter table public.donations add column if not exists review_note   text;

-- ----------------------------------------------------------------------------
-- 2. Indexes for the admin donation filters
--    today / this month / date range, one donor, one student, one status
-- ----------------------------------------------------------------------------
create index if not exists donations_submitted_at_idx on public.donations (submitted_at desc);
create index if not exists donations_donor_idx        on public.donations (donor_id);
create index if not exists donations_student_idx      on public.donations (student_id);
create index if not exists donations_status_idx       on public.donations (status);

-- ----------------------------------------------------------------------------
-- 3. Admin policies on donations
--    Admin can approve, reject, edit and delete any payment row.
-- ----------------------------------------------------------------------------
drop policy if exists donations_admin_update on public.donations;
create policy donations_admin_update on public.donations
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Admin can also record a payment for any donor (manual entry, help by phone,
-- international transfer). Without this rule every manual entry is refused,
-- because the donor insert rule only allows donor_id = the signed-in user.
drop policy if exists donations_admin_insert on public.donations;
create policy donations_admin_insert on public.donations
  for insert to authenticated
  with check (public.is_admin());

drop policy if exists donations_admin_delete on public.donations;
create policy donations_admin_delete on public.donations
  for delete to authenticated
  using (public.is_admin());

-- ----------------------------------------------------------------------------
-- 4. One plan only: 2,100 BDT per month (shows as $17 at 1 USD = 123 BDT)
--    Existing donation rows are kept unchanged.
-- ----------------------------------------------------------------------------
update public.students
set
  support_monthly = 2100,
  support_monthly_options = array[2100]::integer[]
where support_monthly is distinct from 2100
   or support_monthly_options is distinct from array[2100]::integer[];

-- Keep the unused plan columns valid; the site no longer offers them.
update public.students
set
  support_one_time = array[2100]::integer[],
  support_full_scholarship = required_amount
where support_one_time is distinct from array[2100]::integer[]
   or support_full_scholarship is distinct from required_amount;

commit;

-- ----------------------------------------------------------------------------
-- Verify (run these one by one after the block above)
-- ----------------------------------------------------------------------------
-- select column_name, data_type
--   from information_schema.columns
--  where table_schema = 'public' and table_name = 'donations'
--    and column_name in ('submitted_at', 'reviewed_at', 'reviewed_by', 'review_note');
--
-- select indexname from pg_indexes
--  where schemaname = 'public' and tablename = 'donations';
--
-- select polname, cmd from pg_policies
--  where schemaname = 'public' and tablename = 'donations';
--
-- select full_name, support_monthly, support_monthly_options
--   from public.students order by full_name;
