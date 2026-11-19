"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ImagePlus, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

interface ImageUploadFieldProps {
  value?: string;
  onChange: (url: string) => void;
  onRemove?: () => void;
  label?: string;
  hint?: string;
  bucket?: string;
  className?: string;
}

/**
 * Uploads a single image to a public Supabase storage bucket and hands back its
 * public URL. Used for story feature images and testimonial photos.
 */
export function ImageUploadField({
  value,
  onChange,
  onRemove,
  label = "Feature image",
  hint = "JPG, PNG or WebP up to 5 MB.",
  bucket = "success-stories",
  className,
}: ImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const upload = async (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      toast.error("That image is larger than 5 MB. Please compress it first.");
      return;
    }

    setUploading(true);
    try {
      const supabase = createClient();
      const extension = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
      const path = `${crypto.randomUUID()}.${extension}`;

      const { error } = await supabase.storage.from(bucket).upload(path, file, {
        cacheControl: "31536000",
        contentType: file.type,
        upsert: false,
      });

      if (error) throw new Error(error.message);

      const { data } = supabase.storage.from(bucket).getPublicUrl(path);
      onChange(data.publicUrl);
      toast.success("Image uploaded.");
    } catch (error) {
      console.error("[upload] Failed:", error);
      toast.error(
        error instanceof Error
          ? `Image upload failed: ${error.message}`
          : "Image upload failed.",
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className={className}>
      <p className="mb-1 text-[11.5px] font-semibold text-ink">{label}</p>

      <div className="flex items-start gap-3">
        <div className="relative h-24 w-36 overflow-hidden rounded-lg border border-border bg-muted">
          {value ? (
            <Image
              src={value}
              alt=""
              fill
              sizes="144px"
              unoptimized
              className="object-cover"
            />
          ) : (
            <span className="flex h-full items-center justify-center text-[10.5px] text-slate-muted">
              No image
            </span>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void upload(file);
              event.target.value = "";
            }}
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg border border-border bg-white px-3 py-1.5 text-[12px] font-semibold text-ink transition-colors hover:border-brand/30 hover:text-brand-dark disabled:opacity-60",
            )}
          >
            {uploading ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <ImagePlus className="size-3.5" />
            )}
            {value ? "Replace image" : "Upload image"}
          </button>
          {value && onRemove && (
            <button
              type="button"
              onClick={onRemove}
              className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-red-600 hover:text-red-700"
            >
              <X className="size-3.5" />
              Remove
            </button>
          )}
          <p className="text-[10.5px] text-slate-muted">{hint}</p>
        </div>
      </div>
    </div>
  );
}

interface GalleryUploadProps {
  images: { id: string; url: string; caption: string }[];
  onUpload: (urls: { url: string }[]) => void;
  onDelete: (imageId: string) => void;
  bucket?: string;
  label?: string;
}

/** Multi-image uploader for the extra images shown on a story's detail page. */
export function GalleryUploadField({
  images,
  onUpload,
  onDelete,
  bucket = "success-stories",
  label = "Additional images",
}: GalleryUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const upload = async (files: FileList) => {
    setUploading(true);
    const uploaded: { url: string }[] = [];

    try {
      const supabase = createClient();
      for (const file of Array.from(files).slice(0, 12)) {
        if (file.size > 5 * 1024 * 1024) {
          toast.error(`${file.name} is larger than 5 MB and was skipped.`);
          continue;
        }

        const extension = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
        const path = `${crypto.randomUUID()}.${extension}`;

        const { error } = await supabase.storage
          .from(bucket)
          .upload(path, file, {
            cacheControl: "31536000",
            contentType: file.type,
            upsert: false,
          });

        if (error) {
          toast.error(`Could not upload ${file.name}.`);
          continue;
        }

        const { data } = supabase.storage.from(bucket).getPublicUrl(path);
        uploaded.push({ url: data.publicUrl });
      }

      if (uploaded.length > 0) onUpload(uploaded);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <p className="mb-1 text-[11.5px] font-semibold text-ink">{label}</p>
      <p className="mb-2 text-[10.5px] text-slate-muted">
        These appear in the gallery below the story. You can add as many as you like.
      </p>

      <div className="flex flex-wrap gap-2">
        {images.map((image) => (
          <div
            key={image.id}
            className="group relative h-20 w-28 overflow-hidden rounded-lg border border-border bg-muted"
          >
            <Image
              src={image.url}
              alt={image.caption || ""}
              fill
              sizes="112px"
              unoptimized
              className="object-cover"
            />
            <button
              type="button"
              onClick={() => onDelete(image.id)}
              aria-label="Remove image"
              className="absolute top-1 right-1 inline-flex size-5 items-center justify-center rounded-full bg-black/60 text-white opacity-0 transition-opacity group-hover:opacity-100"
            >
              <X className="size-3" />
            </button>
          </div>
        ))}

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="inline-flex h-20 w-28 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border bg-white text-[10.5px] font-semibold text-slate-muted transition-colors hover:border-brand/40 hover:text-brand-dark disabled:opacity-60"
        >
          {uploading ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <ImagePlus className="size-4" />
          )}
          Add images
        </button>
      </div>

      <input
        ref={inputRef}
        type="file"
        multiple
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        onChange={(event) => {
          const files = event.target.files;
          if (files && files.length > 0) void upload(files);
          event.target.value = "";
        }}
      />
    </div>
  );
}
