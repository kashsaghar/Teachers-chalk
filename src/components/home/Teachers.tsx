import { FacultyAccordion } from "@/components/teachers/FacultyAccordion";
import type { Teacher } from "@/data/teachers";

export function Teachers({ teachers }: { teachers: Teacher[] }) {
  return <FacultyAccordion teachers={teachers} headingLevel="h2" ctaHref="/teachers" ctaLabel="All faculty" />;
}
