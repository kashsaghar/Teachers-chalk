import type { Metadata } from "next";
import { TeacherProfilesPanel } from "@/components/admin/TeacherProfilesPanel";

export const metadata: Metadata = {
  title: "Admin · Faculty | Teacher's Chalk",
};

export default function AdminTeacherProfilesPage() {
  return <TeacherProfilesPanel />;
}
