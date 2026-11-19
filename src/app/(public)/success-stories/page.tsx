import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpenText, HeartHandshake, Sparkles } from "lucide-react";
import { SuccessStoryCard } from "@/components/stories/success-story-card";
import { Button } from "@/components/ui/button";
import { getSuccessStories } from "@/lib/services/stories";

// Stories are managed in the admin panel, so this page is rendered on demand.
export const instant = false;

export const metadata: Metadata = {
  title: "Success Story",
  description:
    "Real stories from the CEBBD education programme — students who continued their diploma, families who were visited and verified, and the milestones behind every sponsorship.",
  alternates: { canonical: "/success-stories" },
};

export default async function SuccessStoriesPage() {
  const stories = await getSuccessStories();

  return (
    <>
      <section className="relative overflow-hidden border-b border-border bg-white">
        <div
          className="pattern-dots absolute inset-y-0 right-0 w-1/3 opacity-40"
          aria-hidden="true"
        />
        <div
          className="absolute -top-32 left-1/2 size-[420px] -translate-x-1/2 rounded-full bg-brand-light/70 blur-3xl"
          aria-hidden="true"
        />
        <div className="container-page relative py-12 sm:py-16 lg:py-20">
          <p className="eyebrow">Success story</p>
          <h1 className="mt-3 max-w-3xl text-3xl leading-[1.1] font-extrabold tracking-tight text-navy sm:text-5xl">
            Every sponsorship becomes a story worth telling.
          </h1>
          <p className="mt-4 max-w-2xl text-[14.5px] leading-relaxed text-slate-muted sm:text-[15.5px]">
            These are the students, families and milestones behind the CEBBD
            education programme. Read how a verified profile turns into a diploma,
            and what your support makes possible on the ground.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link href="/students">
                <HeartHandshake className="size-4" />
                Support a student
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/about">
                How we work
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-[12px] text-slate-muted">
            <span className="flex items-center gap-1.5">
              <BookOpenText className="size-4 text-brand" />
              <strong className="font-semibold text-ink">{stories.length}</strong>{" "}
              stories published
            </span>
            <span className="flex items-center gap-1.5">
              <Sparkles className="size-4 text-brand" />
              Written and updated by the CEBBD team
            </span>
          </div>
        </div>
      </section>

      <section className="section-pad bg-surface">
        <div className="container-page">
          {stories.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-white p-12 text-center">
              <p className="text-sm font-semibold text-navy">
                No stories published yet
              </p>
              <p className="mt-1 text-[12.5px] text-slate-muted">
                Success stories added in the admin panel will appear here.
              </p>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {stories.map((story) => (
                <SuccessStoryCard key={story.id} story={story} />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
