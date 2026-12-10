import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { listPrivateVideos, createPrivateVideo } from "@/lib/content/videos";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { data, error } = await listPrivateVideos(admin);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ videos: data });
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await request.json();
  const { title, description, subject, level, requiredTag } = body as {
    title?: string;
    description?: string;
    subject?: string;
    level?: string;
    requiredTag?: string;
  };

  if (!title || !requiredTag) {
    return NextResponse.json({ error: "title and requiredTag are required" }, { status: 400 });
  }

  try {
    const result = await createPrivateVideo(admin, { title, description, subject, level, requiredTag });
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed to create video" }, { status: 500 });
  }
}
