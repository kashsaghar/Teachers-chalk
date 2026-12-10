import type { Metadata } from "next";
import { TeacherNotesPanel } from "@/components/teacher/TeacherNotesPanel";

export const metadata: Metadata = {
  title: "Teacher · Notes | Teacher's Chalk",
};

export default function TeacherNotesPage() {
  return <TeacherNotesPanel />;
}
