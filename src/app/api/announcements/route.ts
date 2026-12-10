import { NextResponse } from "next/server";
import { getCurrentProfile } from "@/lib/auth";
import { listVisibleAnnouncementsFor } from "@/lib/content/announcements";

export async function GET() {
  const profile = await getCurrentProfile();
  if (!profile) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const announcements = await listVisibleAnnouncementsFor(profile.role);
  return NextResponse.json({ announcements });
}
