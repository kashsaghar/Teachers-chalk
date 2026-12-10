import type { Metadata } from "next";
import { SetPasswordForm } from "@/components/auth/SetPasswordForm";

export const metadata: Metadata = {
  title: "Set Password | Teacher's Chalk",
};

export default function SetPasswordPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-16 md:px-6">
      <p className="text-center font-caveat text-2xl text-forest">almost there</p>
      <h1 className="mt-1 text-center font-heading text-3xl font-extrabold text-deep">Set your password</h1>
      <div className="mt-8">
        <SetPasswordForm />
      </div>
    </div>
  );
}
