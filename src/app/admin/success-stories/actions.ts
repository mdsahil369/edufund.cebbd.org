"use server";

import { createClient } from "@/lib/supabase/server";
import { sanitizeStoryHtml } from "@/lib/sanitize-story-html";
import { slugify } from "@/lib/utils";
import type { SuccessStory } from "@/types";

export type StoryActionResult =
  | { ok: true; id?: string }
  | { ok: false; error: string };

export interface StoryInput {
  id?: string;
  title: string;
  slug?: string;
  excerpt: string;
  featureImage?: string;
  content: string;
  published: boolean;
  order?: number;
}

const UNAUTHORISED = "Only administrators can manage success stories.";

interface StoryRow {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  feature_image: string | null;
  content_html: string | null;
  published: boolean;
  sort_order: number | string | null;
  created_at: string;
  success_story_images?: {
    id: string;
    story_id: string;
    image_url: string;
    caption: string | null;
    sort_order: number | string | null;
  }[] | null;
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
  return { supabase, user, error: null };
}

function toStory(row: StoryRow): SuccessStory {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt ?? "",
    featureImage: row.feature_image ?? undefined,
    content: row.content_html ?? "",
    published: Boolean(row.published),
    order: Number(row.sort_order) || 0,
    createdAt: row.created_at,
    images: (row.success_story_images ?? [])
      .map((image) => ({
        id: image.id,
        storyId: image.story_id,
        url: image.image_url,
        caption: image.caption ?? "",
        order: Number(image.sort_order) || 0,
      }))
      .sort((a, b) => a.order - b.order),
  };
}

/** Every story, including drafts (admin only). */
export async function listStoriesAction(): Promise<SuccessStory[]> {
  const { supabase, error } = await requireAdmin();
  if (!supabase) {
    console.error("[admin/stories] List blocked:", error);
    return [];
  }

  const { data, error: loadError } = await supabase
    .from("success_stories")
    .select(
      "id, slug, title, excerpt, feature_image, content_html, published, sort_order, created_at, success_story_images ( id, story_id, image_url, caption, sort_order )",
    )
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false })
    .order("sort_order", {
      referencedTable: "success_story_images",
      ascending: true,
    });

  if (loadError) {
    console.error("[admin/stories] Failed to load:", loadError.message);
    return [];
  }

  return ((data ?? []) as unknown as StoryRow[]).map(toStory);
}

export async function saveStoryAction(
  input: StoryInput,
): Promise<StoryActionResult> {
  const { supabase, error } = await requireAdmin();
  if (!supabase) return { ok: false, error: error ?? UNAUTHORISED };

  const title = input.title.trim();
  if (title.length < 5 || title.length > 160) {
    return { ok: false, error: "Enter a title between 5 and 160 characters." };
  }

  const slug = slugify(input.slug?.trim() || title);
  if (!slug) {
    return { ok: false, error: "Use letters and numbers in the slug." };
  }

  const excerpt = input.excerpt.trim().slice(0, 400);
  if (excerpt.length < 20) {
    return {
      ok: false,
      error: "Write a short description of at least 20 characters.",
    };
  }

  const content = sanitizeStoryHtml(input.content);
  const featureImage = input.featureImage?.trim() || null;

  const payload = {
    slug,
    title,
    excerpt,
    feature_image: featureImage,
    content_html: content,
    published: input.published,
    sort_order: Number.isFinite(input.order) ? Number(input.order) : 0,
  };

  if (input.id) {
    const { error: updateError } = await supabase
      .from("success_stories")
      .update(payload)
      .eq("id", input.id);

    if (updateError) {
      console.error("[admin/stories] Update failed:", updateError.message);
      return {
        ok: false,
        error: updateError.message.includes("duplicate")
          ? "Another story already uses this slug."
          : "Could not save this story. Please try again.",
      };
    }

    return { ok: true, id: input.id };
  }

  const { data, error: insertError } = await supabase
    .from("success_stories")
    .insert({ ...payload, id: `story-${crypto.randomUUID().slice(0, 8)}` })
    .select("id")
    .single();

  if (insertError) {
    console.error("[admin/stories] Create failed:", insertError.message);
    return {
      ok: false,
      error: insertError.message.includes("duplicate")
        ? "Another story already uses this slug."
        : "Could not create this story. Please try again.",
    };
  }

  return { ok: true, id: data?.id as string | undefined };
}

export async function deleteStoryAction(id: string): Promise<StoryActionResult> {
  const { supabase, error } = await requireAdmin();
  if (!supabase) return { ok: false, error: error ?? UNAUTHORISED };

  const { error: deleteError } = await supabase
    .from("success_stories")
    .delete()
    .eq("id", id);

  if (deleteError) {
    console.error("[admin/stories] Delete failed:", deleteError.message);
    return { ok: false, error: "Could not delete this story." };
  }

  return { ok: true };
}

export async function setStoryPublishedAction(
  id: string,
  published: boolean,
): Promise<StoryActionResult> {
  const { supabase, error } = await requireAdmin();
  if (!supabase) return { ok: false, error: error ?? UNAUTHORISED };

  const { error: updateError } = await supabase
    .from("success_stories")
    .update({ published })
    .eq("id", id);

  if (updateError) {
    console.error("[admin/stories] Publish toggle failed:", updateError.message);
    return { ok: false, error: "Could not update this story." };
  }

  return { ok: true };
}

/** Adds gallery images that were already uploaded to the story bucket. */
export async function addStoryImagesAction(
  storyId: string,
  images: { url: string; caption?: string }[],
): Promise<StoryActionResult> {
  const { supabase, error } = await requireAdmin();
  if (!supabase) return { ok: false, error: error ?? UNAUTHORISED };

  const clean = images
    .filter((image) => typeof image.url === "string" && image.url.length > 0)
    .slice(0, 20);

  if (clean.length === 0) {
    return { ok: false, error: "Choose at least one image to upload." };
  }

  const { data: last } = await supabase
    .from("success_story_images")
    .select("sort_order")
    .eq("story_id", storyId)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  let order = (Number(last?.sort_order) || 0) + 1;

  const rows = clean.map((image) => ({
    id: `img-${crypto.randomUUID().slice(0, 12)}`,
    story_id: storyId,
    image_url: image.url,
    caption: image.caption?.trim().slice(0, 200) ?? "",
    sort_order: order++,
  }));

  const { error: insertError } = await supabase
    .from("success_story_images")
    .insert(rows);

  if (insertError) {
    console.error("[admin/stories] Image insert failed:", insertError.message);
    return { ok: false, error: "Could not attach those images." };
  }

  return { ok: true };
}

export async function deleteStoryImageAction(
  imageId: string,
): Promise<StoryActionResult> {
  const { supabase, error } = await requireAdmin();
  if (!supabase) return { ok: false, error: error ?? UNAUTHORISED };

  const { error: deleteError } = await supabase
    .from("success_story_images")
    .delete()
    .eq("id", imageId);

  if (deleteError) {
    console.error("[admin/stories] Image delete failed:", deleteError.message);
    return { ok: false, error: "Could not remove this image." };
  }

  return { ok: true };
}
