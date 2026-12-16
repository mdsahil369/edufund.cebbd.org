"use server";

import { createClient } from "@/lib/supabase/server";
import type { StudentTestimonial } from "@/types";

export type TestimonialActionResult =
  | { ok: true }
  | { ok: false; error: string };

export interface TestimonialInput {
  id?: string;
  studentName: string;
  image?: string;
  quote: string;
  published: boolean;
  order?: number;
}

const UNAUTHORISED = "Only administrators can manage student testimonials.";

interface TestimonialRow {
  id: string;
  student_name: string;
  student_image: string | null;
  quote: string;
  published: boolean;
  sort_order: number | string | null;
  created_at: string;
}

async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { supabase: null, error: "Your session expired. Please sign in again." };
  }
  if (user.app_metadata?.role !== "admin") {
    return { supabase: null, error: UNAUTHORISED };
  }
  return { supabase, error: null };
}

export async function listTestimonialsAction(): Promise<StudentTestimonial[]> {
  const { supabase, error } = await requireAdmin();
  if (!supabase) {
    console.error("[admin/testimonials] List blocked:", error);
    return [];
  }

  const { data, error: loadError } = await supabase
    .from("student_testimonials")
    .select("id, student_name, student_image, quote, published, sort_order, created_at")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (loadError) {
    console.error("[admin/testimonials] Failed to load:", loadError.message);
    return [];
  }

  return ((data ?? []) as TestimonialRow[]).map((row) => ({
    id: row.id,
    studentName: row.student_name,
    image: row.student_image ?? undefined,
    quote: row.quote,
    published: Boolean(row.published),
    order: Number(row.sort_order) || 0,
    createdAt: row.created_at,
  }));
}

export async function saveTestimonialAction(
  input: TestimonialInput,
): Promise<TestimonialActionResult> {
  const { supabase, error } = await requireAdmin();
  if (!supabase) return { ok: false, error: error ?? UNAUTHORISED };

  const studentName = input.studentName.trim();
  if (studentName.length < 2 || studentName.length > 80) {
    return { ok: false, error: "Enter the student's name (2–80 characters)." };
  }

  // The quote is optional: a testimonial image can already contain the text.
  const quote = input.quote.trim();
  if (quote.length > 600) {
    return { ok: false, error: "Keep the quote under 600 characters." };
  }

  const payload = {
    student_name: studentName,
    student_image: input.image?.trim() || null,
    quote,
    published: input.published,
    sort_order: Number.isFinite(input.order) ? Number(input.order) : 0,
  };

  if (input.id) {
    const { error: updateError } = await supabase
      .from("student_testimonials")
      .update(payload)
      .eq("id", input.id);

    if (updateError) {
      console.error("[admin/testimonials] Update failed:", updateError.message);
      return { ok: false, error: "Could not save this testimonial." };
    }
    return { ok: true };
  }

  const { error: insertError } = await supabase
    .from("student_testimonials")
    .insert({ ...payload, id: `testimonial-${crypto.randomUUID().slice(0, 8)}` });

  if (insertError) {
    console.error("[admin/testimonials] Create failed:", insertError.message);
    return { ok: false, error: "Could not add this testimonial." };
  }

  return { ok: true };
}

export async function deleteTestimonialAction(
  id: string,
): Promise<TestimonialActionResult> {
  const { supabase, error } = await requireAdmin();
  if (!supabase) return { ok: false, error: error ?? UNAUTHORISED };

  const { error: deleteError } = await supabase
    .from("student_testimonials")
    .delete()
    .eq("id", id);

  if (deleteError) {
    console.error("[admin/testimonials] Delete failed:", deleteError.message);
    return { ok: false, error: "Could not delete this testimonial." };
  }

  return { ok: true };
}
