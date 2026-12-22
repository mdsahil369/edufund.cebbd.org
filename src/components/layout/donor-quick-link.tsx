"use client";

import Link from "next/link";
import { LayoutDashboard } from "lucide-react";
import { useDemoData } from "@/lib/store/demo-store";

/**
 * Always-reachable shortcut to the donor dashboard, like a shop's cart button.
 * It sits on the right edge on every public page so a signed-in donor can open
 * their dashboard from anywhere, on mobile and desktop.
 */
export function DonorQuickLink() {
  const { session, hydrated } = useDemoData();

  if (!hydrated || session?.role !== "donor") return null;

  return (
    <Link
      href="/dashboard"
      aria-label="Go to my donor dashboard"
      className="fixed right-4 bottom-21 z-40 inline-flex items-center gap-2 rounded-full border border-brand/25 bg-brand px-4 py-3 text-[13px] font-bold text-white shadow-[0_12px_30px_-10px_rgba(19,139,96,0.8)] transition-transform hover:scale-105 hover:bg-brand-dark sm:right-6 sm:bottom-23"
    >
      <LayoutDashboard className="size-4" aria-hidden="true" />
      My dashboard
    </Link>
  );
}
