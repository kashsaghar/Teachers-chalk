import { NextResponse } from "next/server";
import { requireTeacherOrAdmin } from "@/lib/auth";
import { listPrivateNotes, createPrivateNote } from "@/lib/content/notes";
import { TagNotAuthorizedError } from "@/lib/content/tagAuthorization";

export async function GET() {
  const caller = await requireTeacherOrAdmin();
  if (!caller) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { data, error } = await listPrivateNotes(caller);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ notes: data });
}

export async function POST(request: Request) {
  const caller = await requireTeacherOrAdmin();
  if (!caller) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const formData = await request.formData();
  const title = formData.get("title");
  const description = formData.get("description");
  const subjectSlug = formData.get("subjectSlug");
  const level = formData.get("level");
  const topic = formData.get("topic");
  const requiredTag = formData.get("requiredTag");
  const file = formData.get("file");

  if (
    typeof title !== "string" ||
    !title ||
    typeof requiredTag !== "string" ||
    !requiredTag ||
    typeof subjectSlug !== "string" ||
    !subjectSlug ||
    !(file instanceof File)
  ) {
    return NextResponse.json({ error: "title, subjectSlug, requiredTag and file are required" }, { status: 400 });
  }

  try {
    const result = await createPrivateNote(caller, {
      title,
      description: typeof description === "string" && description ? description : undefined,
      teacher: caller.full_name ?? undefined,
      subjectSlug,
      level: typeof level === "string" && level ? level : undefined,
      topic: typeof topic === "string" && topic ? topic : undefined,
      requiredTag,
      file,
    });
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof TagNotAuthorizedError) return NextResponse.json({ error: err.message }, { status: 403 });
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed to upload note" }, { status: 500 });
  }
}
