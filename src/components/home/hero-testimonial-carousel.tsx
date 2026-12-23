"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface HeroTestimonialImage {
  id: string;
  image: string;
  name: string;
}

interface HeroTestimonialCarouselProps {
  testimonials: HeroTestimonialImage[];
  className?: string;
}

/**
 * Testimonial images shown one after another in the homepage hero.
 * Each image already carries its own message, so no text is drawn on top.
 */
export function HeroTestimonialCarousel({
  testimonials,
  className,
}: HeroTestimonialCarouselProps) {
  const [index, setIndex] = useState(0);
  const count = testimonials.length;

  const go = useCallback(
    (next: number) => {
      if (count === 0) return;
      setIndex(((next % count) + count) % count);
    },
    [count],
  );

  useEffect(() => {
    if (count < 2) return;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % count);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [count, index]);

  if (count === 0) return null;

  const active = testimonials[index] ?? testimonials[0];

  return (
    <div className={cn("relative", className)}>
      <div
        className="absolute -inset-2 rounded-[1.7rem] bg-brand-light/30 blur-lg"
        aria-hidden="true"
      />

      <figure className="relative overflow-hidden rounded-2xl border border-border bg-white p-1.5 shadow-[0_1px_2px_rgba(16,42,67,0.05),0_16px_36px_-26px_rgba(16,42,67,0.35)] ring-1 ring-black/[0.02]">
        {/* Square frame: a 1:1 upload fits exactly, on mobile and desktop. */}
        <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-surface">
          {testimonials.map((item, itemIndex) => (
            <Image
              key={item.id}
              src={item.image}
              alt={`${item.name} testimonial`}
              fill
              unoptimized
              sizes="(min-width: 1024px) 400px, 100vw"
              priority={itemIndex === 0}
              className={cn(
                "object-contain transition-opacity duration-700 ease-out",
                itemIndex === index ? "opacity-100" : "opacity-0",
              )}
            />
          ))}
        </div>

        <figcaption className="flex items-center justify-between gap-3 px-2 py-2.5">
          <div className="min-w-0">
            <p className="truncate text-[12px] font-bold text-navy">
              {active.name}
            </p>
            <p className="text-[10px] font-medium tracking-wide text-slate-muted uppercase">
              Student story · {index + 1} of {count}
            </p>
          </div>

          {count > 1 && (
            <div className="flex items-center gap-1.5">
              <div className="mr-1 flex items-center gap-1">
                {testimonials.map((item, itemIndex) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => go(itemIndex)}
                    aria-label={`Show testimonial ${itemIndex + 1}`}
                    aria-current={itemIndex === index ? "true" : undefined}
                    className={cn(
                      "h-1.5 rounded-full transition-all",
                      itemIndex === index
                        ? "w-4 bg-brand"
                        : "w-1.5 bg-border hover:bg-slate-300",
                    )}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => go(index - 1)}
                aria-label="Previous testimonial"
                className="inline-flex size-7 items-center justify-center rounded-full border border-border bg-white text-navy transition hover:border-brand/40 hover:text-brand"
              >
                <ChevronLeft className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={() => go(index + 1)}
                aria-label="Next testimonial"
                className="inline-flex size-7 items-center justify-center rounded-full border border-border bg-white text-navy transition hover:border-brand/40 hover:text-brand"
              >
                <ChevronRight className="size-3.5" />
              </button>
            </div>
          )}
        </figcaption>
      </figure>
    </div>
  );
}
