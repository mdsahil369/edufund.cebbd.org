import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  HeartHandshake,
  ImageIcon,
} from "lucide-react";
import { SuccessStoryCard } from "@/components/stories/success-story-card";
import { Button } from "@/components/ui/button";
import { getSuccessStories, getSuccessStoryBySlug } from "@/lib/services/stories";
import { formatDate } from "@/lib/utils";

// Stories live in Supabase and can change at any time.
export const instant = false;

export async function generateMetadata({
  params,
}: PageProps<"/success-stories/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const story = await getSuccessStoryBySlug(slug);

  if (!story) return { title: "Story not found" };

  return {
    title: `${story.title} — Success Story`,
    description: story.excerpt,
    alternates: { canonical: `/success-stories/${story.slug}` },
    openGraph: {
      title: story.title,
      description: story.excerpt,
      type: "article",
      images: story.featureImage ? [{ url: story.featureImage }] : undefined,
    },
  };
}

export default async function SuccessStoryPage({
  params,
}: PageProps<"/success-stories/[slug]">) {
  const { slug } = await params;
  const story = await getSuccessStoryBySlug(slug);
  if (!story) notFound();

  const others = (await getSuccessStories())
    .filter((item) => item.id !== story.id)
    .slice(0, 3);

  return (
    <>
      <section className="border-b border-border bg-white">
        <div className="container-page py-8 sm:py-10">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-xs text-slate-muted"
          >
            <Link href="/" className="transition-colors hover:text-brand">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <Link
              href="/success-stories"
              className="transition-colors hover:text-brand"
            >
              Success Story
            </Link>
          </nav>

          <p className="eyebrow mt-6">Success story</p>
          <h1 className="mt-3 max-w-4xl text-[1.75rem] leading-[1.15] font-extrabold tracking-tight text-navy break-words sm:text-4xl lg:text-[2.7rem]">
            {story.title}
          </h1>

          <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-slate-muted">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="size-3.5" />
              {formatDate(story.createdAt)}
            </span>
            <span aria-hidden="true">·</span>
            <span>Community Empowerment Bangladesh</span>
            {story.images.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <ImageIcon className="size-3.5" />
                  {story.images.length} photo
                  {story.images.length === 1 ? "" : "s"}
                </span>
              </>
            )}
          </p>

          <p className="mt-5 max-w-3xl text-[15px] leading-relaxed text-slate-muted sm:text-base">
            {story.excerpt}
          </p>
        </div>
      </section>

      <section className="bg-surface py-8 sm:py-12">
        <div className="container-page grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div>
            {story.featureImage && (
              <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-border bg-muted">
                <Image
                  src={story.featureImage}
                  alt={story.title}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 800px"
                  unoptimized
                  className="object-cover"
                />
              </div>
            )}

            <article
              className="story-content mt-6 rounded-2xl border border-border bg-white p-5 sm:p-8"
              // Content is sanitised with an allow-list before it is stored and
              // again when it is read (see src/lib/sanitize-story-html.ts).
              dangerouslySetInnerHTML={{ __html: story.content }}
            />

            {story.images.length > 0 && (
              <div className="mt-8">
                <h2 className="text-lg font-bold text-navy sm:text-xl">
                  More from this story
                </h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {story.images.map((image) => (
                    <figure
                      key={image.id}
                      className="overflow-hidden rounded-xl border border-border bg-white"
                    >
                      <div className="relative aspect-[4/3] w-full bg-muted">
                        <Image
                          src={image.url}
                          alt={image.caption || story.title}
                          fill
                          sizes="(max-width: 768px) 100vw, 400px"
                          unoptimized
                          className="object-cover"
                        />
                      </div>
                      {image.caption && (
                        <figcaption className="px-3 py-2 text-[11.5px] text-slate-muted">
                          {image.caption}
                        </figcaption>
                      )}
                    </figure>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button asChild variant="outline">
                <Link href="/success-stories">
                  <ArrowLeft className="size-4" />
                  All stories
                </Link>
              </Button>
              <Button asChild>
                <Link href="/students">
                  Support a student
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </div>
          </div>

          <aside className="lg:sticky lg:top-24">
            <div className="rounded-2xl border border-brand/15 bg-brand-soft p-5">
              <HeartHandshake className="size-6 text-brand" />
              <p className="mt-3 text-[14px] leading-snug font-semibold text-navy">
                Stories like this start with one sponsorship.
              </p>
              <p className="mt-2 text-[12.5px] leading-relaxed text-slate-muted">
                Choose a verified student, pay manually through bKash or bank, and
                the CEBBD team records every taka against their fees.
              </p>
              <Button asChild className="mt-4 w-full">
                <Link href="/students">
                  Browse students
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </div>
          </aside>
        </div>
      </section>

      {others.length > 0 && (
        <section className="border-t border-border bg-white py-12 sm:py-16">
          <div className="container-page">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="eyebrow">Keep reading</p>
                <h2 className="mt-2 text-2xl font-bold text-navy">
                  More success stories
                </h2>
              </div>
              <Button asChild variant="outline">
                <Link href="/success-stories">
                  View all
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </div>
            <div className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {others.map((item) => (
                <SuccessStoryCard key={item.id} story={item} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
