import type { Metadata } from "next";
import { FacultyAccordion } from "@/components/teachers/FacultyAccordion";
import { getResolvedTeachers } from "@/lib/cms/teacherProfiles";

export const metadata: Metadata = {
  title: "Our Faculty | Teacher's Chalk",
  description: "Meet the subject specialists teaching O Level, A Level, IGCSE, GCSE and Edexcel online at Teacher's Chalk.",
};

export default async function TeachersPage() {
  const teachers = await getResolvedTeachers();
  return <FacultyAccordion teachers={teachers} />;
}
