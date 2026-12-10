import type { Metadata } from "next";
import { SiteSettingsPanel } from "@/components/admin/SiteSettingsPanel";

export const metadata: Metadata = {
  title: "Admin · Site Settings | Teacher's Chalk",
};

export default function AdminSiteSettingsPage() {
  return <SiteSettingsPanel />;
}
