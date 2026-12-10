import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { listTeacherProfilesForAdmin, createTeacherProfile, type TeacherProfileInput } from "@/lib/cms/teacherProfiles";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const profiles = await listTeacherProfilesForAdmin();
  return NextResponse.json({ profiles });
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = (await request.json()) as Partial<TeacherProfileInput>;
  if (!body.name) return NextResponse.json({ error: "Name is required" }, { status: 400 });

  try {
    const profile = await createTeacherProfile({
      name: body.name,
      photo: body.photo ?? null,
      subjects: body.subjects ?? [],
      levels: body.levels ?? [],
      qualifications: body.qualifications ?? "",
      yearsExperience: body.yearsExperience ?? 0,
      bio: body.bio ?? "",
      bestResults: body.bestResults ?? null,
    });
    return NextResponse.json({ profile });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create teacher profile" },
      { status: 500 }
    );
  }
}
