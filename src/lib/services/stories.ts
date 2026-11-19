import { createPublicClient } from "@/lib/supabase/public";
import {
  fallbackStories,
  fallbackTestimonials,
} from "@/lib/mock-data/stories";
import { sanitizeStoryHtml } from "@/lib/sanitize-story-html";
import type {
  StudentTestimonial,
  SuccessStory,
  SuccessStoryImage,
} from "@/types";

const STORY_COLUMNS = `
  id,
  slug,
  title,
  excerpt,
  feature_image,
  content_html,
  published,
  sort_order,
  created_at,
  success_story_images ( id, story_id, image_url, caption, sort_order )
`;

interface StoryImageRow {
  id: string;
  story_id: string;
  image_url: string;
  caption: string | null;
  sort_order: number | string | null;
}

interface TestimonialRow {
  id: string;
  student_name: string;
  student_image: string | null;
  quote: string;
  published: boolean;
  sort_order: number | string | null;
  created_at: string;
}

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
  success_story_images?: StoryImageRow[] | null;
}

function toImage(row: StoryImageRow): SuccessStoryImage {
  return {
    id: row.id,
    storyId: row.story_id,
    url: row.image_url,
    caption: row.caption ?? "",
    order: Number(row.sort_order) || 0,
  };
}

export function toStory(row: StoryRow): SuccessStory {
  const images = (row.success_story_images ?? [])
    .map(toImage)
    .sort((a, b) => a.order - b.order);

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt ?? "",
    featureImage: row.feature_image ?? undefined,
    content: sanitizeStoryHtml(row.content_html ?? ""),
    published: Boolean(row.published),
    order: Number(row.sort_order) || 0,
    createdAt: row.created_at,
    images,
  };
}

export async function getSuccessStories(limit?: number): Promise<SuccessStory[]> {
  try {
    const supabase = createPublicClient();
    let query = supabase
      .from("success_stories")
      .select(STORY_COLUMNS)
      .eq("published", true)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false })
      .order("sort_order", {
        referencedTable: "success_story_images",
        ascending: true,
      });

    if (limit) query = query.limit(limit);

    const { data, error } = await query;
    if (error) {
      console.warn("[stories] Using fallback stories:", error.message);
      return limit ? fallbackStories.slice(0, limit) : fallbackStories;
    }

    const stories = ((data ?? []) as unknown as StoryRow[]).map(toStory);
    if (stories.length === 0) {
      return limit ? fallbackStories.slice(0, limit) : fallbackStories;
    }
    return stories;
  } catch (error) {
    console.error(
      "[stories] Failed to read success stories:",
      error instanceof Error ? error.message : error,
    );
    return limit ? fallbackStories.slice(0, limit) : fallbackStories;
  }
}

export async function getSuccessStoryBySlug(
  slug: string,
): Promise<SuccessStory | null> {
  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("success_stories")
      .select(STORY_COLUMNS)
      .eq("slug", slug)
      .eq("published", true)
      .maybeSingle();

    if (error) {
      console.warn("[stories] Story lookup failed:", error.message);
    } else if (data) {
      return toStory(data as unknown as StoryRow);
    }
  } catch (error) {
    console.error(
      "[stories] Failed to read a success story:",
      error instanceof Error ? error.message : error,
    );
  }

  return fallbackStories.find((story) => story.slug === slug) ?? null;
}

export async function getStudentTestimonials(): Promise<StudentTestimonial[]> {
  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("student_testimonials")
      .select(
        "id, student_name, student_image, quote, published, sort_order, created_at",
      )
      .eq("published", true)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (error) {
      console.warn("[testimonials] Using fallback testimonials:", error.message);
      return fallbackTestimonials;
    }

    return ((data ?? []) as unknown as TestimonialRow[]).map((row) => ({
      id: row.id,
      studentName: row.student_name,
      image: row.student_image ?? undefined,
      quote: row.quote,
      published: Boolean(row.published),
      order: Number(row.sort_order) || 0,
      createdAt: row.created_at,
    }));
  } catch (error) {
    console.error(
      "[testimonials] Failed to read testimonials:",
      error instanceof Error ? error.message : error,
    );
    return fallbackTestimonials;
  }
}
