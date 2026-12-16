"use client";

import { useState } from "react";
import Image from "next/image";
import { ChevronDown } from "lucide-react";
import type { StudentTestimonial } from "@/types";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function TestimonialCard({
  testimonial,
  className,
}: {
  testimonial: StudentTestimonial;
  className?: string;
}) {
  return (
    <figure
      className={cn(
        "flex h-full flex-col rounded-2xl border border-border bg-white p-5 shadow-[0_1px_2px_rgba(16,42,67,0.04)] sm:p-6",
        className,
      )}
    >
      <span
        aria-hidden
        className="font-heading text-[34px] leading-none text-brand/25 select-none"
      >
        &ldquo;
      </span>
      {testimonial.quote ? (
        <blockquote className="mt-1 line-clamp-6 text-[13.5px] leading-relaxed text-slate-muted">
          {testimonial.quote}
        </blockquote>
      ) : null}
      <figcaption className="mt-5 flex items-center gap-3 border-t border-border pt-4">
        {testimonial.image ? (
          <Image
            src={testimonial.image}
            alt={testimonial.studentName}
            width={44}
            height={44}
            unoptimized
            className="size-11 shrink-0 rounded-full object-cover"
          />
        ) : (
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-light text-[13px] font-bold text-brand-dark">
            {testimonial.studentName.slice(0, 2).toUpperCase()}
          </span>
        )}
        <span className="min-w-0">
          <span className="block truncate text-[13.5px] font-bold text-navy">
            {testimonial.studentName}
          </span>
          <span className="block text-[10.5px] font-medium tracking-wide text-slate-muted uppercase">
            CEBBD student
          </span>
        </span>
      </figcaption>
    </figure>
  );
}

interface TestimonialsGridProps {
  testimonials: StudentTestimonial[];
  step?: number;
  className?: string;
}

/**
 * Student quotes revealed three at a time. Every quote renders exactly once;
 * "Load more" reveals the next three without another request.
 */
export function TestimonialsGrid({
  testimonials,
  step = 3,
  className,
}: TestimonialsGridProps) {
  const [visibleCount, setVisibleCount] = useState(step);

  if (testimonials.length === 0) return null;

  const visible = testimonials.slice(0, visibleCount);
  const remaining = testimonials.length - visible.length;

  return (
    <>
      <div
        className={cn(
          "grid gap-5 sm:grid-cols-2 lg:grid-cols-3",
          className ?? "mt-10",
        )}
      >
        {visible.map((testimonial) => (
          <TestimonialCard key={testimonial.id} testimonial={testimonial} />
        ))}
      </div>

      {remaining > 0 && (
        <div className="mt-8 flex justify-center sm:mt-10">
          <Button
            variant="soft"
            size="lg"
            onClick={() => setVisibleCount((count) => count + step)}
            className="w-full sm:w-auto"
          >
            Load more testimonials
            <ChevronDown className="size-4" />
          </Button>
        </div>
      )}
    </>
  );
}
