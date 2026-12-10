import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export class TagNotAuthorizedError extends Error {
  constructor(message = "You're not authorized to use that subject/tag combination.") {
    super(message);
    this.name = "TagNotAuthorizedError";
  }
}

/** Pure predicate, unit-tested separately from the DB round trip below. */
export function isTagAllowed(allowedTags: string[] | null | undefined, requiredTag: string): boolean {
  return !!allowedTags?.includes(requiredTag);
}

/** Throws unless an admin has assigned this teacher this subject with this tag. */
export async function assertTeacherTagAllowed(
  teacherId: string,
  subjectSlug: string,
  requiredTag: string
): Promise<void> {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("teacher_assignments")
    .select("allowed_tags")
    .eq("teacher_id", teacherId)
    .eq("subject_slug", subjectSlug)
    .maybeSingle();

  if (!isTagAllowed(data?.allowed_tags, requiredTag)) {
    throw new TagNotAuthorizedError();
  }
}
