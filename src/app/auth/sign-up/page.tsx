import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignUpForm } from "@/components/auth/SignUpForm";
import { getCurrentProfile } from "@/lib/auth";
import { destinationForRole } from "@/lib/roles";

export const metadata: Metadata = {
  title: "Sign Up | Teacher's Chalk",
};

export default async function SignUpPage() {
  const profile = await getCurrentProfile();
  if (profile) {
    redirect(destinationForRole(profile.role));
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16 md:px-6">
      <p className="text-center font-caveat text-2xl text-forest">welcome</p>
      <h1 className="mt-1 text-center font-heading text-3xl font-extrabold text-deep">Sign Up</h1>
      <div className="mt-8">
        <SignUpForm />
      </div>
    </div>
  );
}
