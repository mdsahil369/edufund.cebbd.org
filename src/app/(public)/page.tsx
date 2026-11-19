import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HomeHero } from "@/components/home/home-hero";
import { ImpactStatsSection } from "@/components/home/impact-stats";
import { HowItWorksSection } from "@/components/home/how-it-works";
import { TrustSection } from "@/components/home/trust-section";
import { HomeCtaSection } from "@/components/home/home-cta";
import { StudentCard } from "@/components/students/student-card";
import { SuccessStoriesGrid } from "@/components/stories/success-stories-grid";
import { TestimonialsGrid } from "@/components/stories/testimonials-grid";
import { SectionHeading } from "@/components/shared/section-heading";
import { Button } from "@/components/ui/button";
import { getFeaturedStudents } from "@/lib/services/students";
import {
  getStudentTestimonials,
  getSuccessStories,
} from "@/lib/services/stories";
import { fundingForStudent, getFundingTotals } from "@/lib/services/funding";
import { toPublicStudent } from "@/lib/students";

// Featured students are read from Supabase on each request so admin changes
// appear without a rebuild.
export const instant = false;

export const metadata: Metadata = {
  title: "EduFund CEBBD — Every student deserves a chance to dream",
  description:
    "Support financially disadvantaged students across Bangladesh. Browse verified student profiles, choose your support, and track every verified donation through EduFund CEBBD.",
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  const [students, totals, stories, testimonials] = await Promise.all([
    getFeaturedStudents(6),
    getFundingTotals(),
    getSuccessStories(),
    getStudentTestimonials(),
  ]);
  const featured = students.map(toPublicStudent);
  // Latest news first on the home page, regardless of the admin sort order.
  const latestStories = [...stories].sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
  );
  const heroStudent = featured[0];
  const heroFunding = heroStudent
    ? fundingForStudent(heroStudent, totals)
    : {
        required: 0,
        raised: 0,
        remaining: 0,
        percent: 0,
        approvedDonationCount: 0,
        supporterCount: 0,
      };

  return (
    <>
      {heroStudent && (
        <HomeHero featuredStudent={heroStudent} funding={heroFunding} />
      )}
      <ImpactStatsSection />

      {stories.length > 0 && (
        <section className="section-pad bg-white">
          <div className="container-page">
            <SectionHeading
              eyebrow="Latest news"
              title="Latest news from our students"
              description="Newest first — the visits, the verified payments and the milestones that turn a sponsorship into a diploma."
              action={
                <Button asChild variant="outline">
                  <Link href="/success-stories">
                    Read more
                    <ArrowRight className="size-4" />
                  </Link>
                </Button>
              }
            />

            <SuccessStoriesGrid stories={latestStories} className="mt-10" />
          </div>
        </section>
      )}

      <section className="section-pad bg-white">
        <div className="container-page">
          <SectionHeading
            eyebrow="Featured students"
            title="Meet students waiting for a chance to continue"
            description="Each of these 18 students has been visited and verified by CEBBD. Every contribution is recorded, reviewed, and paid directly toward their education costs."
            action={
              <Button asChild variant="outline">
                <Link href="/students">
                  View All Students
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            }
          />

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((student) => (
              <StudentCard
                key={student.id}
                student={student}
                funding={fundingForStudent(student, totals)}
              />
            ))}
          </div>

          <div className="mt-10 flex justify-center">
            <Button asChild size="lg" variant="soft">
              <Link href="/students">
                Explore all student profiles
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {testimonials.length > 0 && (
        <section className="border-y border-border bg-surface py-14 sm:py-16">
          <div className="container-page">
            <SectionHeading
              eyebrow="In their words"
              title="What our students say"
              description="Students on what a sponsorship changed for them — in their own words."
            />
            <TestimonialsGrid testimonials={testimonials} className="mt-10" />
          </div>
        </section>
      )}

      <HowItWorksSection />
      <TrustSection />
      <HomeCtaSection />
    </>
  );
}
