SET local check_function_bodies = off;

CREATE TABLE "public"."private_notes" (
  "id"           uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "title"        text                     NOT NULL,
  "description"  text,
  "teacher"      text,
  "subject"      text,
  "level"        text,
  "topic"        text,
  "required_tag" text                     NOT NULL,
  "file_path"    text                     NOT NULL,
  "file_name"    text                     NOT NULL,
  "created_at"   timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "private_notes_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."private_notes"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."private_videos" (
  "id"             uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "title"          text                     NOT NULL,
  "description"    text,
  "bunny_video_id" text                     NOT NULL,
  "subject"        text,
  "level"          text,
  "required_tag"   text                     NOT NULL,
  "created_at"     timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "private_videos_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."private_videos"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."profiles" (
  "id"          uuid                     NOT NULL,
  "email"       text                     NOT NULL,
  "full_name"   text,
  "role"        text                     NOT NULL DEFAULT 'student'::text,
  "access_tags" text[]                   NOT NULL DEFAULT '{}'::text[],
  "created_at"  timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "profiles_pkey" PRIMARY KEY (id),
  CONSTRAINT "profiles_role_check" CHECK ((role = ANY (ARRAY['student'::text, 'admin'::text])))
);

ALTER TABLE "public"."profiles"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."theory_exams" (
  "id"                  uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "teacher_id"          uuid                     NOT NULL,
  "title"               text                     NOT NULL,
  "total_marks"         integer                  NOT NULL,
  "exam_paper_url"      text,
  "marking_scheme_path" text,
  "created_at"          timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "theory_exams_pkey" PRIMARY KEY (id),
  CONSTRAINT "theory_exams_total_marks_check" CHECK ((total_marks > 0))
);

ALTER TABLE "public"."theory_exams"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."theory_submissions" (
  "id"                uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "exam_id"           uuid                     NOT NULL,
  "student_name"      text                     NOT NULL,
  "roll_number"       text,
  "answer_sheet_path" text,
  "status"            text                     NOT NULL DEFAULT 'pending'::text,
  "marks_awarded"     integer,
  "grading_feedback"  jsonb,
  "error_message"     text,
  "submitted_at"      timestamp with time zone NOT NULL DEFAULT now(),
  "graded_at"         timestamp with time zone,
  CONSTRAINT "theory_submissions_pkey" PRIMARY KEY (id),
  CONSTRAINT "theory_submissions_status_check" CHECK ((status = ANY (ARRAY['pending'::text, 'grading'::text, 'graded'::text, 'error'::text])))
);

ALTER TABLE "public"."theory_submissions"
  ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.attach_theory_answer_sheet (
  p_submission_id     uuid,
  p_answer_sheet_path text
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$
begin
  update public.theory_submissions
  set answer_sheet_path = p_answer_sheet_path
  where id = p_submission_id and answer_sheet_path is null;

  if not found then
    raise exception 'Submission not found, or an answer sheet was already attached';
  end if;
end;
$function$;

CREATE OR REPLACE FUNCTION public.create_theory_submission (
  p_exam_id      uuid,
  p_student_name text,
  p_roll_number  text
)
  RETURNS TABLE (
    submission_id uuid
  )
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$
declare
  v_id uuid;
begin
  if p_student_name is null or btrim(p_student_name) = '' then
    raise exception 'Student name is required';
  end if;

  if not exists (select 1 from public.theory_exams where id = p_exam_id) then
    raise exception 'Exam not found';
  end if;

  insert into public.theory_submissions (exam_id, student_name, roll_number)
  values (p_exam_id, btrim(p_student_name), nullif(btrim(coalesce(p_roll_number, '')), ''))
  returning id into v_id;

  return query select v_id;
end;
$function$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email);
  return new;
end;
$function$;

ALTER TABLE "public"."profiles"
  ADD CONSTRAINT "profiles_id_fkey" FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE "public"."theory_exams"
  ADD CONSTRAINT "theory_exams_teacher_id_fkey" FOREIGN KEY (teacher_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE "public"."theory_submissions"
  ADD CONSTRAINT "theory_submissions_exam_id_fkey" FOREIGN KEY (exam_id) REFERENCES public.theory_exams(id) ON DELETE CASCADE;

CREATE INDEX theory_exams_teacher_id_idx ON public.theory_exams USING btree (teacher_id);

CREATE INDEX theory_submissions_exam_id_idx ON public.theory_submissions USING btree (exam_id);

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

CREATE POLICY "Users can view their own profile" ON "public"."profiles"
  FOR SELECT
  TO PUBLIC
  USING ((auth.uid() = id));

CREATE POLICY "theory_exams_public_read" ON "public"."theory_exams"
  FOR SELECT
  TO PUBLIC
  USING (true);

CREATE POLICY "theory_exams_teacher_delete" ON "public"."theory_exams"
  FOR DELETE
  TO PUBLIC
  USING ((auth.uid() = teacher_id));

CREATE POLICY "theory_exams_teacher_insert" ON "public"."theory_exams"
  FOR INSERT
  TO PUBLIC
  WITH CHECK ((auth.uid() = teacher_id));

CREATE POLICY "theory_exams_teacher_update" ON "public"."theory_exams"
  FOR UPDATE
  TO PUBLIC
  USING ((auth.uid() = teacher_id))
  WITH CHECK ((auth.uid() = teacher_id));

CREATE POLICY "theory_submissions_teacher_read" ON "public"."theory_submissions"
  FOR SELECT
  TO PUBLIC
  USING ((EXISTS ( SELECT 1
   FROM public.theory_exams te
  WHERE ((te.id = theory_submissions.exam_id) AND (te.teacher_id = auth.uid())))));

CREATE POLICY "answer_sheets_student_insert" ON "storage"."objects"
  FOR INSERT
  TO PUBLIC
  WITH CHECK (((bucket_id = 'answer-sheets'::text) AND (EXISTS ( SELECT 1
   FROM public.theory_exams te
  WHERE ((te.id)::text = (storage.foldername(objects.name))[1])))));

CREATE POLICY "answer_sheets_teacher_read" ON "storage"."objects"
  FOR SELECT
  TO PUBLIC
  USING (((bucket_id = 'answer-sheets'::text) AND (EXISTS ( SELECT 1
   FROM public.theory_exams te
  WHERE (((te.id)::text = (storage.foldername(objects.name))[1]) AND (te.teacher_id = auth.uid()))))));

CREATE POLICY "exam_papers_public_read" ON "storage"."objects"
  FOR SELECT
  TO PUBLIC
  USING ((bucket_id = 'exam-papers'::text));

CREATE POLICY "exam_papers_teacher_delete" ON "storage"."objects"
  FOR DELETE
  TO PUBLIC
  USING (((bucket_id = 'exam-papers'::text) AND (EXISTS ( SELECT 1
   FROM public.theory_exams te
  WHERE (((te.id)::text = (storage.foldername(objects.name))[1]) AND (te.teacher_id = auth.uid()))))));

CREATE POLICY "exam_papers_teacher_insert" ON "storage"."objects"
  FOR INSERT
  TO PUBLIC
  WITH CHECK (((bucket_id = 'exam-papers'::text) AND (EXISTS ( SELECT 1
   FROM public.theory_exams te
  WHERE (((te.id)::text = (storage.foldername(objects.name))[1]) AND (te.teacher_id = auth.uid()))))));

CREATE POLICY "exam_papers_teacher_update" ON "storage"."objects"
  FOR UPDATE
  TO PUBLIC
  USING (((bucket_id = 'exam-papers'::text) AND (EXISTS ( SELECT 1
   FROM public.theory_exams te
  WHERE (((te.id)::text = (storage.foldername(objects.name))[1]) AND (te.teacher_id = auth.uid()))))));

CREATE POLICY "marking_schemes_teacher_all" ON "storage"."objects"
  FOR ALL
  TO PUBLIC
  USING (((bucket_id = 'marking-schemes'::text) AND (EXISTS ( SELECT 1
   FROM public.theory_exams te
  WHERE (((te.id)::text = (storage.foldername(objects.name))[1]) AND (te.teacher_id = auth.uid()))))))
  WITH CHECK (((bucket_id = 'marking-schemes'::text) AND (EXISTS ( SELECT 1
   FROM public.theory_exams te
  WHERE (((te.id)::text = (storage.foldername(objects.name))[1]) AND (te.teacher_id = auth.uid()))))));

REVOKE ALL ON FUNCTION "public"."attach_theory_answer_sheet"(uuid, text) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION "public"."attach_theory_answer_sheet"(uuid, text) TO "anon", "authenticated";

REVOKE ALL ON FUNCTION "public"."attach_theory_answer_sheet"(uuid, text) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."attach_theory_answer_sheet"(uuid, text) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."attach_theory_answer_sheet"(uuid, text) TO "service_role";

REVOKE ALL ON FUNCTION "public"."create_theory_submission"(uuid, text, text) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION "public"."create_theory_submission"(uuid, text, text) TO "anon", "authenticated";

REVOKE ALL ON FUNCTION "public"."create_theory_submission"(uuid, text, text) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."create_theory_submission"(uuid, text, text) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."create_theory_submission"(uuid, text, text) TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."handle_new_user"() TO PUBLIC, "anon", "authenticated";

REVOKE ALL ON FUNCTION "public"."handle_new_user"() FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."handle_new_user"() TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."handle_new_user"() TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."private_notes" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."private_notes" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."private_notes" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."private_notes" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."private_videos" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."private_videos" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."private_videos" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."private_videos" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."profiles" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."profiles" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."profiles" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."profiles" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."theory_exams" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."theory_exams" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."theory_exams" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."theory_exams" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."theory_submissions" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."theory_submissions" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."theory_submissions" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."theory_submissions" TO "service_role";

