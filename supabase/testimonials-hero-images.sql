-- ============================================================================
-- EduFund CEBBD — Testimonial images for the homepage hero carousel
--
-- Run this once in Supabase → SQL Editor → New query → Run.
-- It is safe to run more than once.
--
-- What it does:
--   1. Makes sure the testimonial image column exists.
--   2. Makes the name and quote optional, because the text can live inside
--      the uploaded image.
-- ============================================================================

alter table public.student_testimonials
  add column if not exists student_image text;

alter table public.student_testimonials
  alter column quote set default '',
  alter column quote drop not null;

alter table public.student_testimonials
  alter column student_name set default '',
  alter column student_name drop not null;

-- Refresh the API schema cache so the new column is readable at once.
notify pgrst, 'reload schema';
