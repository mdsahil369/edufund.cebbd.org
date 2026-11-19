-- ============================================================================
-- EduFund CEBBD — Success Stories + Student Testimonials
--
-- Run this once in Supabase → SQL Editor → New query → Run.
-- Creates:
--   public.success_stories        (one row per story)
--   public.success_story_images   (extra gallery images for a story)
--   public.student_testimonials   (student quotes shown in the home carousel)
--   storage bucket "success-stories" for story / testimonial images
-- ============================================================================

-- ---------------------------------------------------------------- stories ---
create table if not exists public.success_stories (
  id text primary key,
  slug text not null unique,
  title text not null,
  excerpt text not null default '',
  feature_image text,
  -- Rich detail written in the admin panel (pasted from Word or typed as HTML).
  content_html text not null default '',
  published boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists success_stories_order_idx
  on public.success_stories (published, sort_order, created_at desc);

create table if not exists public.success_story_images (
  id text primary key,
  story_id text not null references public.success_stories (id) on delete cascade,
  image_url text not null,
  caption text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists success_story_images_story_idx
  on public.success_story_images (story_id, sort_order);

-- ----------------------------------------------------------- testimonials ---
create table if not exists public.student_testimonials (
  id text primary key,
  student_name text not null,
  student_image text,
  quote text not null,
  published boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists student_testimonials_order_idx
  on public.student_testimonials (published, sort_order);

-- -------------------------------------------------------------------- RLS ---
alter table public.success_stories enable row level security;
alter table public.success_story_images enable row level security;
alter table public.student_testimonials enable row level security;

drop policy if exists success_stories_public_read on public.success_stories;
create policy success_stories_public_read on public.success_stories
  for select
  using (published = true or public.is_admin());

drop policy if exists success_stories_admin_write on public.success_stories;
create policy success_stories_admin_write on public.success_stories
  for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists success_story_images_public_read on public.success_story_images;
create policy success_story_images_public_read on public.success_story_images
  for select
  using (
    public.is_admin()
    or exists (
      select 1
      from public.success_stories s
      where s.id = success_story_images.story_id
        and s.published = true
    )
  );

drop policy if exists success_story_images_admin_write on public.success_story_images;
create policy success_story_images_admin_write on public.success_story_images
  for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists student_testimonials_public_read on public.student_testimonials;
create policy student_testimonials_public_read on public.student_testimonials
  for select
  using (published = true or public.is_admin());

drop policy if exists student_testimonials_admin_write on public.student_testimonials;
create policy student_testimonials_admin_write on public.student_testimonials
  for all
  using (public.is_admin())
  with check (public.is_admin());

-- Keep updated_at current on every save.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists success_stories_touch on public.success_stories;
create trigger success_stories_touch
  before update on public.success_stories
  for each row execute function public.touch_updated_at();

drop trigger if exists student_testimonials_touch on public.student_testimonials;
create trigger student_testimonials_touch
  before update on public.student_testimonials
  for each row execute function public.touch_updated_at();

-- ------------------------------------------------------- storage bucket -----
insert into storage.buckets (id, name, public)
values ('success-stories', 'success-stories', true)
on conflict (id) do nothing;

drop policy if exists success_stories_files_public_read on storage.objects;
create policy success_stories_files_public_read on storage.objects
  for select
  using (bucket_id = 'success-stories');

drop policy if exists success_stories_files_admin_insert on storage.objects;
create policy success_stories_files_admin_insert on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'success-stories' and public.is_admin());

drop policy if exists success_stories_files_admin_update on storage.objects;
create policy success_stories_files_admin_update on storage.objects
  for update
  to authenticated
  using (bucket_id = 'success-stories' and public.is_admin())
  with check (bucket_id = 'success-stories' and public.is_admin());

drop policy if exists success_stories_files_admin_delete on storage.objects;
create policy success_stories_files_admin_delete on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'success-stories' and public.is_admin());

-- -------------------------------------------------------------- seed data ---
-- The milestones that used to live in the code are kept as the first stories,
-- so the public page is never empty. Edit or delete them from the admin panel.
insert into public.success_stories (id, slug, title, excerpt, feature_image, content_html, published, sort_order, created_at)
values
  (
    'story-01',
    '18-diploma-students-shortlisted',
    '18 diploma students shortlisted for the 2026–27 session',
    'From hundreds of SSC and HSC dropouts, CEB carefully shortlisted 18 deserving students who can now begin a Diploma in Engineering with sponsorship support.',
    '/images/achievements/achievement-1.svg',
    '<h2>How the shortlist was built</h2><p>CEB volunteers started with hundreds of applications from students who had dropped out after SSC or HSC. Each shortlisted student was visited at home and at their polytechnic before a place was offered.</p><h2>What happens next</h2><p>Every student on the list is now on the Student Archive page, with their verified fee requirement and a profile written from the home visit.</p>',
    true,
    1,
    '2026-10-01'
  ),
  (
    'story-02',
    'home-and-institute-visits-completed',
    'Home and institute visits completed for every shortlisted student',
    'A CEBBD volunteer team visited each shortlisted family and their polytechnic to confirm financial need, enrolment eligibility and the exact fees due.',
    '/images/achievements/achievement-2.svg',
    '<h2>Why visits matter</h2><p>Documents tell you what a family earns. A visit tells you what the household actually spends on rent, medicine and transport.</p><h2>What we verified</h2><ul><li>Family income and the number of dependants</li><li>Enrolment status and the semester fee schedule</li><li>Whether the student works while studying</li></ul>',
    true,
    2,
    '2026-09-20'
  ),
  (
    'story-03',
    'manual-payment-verification',
    'Manual payment verification added to every donation',
    'Every bKash, bank and international transfer now carries a transaction or bank reference that the finance team matches before a donation counts.',
    '/images/achievements/achievement-3.svg',
    '<h2>One reference, one payment</h2><p>Donors submit the transaction ID from their bKash SMS or the bank reference from their transfer slip. The finance team matches it against the statement before approving the donation.</p><h2>No card details, ever</h2><p>No card number is collected on this site. International donors send directly through their bank and share the reference instead.</p>',
    true,
    3,
    '2026-09-05'
  ),
  (
    'story-04',
    'donors-track-donations',
    'Donors can now track donations from pending to approved',
    'The donor dashboard shows the full history of each contribution, so supporters can see exactly when a payment was verified and added to a campaign.',
    '/images/achievements/achievement-4.svg',
    '<h2>What the dashboard shows</h2><p>Each donation keeps its own status: pending while it waits for review, approved once the money is confirmed, and rejected with a note when a reference cannot be matched.</p><h2>Why we built it</h2><p>Supporters should never have to email us to ask whether their money arrived.</p>',
    true,
    4,
    '2026-08-18'
  ),
  (
    'story-05',
    'three-monthly-sponsorship-tiers',
    'Three sponsorship tiers introduced: $17, $13 and $9 a month',
    'Supporters can now choose full support (2,100 taka), partial support (1,600 taka) or a smaller monthly contribution (1,100 taka) for the same student.',
    '/images/achievements/achievement-5.svg',
    '<h2>Support that fits a budget</h2><p>Not every supporter can cover a full month, and that is fine. Three tiers let more people take part in the same student''s four-year journey.</p><table><thead><tr><th>Tier</th><th>Monthly</th><th>Yearly</th></tr></thead><tbody><tr><td>Full support</td><td>$17 (৳2,100)</td><td>$204 (৳25,200)</td></tr><tr><td>Partial support</td><td>$13 (৳1,600)</td><td>$156 (৳19,200)</td></tr><tr><td>Community support</td><td>$9 (৳1,100)</td><td>$108 (৳13,200)</td></tr></tbody></table>',
    true,
    5,
    '2026-08-01'
  ),
  (
    'story-06',
    'yearly-and-full-scholarship',
    'Yearly and full-scholarship support made available',
    'Donors can cover two semesters at once (7,000 taka) or fund a student''s entire diploma (56,000 taka), with fees paid directly to the institution.',
    '/images/achievements/achievement-6.svg',
    '<h2>Paying the institute, not the family</h2><p>Semester fees are paid straight to the polytechnic against the student''s roll number, and the receipt is kept on file.</p><h2>Four years, one commitment</h2><p>A full scholarship covers the whole diploma: admission, semester fees, and exam fees for eight semesters.</p>',
    true,
    6,
    '2026-07-12'
  )
on conflict (slug) do nothing;

notify pgrst, 'reload schema';
