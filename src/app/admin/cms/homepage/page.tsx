import type { Metadata } from "next";
import { HomepageSectionsPanel } from "@/components/admin/HomepageSectionsPanel";

export const metadata: Metadata = {
  title: "Admin · Homepage | Teacher's Chalk",
};

export default function AdminHomepagePage() {
  return <HomepageSectionsPanel />;
}
