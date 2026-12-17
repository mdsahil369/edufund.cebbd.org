import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LockKeyhole } from "lucide-react";
import { DonationWizard } from "@/components/donations/donation-wizard";
import { StudentAvatar } from "@/components/students/student-avatar";
import { getStudentBySlug } from "@/lib/services/students";
import { fundingForStudent, getFundingTotals } from "@/lib/services/funding";
import { Money } from "@/lib/use-currency";
import { toPublicStudent } from "@/lib/students";

// Student slugs live in Supabase and can change at any time, so these pages are
// rendered on demand instead of being pre-generated at build time.
export const instant = false;

export async function generateMetadata({
  params,
}: PageProps<"/students/[slug]/donate">): Promise<Metadata> {
  const { slug } = await params;
  const student = await getStudentBySlug(slug);
  if (!student) return { title: "Support a student" };
  return {
    title: `Support ${student.fullName}`,
    description: `Make a manual donation toward ${student.fullName}'s education. All payments are verified by the CEBBD finance team before they are added to the campaign.`,
    alternates: { canonical: `/students/${student.slug}/donate` },
    robots: { index: false, follow: true },
  };
}

function DonationSkeleton() {
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="h-[520px] animate-pulse rounded-2xl border border-border bg-white" />
      <div className="h-[320px] animate-pulse rounded-2xl border border-border bg-white" />
    </div>
  );
}

export default async function DonatePage({
  params,
}: PageProps<"/students/[slug]/donate">) {
  const { slug } = await params;
  const student = await getStudentBySlug(slug);
  if (!student) notFound();

  const publicStudent = toPublicStudent(student);
  const totals = await getFundingTotals();
  const funding = fundingForStudent(student, totals);

  return (
    <div className="min-h-screen bg-surface">
      <section className="border-b border-border bg-white">
        <div className="container-page flex flex-wrap items-center justify-between gap-3 py-4">
          <div className="min-w-0">
            <p className="eyebrow">Manual payment</p>
            <h1 className="mt-1 text-xl font-extrabold tracking-tight text-navy sm:text-2xl">
              Support {student.fullName}
            </h1>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-border bg-surface px-3 py-2 sm:min-w-[260px]">
            <StudentAvatar name={student.fullName} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px] font-semibold text-navy">
                <Money amount={funding.remaining} /> still needed
              </p>
              <p className="flex items-center gap-1 text-[10.5px] text-slate-muted">
                <LockKeyhole className="size-3 text-brand" />
                No online gateway — verified by hand
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="container-page py-4 sm:py-6">
        <Suspense fallback={<DonationSkeleton />}>
          <DonationWizard student={publicStudent} funding={funding} />
        </Suspense>
      </div>
    </div>
  );
}
