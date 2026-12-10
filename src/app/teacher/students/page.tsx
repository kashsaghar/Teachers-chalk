import type { Metadata } from "next";
import { TeacherStudentsPanel } from "@/components/teacher/TeacherStudentsPanel";

export const metadata: Metadata = {
  title: "Teacher · Students | Teacher's Chalk",
};

export default function TeacherStudentsPage() {
  return <TeacherStudentsPanel />;
}
