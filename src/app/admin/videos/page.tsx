import type { Metadata } from "next";
import { VideosPanel } from "@/components/admin/VideosPanel";

export const metadata: Metadata = {
  title: "Admin · Videos | Teacher's Chalk",
};

export default function AdminVideosPage() {
  return <VideosPanel />;
}
