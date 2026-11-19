"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Eye,
  EyeOff,
  ExternalLink,
  ImageIcon,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import {
  GalleryUploadField,
  ImageUploadField,
} from "@/components/admin/image-uploader";
import {
  addStoryImagesAction,
  deleteStoryImageAction,
  deleteStoryAction,
  saveStoryAction,
  setStoryPublishedAction,
} from "@/app/admin/success-stories/actions";
import type { SuccessStory } from "@/types";
import { cn } from "@/lib/utils";

interface AdminSuccessStoriesProps {
  stories: SuccessStory[];
}

interface StoryForm {
  id?: string;
  title: string;
  slug: string;
  excerpt: string;
  featureImage: string;
  content: string;
  published: boolean;
  order: number;
}

const emptyForm: StoryForm = {
  title: "",
  slug: "",
  excerpt: "",
  featureImage: "",
  content: "",
  published: true,
  order: 0,
};

export function AdminSuccessStories({ stories }: AdminSuccessStoriesProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<StoryForm>(emptyForm);
  const [existingImages, setExistingImages] = useState<
    { id: string; url: string; caption: string }[]
  >([]);
  const [pendingImages, setPendingImages] = useState<{ url: string }[]>([]);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [preview, setPreview] = useState(false);

  const startCreate = () => {
    setForm({ ...emptyForm, order: stories.length + 1 });
    setExistingImages([]);
    setPendingImages([]);
    setPreview(false);
    setOpen(true);
  };

  const startEdit = (story: SuccessStory) => {
    setForm({
      id: story.id,
      title: story.title,
      slug: story.slug,
      excerpt: story.excerpt,
      featureImage: story.featureImage ?? "",
      content: story.content,
      published: story.published,
      order: story.order,
    });
    setExistingImages(
      story.images.map((image) => ({
        id: image.id,
        url: image.url,
        caption: image.caption,
      })),
    );
    setPendingImages([]);
    setPreview(false);
    setOpen(true);
  };

  const save = async () => {
    setSaving(true);
    const result = await saveStoryAction({
      id: form.id,
      title: form.title,
      slug: form.slug,
      excerpt: form.excerpt,
      featureImage: form.featureImage,
      content: form.content,
      published: form.published,
      order: form.order,
    });

    if (!result.ok) {
      setSaving(false);
      toast.error(result.error);
      return;
    }

    const storyId = result.id ?? form.id;
    if (storyId && pendingImages.length > 0) {
      const imageResult = await addStoryImagesAction(storyId, pendingImages);
      if (!imageResult.ok) {
        toast.error(imageResult.error);
      }
    }

    setSaving(false);
    toast.success(form.id ? "Story updated." : "Story created.");
    setOpen(false);
    router.refresh();
  };

  const togglePublished = async (story: SuccessStory) => {
    setBusyId(story.id);
    const result = await setStoryPublishedAction(story.id, !story.published);
    setBusyId(null);

    if (!result.ok) {
      toast.error(result.error);
      return;
    }

    toast.success(
      story.published
        ? "Story moved to drafts and hidden from the site."
        : "Story is now live on the site.",
    );
    router.refresh();
  };

  const remove = async (story: SuccessStory) => {
    if (
      !window.confirm(
        `Delete “${story.title}”? Its images and detail page will be removed.`,
      )
    ) {
      return;
    }

    setBusyId(story.id);
    const result = await deleteStoryAction(story.id);
    setBusyId(null);

    if (!result.ok) {
      toast.error(result.error);
      return;
    }

    toast.success("Story deleted.");
    router.refresh();
  };

  const removeImage = async (imageId: string) => {
    const result = await deleteStoryImageAction(imageId);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setExistingImages((current) => current.filter((image) => image.id !== imageId));
    toast.success("Image removed.");
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Success Stories"
        description="These stories appear on the public Success Story page. The three newest are also shown on the homepage."
        action={
          <Button onClick={startCreate}>
            <Plus className="size-4" />
            New story
          </Button>
        }
      />

      {stories.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-white p-10 text-center">
          <ImageIcon className="mx-auto size-8 text-slate-muted" />
          <p className="mt-3 text-sm font-semibold text-navy">No stories yet</p>
          <p className="mt-1 text-[12.5px] text-slate-muted">
            Create your first success story — a feature image, a short
            description, and the full detail written or pasted as HTML.
          </p>
          <Button className="mt-4" onClick={startCreate}>
            <Plus className="size-4" />
            New story
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {stories.map((story) => (
            <div
              key={story.id}
              className="flex flex-col gap-4 rounded-2xl border border-border bg-white p-4 sm:flex-row sm:items-center"
            >
              <div className="relative h-20 w-32 shrink-0 overflow-hidden rounded-lg bg-muted">
                {story.featureImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={story.featureImage}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="flex h-full items-center justify-center text-[10px] text-slate-muted">
                    No image
                  </span>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="truncate text-[14px] font-bold text-navy">
                    {story.title}
                  </h3>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[10px] font-bold",
                      story.published
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-amber-50 text-amber-700",
                    )}
                  >
                    {story.published ? "Published" : "Draft"}
                  </span>
                </div>
                <p className="mt-1 line-clamp-2 text-[12px] text-slate-muted">
                  {story.excerpt}
                </p>
                <p className="mt-1 text-[10.5px] text-slate-muted">
                  /{story.slug} · {story.images.length} gallery image
                  {story.images.length === 1 ? "" : "s"} · order {story.order}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => togglePublished(story)}
                  disabled={busyId === story.id}
                >
                  {busyId === story.id ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : story.published ? (
                    <EyeOff className="size-3.5" />
                  ) : (
                    <Eye className="size-3.5" />
                  )}
                  {story.published ? "Unpublish" : "Publish"}
                </Button>
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/success-stories/${story.slug}`} target="_blank">
                    <ExternalLink className="size-3.5" />
                    View
                  </Link>
                </Button>
                <Button variant="outline" size="sm" onClick={() => startEdit(story)}>
                  <Pencil className="size-3.5" />
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-red-600 hover:bg-red-50 hover:text-red-700"
                  onClick={() => remove(story)}
                  disabled={busyId === story.id}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              {form.id ? "Edit success story" : "New success story"}
            </DialogTitle>
            <DialogDescription>
              Paste the full detail from Word or write HTML directly — headings,
              paragraphs, lists, images and tables are all supported.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <label htmlFor="story-title" className="mb-1 block text-[11.5px] font-semibold text-ink">
                Title
              </label>
              <Input
                id="story-title"
                value={form.title}
                onChange={(event) =>
                  setForm((current) => ({ ...current, title: event.target.value }))
                }
                placeholder="How a diploma changed a student's year"
              />
            </div>

            <div>
              <label htmlFor="story-slug" className="mb-1 block text-[11.5px] font-semibold text-ink">
                URL slug
              </label>
              <Input
                id="story-slug"
                value={form.slug}
                onChange={(event) =>
                  setForm((current) => ({ ...current, slug: event.target.value }))
                }
                placeholder="leave empty to generate from the title"
              />
            </div>

            <div>
              <label htmlFor="story-excerpt" className="mb-1 block text-[11.5px] font-semibold text-ink">
                Short description
              </label>
              <Textarea
                id="story-excerpt"
                rows={2}
                value={form.excerpt}
                onChange={(event) =>
                  setForm((current) => ({ ...current, excerpt: event.target.value }))
                }
                placeholder="One or two sentences shown on the story card and at the top of the detail page."
              />
            </div>

            <ImageUploadField
              value={form.featureImage}
              onChange={(url) =>
                setForm((current) => ({ ...current, featureImage: url }))
              }
              onRemove={() =>
                setForm((current) => ({ ...current, featureImage: "" }))
              }
              label="Feature image"
            />

            <div>
              <div className="mb-1 flex items-center justify-between gap-2">
                <label htmlFor="story-content" className="text-[11.5px] font-semibold text-ink">
                  Full detail (HTML allowed)
                </label>
                <button
                  type="button"
                  onClick={() => setPreview((value) => !value)}
                  className="text-[11px] font-semibold text-brand-dark hover:underline"
                >
                  {preview ? "Back to editor" : "Preview"}
                </button>
              </div>

              {preview ? (
                <iframe
                  title="Story preview"
                  sandbox=""
                  className="h-72 w-full rounded-lg border border-border bg-white"
                  srcDoc={`<style>body{font-family:system-ui,sans-serif;font-size:14px;line-height:1.7;color:#172b4d;padding:16px}h2{margin:18px 0 8px;font-size:18px}h3{font-size:15px;margin:14px 0 6px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #e2e8f0;padding:6px 8px;text-align:left}img{max-width:100%;height:auto;border-radius:8px}ul,ol{padding-left:20px}</style>${
                    form.content || "<p>Nothing to preview yet.</p>"
                  }`}
                />
              ) : (
                <Textarea
                  id="story-content"
                  rows={10}
                  value={form.content}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, content: event.target.value }))
                  }
                  placeholder={"<h2>A heading</h2>\n<p>A paragraph…</p>"}
                  className="font-mono text-[12px]"
                />
              )}
              <p className="mt-1 text-[10.5px] text-slate-muted">
                Copy the text from Word, paste it here, and the site cleans it up
                and applies its own styling. Unsafe tags and scripts are removed.
              </p>
            </div>

            {form.id ? (
              <GalleryUploadField
                images={existingImages}
                onUpload={async (images) => {
                  const result = await addStoryImagesAction(form.id!, images);
                  if (!result.ok) {
                    toast.error(result.error);
                    return;
                  }
                  toast.success("Images added.");
                  router.refresh();
                  setExistingImages((current) => [
                    ...current,
                    ...images.map((image, index) => ({
                      id: `pending-${Date.now()}-${index}`,
                      url: image.url,
                      caption: "",
                    })),
                  ]);
                }}
                onDelete={removeImage}
              />
            ) : (
              <div>
                <GalleryUploadField
                  images={pendingImages.map((image, index) => ({
                    id: `pending-${index}`,
                    url: image.url,
                    caption: "",
                  }))}
                  onUpload={(images) =>
                    setPendingImages((current) => [...current, ...images])
                  }
                  onDelete={(imageId) => {
                    const index = Number(imageId.replace("pending-", ""));
                    setPendingImages((current) =>
                      current.filter((_, itemIndex) => itemIndex !== index),
                    );
                  }}
                />
                <p className="mt-1 text-[10.5px] text-slate-muted">
                  Gallery images are attached after the story is saved.
                </p>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="story-order" className="mb-1 block text-[11.5px] font-semibold text-ink">
                  Display order
                </label>
                <Input
                  id="story-order"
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
                Published on the public site
              </label>
            </div>

            <div className="flex justify-end gap-2 border-t border-border pt-4">
              <Button variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button onClick={save} disabled={saving}>
                {saving ? <Loader2 className="size-4 animate-spin" /> : null}
                {form.id ? "Save changes" : "Create story"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
