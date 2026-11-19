import Link from "next/link";
import Image from "next/image";
import { ArrowRight, CalendarDays, ImageIcon } from "lucide-react";
import type { SuccessStory } from "@/types";
import { cn, formatDate } from "@/lib/utils";

interface SuccessStoryCardProps {
  story: SuccessStory;
  className?: string;
}

export function SuccessStoryCard({ story, className }: SuccessStoryCardProps) {
  return (
    <article
      className={cn(
        "group flex flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-[0_1px_2px_rgba(16,42,67,0.04)] transition-all duration-300 hover:-translate-y-1 hover:border-brand/20 hover:shadow-[0_18px_40px_-26px_rgba(16,42,67,0.35)]",
        className,
      )}
    >
      <Link
        href={`/success-stories/${story.slug}`}
        className="relative block h-48 overflow-hidden bg-muted"
      >
        {story.featureImage ? (
          <Image
            src={story.featureImage}
            alt={story.title}
            fill
            sizes="(max-width: 768px) 100vw, 33vw"
            unoptimized
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <span className="flex h-full items-center justify-center text-slate-muted">
            <ImageIcon className="size-8" />
          </span>
        )}
        {story.images.length > 0 && (
          <span className="absolute right-3 bottom-3 inline-flex items-center gap-1 rounded-full bg-black/45 px-2.5 py-1 text-[10.5px] font-semibold text-white backdrop-blur-sm">
            <ImageIcon className="size-3" />
            {story.images.length} photo{story.images.length === 1 ? "" : "s"}
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <p className="flex items-center gap-1.5 text-[11px] font-medium text-slate-muted">
          <CalendarDays className="size-3.5" />
          {formatDate(story.createdAt)}
        </p>
        <h3 className="mt-2 text-[16px] leading-snug font-bold text-navy">
          <Link
            href={`/success-stories/${story.slug}`}
            className="transition-colors hover:text-brand-dark"
          >
            {story.title}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-3 text-[13px] leading-relaxed text-slate-muted">
          {story.excerpt}
        </p>

        <div className="mt-auto pt-4">
          <Link
            href={`/success-stories/${story.slug}`}
            className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-brand-dark transition-colors hover:text-brand"
          >
            Read the story
            <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}

