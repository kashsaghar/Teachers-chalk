"use client";

import { useEffect, useState } from "react";

type Student = {
  id: string;
  full_name: string | null;
  email: string;
  matching_tags: string[];
};

export function TeacherStudentsPanel() {
  const [students, setStudents] = useState<Student[] | null>(null);

  useEffect(() => {
    let ignore = false;

    (async () => {
      const res = await fetch("/api/teacher/students");
      const data = await res.json();
      if (!ignore && res.ok) setStudents(data.students);
    })();

    return () => {
      ignore = true;
    };
  }, []);

  return (
    <section className="rounded-[26px] bg-white p-6 shadow-[0_18px_40px_rgba(71,60,51,0.14)]">
      <h2 className="font-heading text-lg font-extrabold text-deep">Students</h2>
      <p className="mt-1 text-sm text-cocoa-muted">
        Read-only — students whose access overlaps a subject you&apos;ve been assigned.
      </p>

      <div className="mt-4 space-y-2">
        {students === null && <p className="text-sm text-cocoa-muted">Loading...</p>}
        {students?.length === 0 && (
          <p className="text-sm text-cocoa-muted">No students match your assigned subjects yet.</p>
        )}
        {students?.map((student) => (
          <div key={student.id} className="rounded-[18px] border border-line p-3">
            <p className="text-sm font-semibold text-cocoa">{student.full_name || student.email}</p>
            <p className="text-xs text-cocoa-muted">{student.email}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {student.matching_tags.map((tag) => (
                <span key={tag} className="rounded-full bg-sage-tint px-3 py-1 text-xs text-cocoa">
                  {tag}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
