-- ============================================================================
-- EduFund CEBBD — currency rate + semester system (December 2026)
--
-- Run this ONCE in Supabase → SQL Editor → New query → Run.
-- Run AFTER supabase/schema.sql, donors-schema.sql, cebbd-updates.sql and
-- donation-cap.sql. Safe to re-run.
--
-- What it does:
--   1. Saves the dollar rate in site_settings (site.usdToBdt = 123 by default)
--      so the admin panel can change it under Site Settings.
--   2. Renames the "yearly" plan to "semester":
--        support_semester          = 7,000 BDT (1 semester)
--        support_semester_options  = {7000, 14000} (1 or 2 semesters = 1 year)
--      Monthly plans stay 2,100 / 1,600 / 1,100 BDT ($17 / $13 / $9).
--      Full diploma cost stays 56,000 BDT (8 semesters).
--   3. Recreates the public_students view with the new semester columns.
--   4. Renames donation type 'yearly' to 'semester' (existing rows too).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Dollar → BDT rate in site settings
-- ----------------------------------------------------------------------------
alter table public.site_settings
  alter column site set default '{"usdToBdt": 123}'::jsonb;

update public.site_settings
set site = jsonb_set(coalesce(site, '{}'::jsonb), '{usdToBdt}', '123'::jsonb)
where id = 'default'
  and not (coalesce(site, '{}'::jsonb) ? 'usdToBdt');

-- ----------------------------------------------------------------------------
-- 2. Student plans: yearly → semester
-- ----------------------------------------------------------------------------
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'students'
      and column_name = 'support_yearly'
  ) and not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'students'
      and column_name = 'support_semester'
  ) then
    alter table public.students rename column support_yearly to support_semester;
  end if;
end $$;

alter table public.students
  add column if not exists support_semester_options integer[]
  not null default '{7000,14000}';

update public.students
set support_monthly          = 2100,
    support_monthly_options  = array[2100, 1600, 1100],
    support_semester         = 7000,
    support_semester_options = array[7000, 14000],
    support_full_scholarship = 56000,
    required_amount          = 56000
where category_id = 'cat-diploma';

-- ----------------------------------------------------------------------------
-- 3. Public view with the new columns
--    The column list changed (support_yearly → support_semester), so the view
--    is dropped and recreated.
-- ----------------------------------------------------------------------------
drop view if exists public.public_students;

create view public.public_students
with (security_invoker = false) as
select
  id, slug, full_name, photo_url, gender, district, division, category_id,
  institution, headline, short_bio, story_family, story_challenges,
  story_ambitions, story_financial_needs, story_dreams, previous_exam,
  passing_year, result, future_goal, required_amount, campaign_status,
  visibility, featured, support_one_time, support_monthly,
  support_monthly_options, support_semester, support_semester_options,
  support_full_scholarship, created_at
from public.students
where visibility = 'published';

revoke all on public.public_students from anon, authenticated;
grant select on public.public_students to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 4. Donation type: 'yearly' → 'semester'
-- ----------------------------------------------------------------------------
alter table public.donations drop constraint if exists donations_type_check;

update public.donations
set type = 'semester'
where type = 'yearly';

alter table public.donations add constraint donations_type_check
  check (type in ('one-time', 'monthly', 'semester', 'full-scholarship'));

-- Let PostgREST pick up the changes immediately.
notify pgrst, 'reload schema';

-- ----------------------------------------------------------------------------
-- Verification queries (optional — run separately to confirm)
-- ----------------------------------------------------------------------------
-- select site -> 'usdToBdt' as dollar_rate from public.site_settings where id = 'default';
-- select full_name, support_monthly_options, support_semester,
--        support_semester_options, support_full_scholarship, required_amount
--   from public.public_students limit 3;
-- select type, count(*) from public.donations group by type;

