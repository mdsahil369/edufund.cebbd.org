-- =====================================================================
--  One plan only: $17 monthly sponsorship
--
--  Run `currency-semester.sql` first (it renames support_yearly to
--  support_semester). Then run this file in the Supabase SQL editor. It
--  keeps every existing donation row, and it normalises the student plan
--  columns so the public site and the admin panel show one plan: the
--  monthly amount.
--
--  Default: ২,100 BDT per month. At 1 USD = 123 BDT that shows as $17.
--  If you change the dollar rate in Admin → Settings, the display changes,
--  the stored BDT amount does not.
-- =====================================================================

begin;

-- 1. Monthly plan for every student: 2,100 BDT, one option only.
update public.students
set
  support_monthly = 2100,
  support_monthly_options = array[2100]::integer[]
where support_monthly is distinct from 2100
   or support_monthly_options is distinct from array[2100]::integer[];

-- 2. Keep the unused plan columns valid (the UI no longer offers them).
update public.students
set
  support_one_time = array[2100]::integer[],
  support_semester = 7000,
  support_semester_options = array[7000, 14000]::integer[],
  support_full_scholarship = required_amount
where support_one_time is distinct from array[2100]::integer[]
   or support_semester is distinct from 7000
   or support_semester_options is distinct from array[7000, 14000]::integer[]
   or support_full_scholarship is distinct from required_amount;

-- 3. Dollar rate stays in site settings (default 123).
update public.site_settings
set site = jsonb_set(
  coalesce(site, '{}'::jsonb),
  '{usdToBdt}',
  to_jsonb(coalesce((site ->> 'usdToBdt')::numeric, 123))
)
where site ->> 'usdToBdt' is null;

-- 4. The donations type check already allows 'monthly'. No change is needed,
--    because old one-time / semester rows must stay readable.
--    New donations from the site are always type 'monthly'.

-- 5. Admin can reject or delete any payment, including an approved one.
--    The policies are re-stated so this file also fixes an older database.
drop policy if exists donations_admin_update on public.donations;
create policy donations_admin_update on public.donations
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists donations_admin_delete on public.donations;
create policy donations_admin_delete on public.donations
  for delete to authenticated
  using (public.is_admin());

-- 6. Admin panel now shows a fixed $17 / month plan everywhere. The stored
--    value is 2,100 BDT (section 1), so no other amount column is needed.

commit;

-- ---------------------------------------------------------------------
-- Verify
-- ---------------------------------------------------------------------
-- select id, full_name, support_monthly, support_monthly_options
-- from public.students order by full_name;
--
-- select site ->> 'usdToBdt' as usd_to_bdt from public.site_settings;
--
-- select type, count(*) from public.donations group by type order by type;
