import type { Metadata } from "next";
import { SubjectSectionsPanel } from "@/components/admin/SubjectSectionsPanel";

export const metadata: Metadata = {
  title: "Admin · Subjects | Teacher's Chalk",
};

export default function AdminSubjectsPage() {
  return <SubjectSectionsPanel />;
}
