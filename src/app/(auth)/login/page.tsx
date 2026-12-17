import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";

// Reads `reason` and `next` search params to show the session-expired notice.
export const instant = false;

export const metadata: Metadata = {
  title: "Sign in",
  description:
    "Sign in to your EduFund CEBBD donor account to track donations, supported students, and messages.",
  robots: { index: false, follow: true },
};

function safeNextPath(value: string | string[] | undefined): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw) return undefined;
  if (!raw.startsWith("/") || raw.startsWith("//")) return undefined;
  return raw;
}

export default async function LoginPage({
  searchParams,
}: PageProps<"/login">) {
  const params = await searchParams;
  const reason = Array.isArray(params.reason) ? params.reason[0] : params.reason;

  return (
    <LoginForm
      expired={reason === "expired"}
      next={safeNextPath(params.next)}
    />
  );
}
