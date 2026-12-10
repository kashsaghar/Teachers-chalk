import { NextResponse } from "next/server";
import { requireTeacher } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  const teacher = await requireTeacher();
  if (!teacher) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const supabase = createAdminClient();
  const { data: assignments } = await supabase
    .from("teacher_assignments")
    .select("allowed_tags")
    .eq("teacher_id", teacher.id);

  const allowedTags = Array.from(new Set((assignments ?? []).flatMap((a) => a.allowed_tags)));
  if (allowedTags.length === 0) return NextResponse.json({ students: [] });

  const { data: students, error } = await supabase
    .from("profiles")
    .select("id, full_name, email, access_tags")
    .eq("role", "student")
    .overlaps("access_tags", allowedTags);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Only expose the tags this teacher is actually authorized for — never
  // the student's full tag list, and no way to edit them from here.
  const result = (students ?? []).map((student) => ({
    id: student.id,
    full_name: student.full_name,
    email: student.email,
    matching_tags: student.access_tags.filter((tag: string) => allowedTags.includes(tag)),
  }));

  return NextResponse.json({ students: result });
}
