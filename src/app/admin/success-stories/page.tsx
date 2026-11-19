import type { Metadata } from "next";
import { AdminSuccessStories } from "@/components/admin/admin-success-stories";
import { listStoriesAction } from "./actions";

export const metadata: Metadata = {
  title: "Success stories",
  description: "Write and publish the success stories shown on the public site.",
};

export default async function AdminSuccessStoriesPage() {
  const stories = await listStoriesAction();
  return <AdminSuccessStories stories={stories} />;
}
