import type { Metadata } from "next";
import { NotesPanel } from "@/components/admin/NotesPanel";

export const metadata: Metadata = {
  title: "Admin · Notes | Teacher's Chalk",
};

export default function AdminNotesPage() {
  return <NotesPanel />;
}
