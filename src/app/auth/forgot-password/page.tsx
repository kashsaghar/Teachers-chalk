import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";

export const metadata: Metadata = {
  title: "Reset Password | Teacher's Chalk",
};

export default function ForgotPasswordPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-16 md:px-6">
      <p className="text-center font-caveat text-2xl text-forest">no worries</p>
      <h1 className="mt-1 text-center font-heading text-3xl font-extrabold text-deep">Forgot your password?</h1>
      <div className="mt-8">
        <ForgotPasswordForm />
      </div>
    </div>
  );
}
