import type { Metadata } from "next";
import { MfaEnrollment } from "@/components/admin/MfaEnrollment";

export const metadata: Metadata = {
  title: "Admin · Security | Teacher's Chalk",
};

export default function AdminSecurityPage() {
  return <MfaEnrollment />;
}
