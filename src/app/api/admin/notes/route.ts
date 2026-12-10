import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { listPrivateNotes, createPrivateNote } from "@/lib/content/notes";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { data, error } = await listPrivateNotes(admin);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ notes: data });
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const formData = await request.formData();
  const title = formData.get("title");
  const description = formData.get("description");
  const teacher = formData.get("teacher");
  const subject = formData.get("subject");
  const level = formData.get("level");
  const topic = formData.get("topic");
  const requiredTag = formData.get("requiredTag");
  const file = formData.get("file");

  if (typeof title !== "string" || !title || typeof requiredTag !== "string" || !requiredTag || !(file instanceof File)) {
    return NextResponse.json({ error: "title, requiredTag and file are required" }, { status: 400 });
  }

  try {
    const result = await createPrivateNote(admin, {
      title,
      description: typeof description === "string" && description ? description : undefined,
      teacher: typeof teacher === "string" && teacher ? teacher : undefined,
      subject: typeof subject === "string" && subject ? subject : undefined,
      level: typeof level === "string" && level ? level : undefined,
      topic: typeof topic === "string" && topic ? topic : undefined,
      requiredTag,
      file,
    });
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed to upload note" }, { status: 500 });
  }
}
