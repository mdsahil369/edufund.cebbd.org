"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, MessageSquareQuote, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ImageUploadField } from "@/components/admin/image-uploader";
import {
  deleteTestimonialAction,
  saveTestimonialAction,
} from "@/app/admin/testimonials/actions";
import type { StudentTestimonial } from "@/types";

interface AdminTestimonialsProps {
  testimonials: StudentTestimonial[];
}

interface TestimonialForm {
  id?: string;
  studentName: string;
  image: string;
  quote: string;
  published: boolean;
  order: number;
}

const emptyForm: TestimonialForm = {
  studentName: "",
  image: "",
  quote: "",
  published: true,
  order: 0,
};

export function AdminTestimonials({ testimonials }: AdminTestimonialsProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<TestimonialForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const startCreate = () => {
    setForm({ ...emptyForm, order: testimonials.length + 1 });
    setOpen(true);
  };

  const startEdit = (testimonial: StudentTestimonial) => {
    setForm({
      id: testimonial.id,
      studentName: testimonial.studentName,
      image: testimonial.image ?? "",
      quote: testimonial.quote,
      published: testimonial.published,
      order: testimonial.order,
    });
    setOpen(true);
  };

  const save = async () => {
    setSaving(true);
    const result = await saveTestimonialAction({
      id: form.id,
      studentName: form.studentName,
      image: form.image,
      quote: form.quote,
      published: form.published,
      order: form.order,
    });
    setSaving(false);

    if (!result.ok) {
      toast.error(result.error);
      return;
    }

    toast.success(form.id ? "Testimonial updated." : "Testimonial added.");
    setOpen(false);
    router.refresh();
  };

  const remove = async (testimonial: StudentTestimonial) => {
    if (!window.confirm(`Delete the testimonial from ${testimonial.studentName}?`)) {
      return;
    }

    setBusyId(testimonial.id);
    const result = await deleteTestimonialAction(testimonial.id);
    setBusyId(null);

    if (!result.ok) {
      toast.error(result.error);
      return;
    }

    toast.success("Testimonial deleted.");
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Testimonials"
        description="Testimonial images shown in the automatic carousel at the top of the homepage. The image can already carry the student's message."
        action={
          <Button onClick={startCreate}>
            <Plus className="size-4" />
            Add testimonial
          </Button>
        }
      />

      {testimonials.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-white p-10 text-center">
          <MessageSquareQuote className="mx-auto size-8 text-slate-muted" />
          <p className="mt-3 text-sm font-semibold text-navy">No testimonials yet</p>
          <p className="mt-1 text-[12.5px] text-slate-muted">
            Add a testimonial image and the student&apos;s name. The homepage
            carousel appears as soon as the first one is published.
          </p>
          <Button className="mt-4" onClick={startCreate}>
            <Plus className="size-4" />
            Add testimonial
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {testimonials.map((testimonial) => (
            <article
              key={testimonial.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-border bg-white"
            >
              {testimonial.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={testimonial.image}
                  alt=""
                  className="aspect-square w-full bg-surface object-contain"
                />
              ) : (
                <div className="flex aspect-square w-full items-center justify-center bg-brand-light text-[28px] font-bold text-brand-dark">
                  {testimonial.studentName.slice(0, 2).toUpperCase()}
                </div>
              )}

              <div className="flex items-center justify-between gap-3 px-4 pt-4">
                <p className="min-w-0 truncate text-[13.5px] font-bold text-navy">
                  {testimonial.studentName}
                </p>
                <span className="shrink-0 rounded-full bg-surface px-2 py-0.5 text-[10.5px] font-medium text-slate-muted">
                  {testimonial.published ? "Published" : "Hidden"}
                </span>
              </div>
              <p className="px-4 pt-0.5 text-[10.5px] text-slate-muted">
                Order {testimonial.order}
              </p>

              <div className="mt-4 flex gap-2 border-t border-border p-3">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => startEdit(testimonial)}
                >
                  <Pencil className="size-3.5" />
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-red-600 hover:bg-red-50 hover:text-red-700"
                  onClick={() => remove(testimonial)}
                  disabled={busyId === testimonial.id}
                >
                  {busyId === testimonial.id ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="size-3.5" />
                  )}
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {form.id ? "Edit testimonial" : "Add testimonial"}
            </DialogTitle>
            <DialogDescription>
              Upload the testimonial image. The image carries the student&apos;s
              message, so it shows on its own in the homepage carousel.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <label htmlFor="testimonial-name" className="mb-1 block text-[11.5px] font-semibold text-ink">
                Student name (admin label)
              </label>
              <Input
                id="testimonial-name"
                value={form.studentName}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    studentName: event.target.value,
                  }))
                }
                placeholder="Ayesha Siddiqua"
              />
            </div>

            <ImageUploadField
              value={form.image}
              onChange={(url) => setForm((current) => ({ ...current, image: url }))}
              onRemove={() => setForm((current) => ({ ...current, image: "" }))}
              label="Testimonial image"
              hint="Upload the finished testimonial image. Use a square (1:1) image for the homepage carousel."
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="testimonial-order" className="mb-1 block text-[11.5px] font-semibold text-ink">
                  Display order
                </label>
                <Input
                  id="testimonial-order"
                  type="number"
                  value={form.order}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      order: Number(event.target.value) || 0,
                    }))
                  }
                />
              </div>
              <label className="flex items-center gap-2 self-end pb-2 text-[12.5px] font-medium text-ink">
                <input
                  type="checkbox"
                  checked={form.published}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      published: event.target.checked,
                    }))
                  }
                  className="size-4 accent-[var(--brand)]"
                />
                Show on the homepage
              </label>
            </div>

            <div className="flex justify-end gap-2 border-t border-border pt-4">
              <Button variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button onClick={save} disabled={saving}>
                {saving ? <Loader2 className="size-4 animate-spin" /> : null}
                {form.id ? "Save changes" : "Add testimonial"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
