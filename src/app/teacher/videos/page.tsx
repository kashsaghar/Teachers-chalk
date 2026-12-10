import type { Metadata } from "next";
import { TeacherVideosPanel } from "@/components/teacher/TeacherVideosPanel";

export const metadata: Metadata = {
  title: "Teacher · Videos | Teacher's Chalk",
};

export default function TeacherVideosPage() {
  return <TeacherVideosPanel />;
}
