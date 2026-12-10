import { NextResponse } from "next/server";
import { requireTeacherOrAdmin } from "@/lib/auth";
import { listPrivateVideos, createPrivateVideo } from "@/lib/content/videos";
import { TagNotAuthorizedError } from "@/lib/content/tagAuthorization";

export async function GET() {
  const caller = await requireTeacherOrAdmin();
  if (!caller) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { data, error } = await listPrivateVideos(caller);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ videos: data });
}

export async function POST(request: Request) {
  const caller = await requireTeacherOrAdmin();
  if (!caller) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await request.json();
  const { title, description, subjectSlug, level, requiredTag } = body as {
    title?: string;
    description?: string;
    subjectSlug?: string;
    level?: string;
    requiredTag?: string;
  };

  if (!title || !requiredTag || !subjectSlug) {
    return NextResponse.json({ error: "title, subjectSlug and requiredTag are required" }, { status: 400 });
  }

  try {
    const result = await createPrivateVideo(caller, { title, description, subjectSlug, level, requiredTag });
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof TagNotAuthorizedError) return NextResponse.json({ error: err.message }, { status: 403 });
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed to create video" }, { status: 500 });
  }
}
