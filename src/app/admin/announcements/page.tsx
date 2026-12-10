import type { Metadata } from "next";
import { AnnouncementsPanel } from "@/components/admin/AnnouncementsPanel";

export const metadata: Metadata = {
  title: "Admin · Announcements | Teacher's Chalk",
};

export default function AdminAnnouncementsPage() {
  return <AnnouncementsPanel />;
}
