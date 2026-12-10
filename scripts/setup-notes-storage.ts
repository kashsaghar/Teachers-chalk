/**
 * One-time bootstrap: creates the private "notes" Storage bucket used by the
 * admin Notes panel. Run after supabase/schema.sql has been applied.
 *
 * Usage: node --env-file=.env.local --import tsx scripts/setup-notes-storage.ts
 */
import { createClient } from "@supabase/supabase-js";

const BUCKET = "notes";

async function main() {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );

  const { data: buckets, error: listError } = await supabase.storage.listBuckets();
  if (listError) throw listError;

  if (buckets.some((b) => b.name === BUCKET)) {
    console.log(`Bucket "${BUCKET}" already exists.`);
    return;
  }

  const { error } = await supabase.storage.createBucket(BUCKET, {
    public: false,
    fileSizeLimit: "25MB",
  });
  if (error) throw error;

  console.log(`Created private Storage bucket "${BUCKET}". You can now upload notes from /admin/notes.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
