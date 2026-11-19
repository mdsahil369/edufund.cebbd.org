import type { StudentTestimonial, SuccessStory } from "@/types";

/**
 * Fallback stories used when the Supabase table is unavailable (for example
 * before `supabase/success-stories-schema.sql` has been run). They mirror the
 * seed rows so the public pages never render empty.
 */
export const fallbackStories: SuccessStory[] = [
  {
    id: "story-01",
    slug: "18-diploma-students-shortlisted",
    title: "18 diploma students shortlisted for the 2026–27 session",
    excerpt:
      "From hundreds of SSC and HSC dropouts, CEB carefully shortlisted 18 deserving students who can now begin a Diploma in Engineering with sponsorship support.",
    featureImage: "/images/achievements/achievement-1.svg",
    content:
      "<h2>How the shortlist was built</h2><p>CEB volunteers started with hundreds of applications from students who had dropped out after SSC or HSC, and visited each shortlisted family before a place was offered.</p>",
    published: true,
    order: 1,
    createdAt: "2026-10-01T00:00:00.000Z",
    images: [],
  },
  {
    id: "story-02",
    slug: "home-and-institute-visits-completed",
    title: "Home and institute visits completed for every shortlisted student",
    excerpt:
      "A CEBBD volunteer team visited each shortlisted family and their polytechnic to confirm financial need, enrolment eligibility and the exact fees due.",
    featureImage: "/images/achievements/achievement-2.svg",
    content:
      "<h2>Why visits matter</h2><p>Documents tell you what a family earns. A visit tells you what the household actually spends on rent, medicine and transport.</p>",
    published: true,
    order: 2,
    createdAt: "2026-09-20T00:00:00.000Z",
    images: [],
  },
  {
    id: "story-03",
    slug: "manual-payment-verification",
    title: "Manual payment verification added to every donation",
    excerpt:
      "Every bKash, bank and international transfer now carries a transaction or bank reference that the finance team matches before a donation counts.",
    featureImage: "/images/achievements/achievement-3.svg",
    content:
      "<h2>One reference, one payment</h2><p>Donors submit the transaction ID from their bKash SMS or the bank reference from their transfer slip, and the finance team matches it before approving.</p>",
    published: true,
    order: 3,
    createdAt: "2026-09-05T00:00:00.000Z",
    images: [],
  },
];

/** Testimonials are entirely admin-managed, so there is no fallback content. */
export const fallbackTestimonials: StudentTestimonial[] = [];
