import type { Metadata } from "next";
import { TeachersPanel } from "@/components/admin/TeachersPanel";

export const metadata: Metadata = {
  title: "Admin · Teachers | Teacher's Chalk",
};

export default function AdminTeachersPage() {
  return <TeachersPanel />;
}
