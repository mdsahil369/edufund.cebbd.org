"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import type { SuccessStory } from "@/types";
import { SuccessStoryCard } from "@/components/stories/success-story-card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SuccessStoriesGridProps {
  stories: SuccessStory[];
  step?: number;
  className?: string;
}

/**
 * Success story cards revealed three at a time. The full list is passed from
 * the server (newest first) so "Load more" never needs another request.
 */
export function SuccessStoriesGrid({
  stories,
  step = 3,
  className,
}: SuccessStoriesGridProps) {
  const [visibleCount, setVisibleCount] = useState(step);

  const visible = stories.slice(0, visibleCount);
  const remaining = stories.length - visible.length;

  return (
    <>
      <div
        className={cn(
          "grid gap-6 sm:grid-cols-2 lg:grid-cols-3",
          className ?? "mt-10",
        )}
      >
        {visible.map((story) => (
          <SuccessStoryCard key={story.id} story={story} />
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
            Load more stories
            <ChevronDown className="size-4" />
          </Button>
        </div>
      )}
    </>
  );
}
