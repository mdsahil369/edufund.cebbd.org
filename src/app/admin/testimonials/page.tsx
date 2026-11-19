import type { Metadata } from "next";
import { AdminTestimonials } from "@/components/admin/admin-testimonials";
import { listTestimonialsAction } from "./actions";

export const metadata: Metadata = {
  title: "Student testimonials",
  description: "Manage the student quotes shown on the homepage.",
};

export default async function AdminTestimonialsPage() {
  const testimonials = await listTestimonialsAction();
  return <AdminTestimonials testimonials={testimonials} />;
}
