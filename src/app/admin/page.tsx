import type { Metadata } from "next";
import { StudentsPanel } from "@/components/admin/StudentsPanel";

export const metadata: Metadata = {
  title: "Admin · Students | Teacher's Chalk",
};

export default function AdminStudentsPage() {
  return <StudentsPanel />;
}
