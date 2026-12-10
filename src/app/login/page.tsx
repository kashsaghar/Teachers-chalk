import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/LoginForm";
import { getCurrentProfile } from "@/lib/auth";
import { destinationForRole } from "@/lib/roles";

export const metadata: Metadata = {
  title: "Student Login | Teacher's Chalk",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const explicitRedirect = next && next.startsWith("/") ? next : undefined;

  const profile = await getCurrentProfile();
  if (profile) {
    redirect(explicitRedirect ?? destinationForRole(profile.role));
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16 md:px-6">
      <p className="text-center font-caveat text-2xl text-forest">welcome back</p>
      <h1 className="mt-1 text-center font-heading text-3xl font-extrabold text-deep">Student Login</h1>
      <p className="mt-2 text-center text-sm text-cocoa-muted">Sign in to watch your private class recordings.</p>
      <div className="mt-8">
        <Suspense>
          <LoginForm explicitRedirect={explicitRedirect} />
        </Suspense>
      </div>
    </div>
  );
}
