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

  return (
    <div className={cn("relative", className)}>
      <div
        className="absolute -inset-5 rounded-[2.6rem] bg-brand-light/70 blur-2xl"
        aria-hidden="true"
      />

      <figure className="relative overflow-hidden rounded-[2rem] border border-border bg-white shadow-[0_30px_80px_-30px_rgba(16,42,67,0.45)]">
        <div className="relative aspect-[4/5] w-full sm:aspect-[5/5.4]">
          {testimonials.map((item, itemIndex) => (
            <Image
              key={item.id}
              src={item.image}
              alt={`${item.name} testimonial`}
              fill
              unoptimized
              sizes="(min-width: 1024px) 470px, 100vw"
              priority={itemIndex === 0}
              className={cn(
                "object-contain transition-opacity duration-700 ease-out",
                itemIndex === index ? "opacity-100" : "opacity-0",
              )}
            />
          ))}
        </div>

        {count > 1 && (
          <>
            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-navy/45 to-transparent p-3 pt-10">
              <div className="pointer-events-auto flex items-center gap-1.5">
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
                        ? "w-6 bg-white"
                        : "w-1.5 bg-white/50 hover:bg-white/75",
                    )}
                  />
                ))}
              </div>
              <div className="pointer-events-auto flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => go(index - 1)}
                  aria-label="Previous testimonial"
                  className="inline-flex size-8 items-center justify-center rounded-full bg-white/85 text-navy transition hover:bg-white"
                >
                  <ChevronLeft className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => go(index + 1)}
                  aria-label="Next testimonial"
                  className="inline-flex size-8 items-center justify-center rounded-full bg-white/85 text-navy transition hover:bg-white"
                >
                  <ChevronRight className="size-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </figure>
    </div>
  );
}
