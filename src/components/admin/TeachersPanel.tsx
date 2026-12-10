"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { subjects } from "@/data/subjects";

type Teacher = {
  id: string;
  email: string;
  full_name: string | null;
  is_active: boolean;
};

type Assignment = { subject_slug: string; allowed_tags: string[] };

export function TeachersPanel() {
  const [teachers, setTeachers] = useState<Teacher[] | null>(null);
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [inviting, setInviting] = useState(false);
  const [inviteMessage, setInviteMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [assignments, setAssignments] = useState<Record<string, Assignment[]>>({});
  const [newSubject, setNewSubject] = useState<Record<string, string>>({});
  const [newTags, setNewTags] = useState<Record<string, string>>({});

  const loadTeachers = async () => {
    const res = await fetch("/api/admin/teachers");
    const data = await res.json();
    if (res.ok) setTeachers(data.teachers);
  };

  const loadAssignments = async (teacherId: string) => {
    const res = await fetch(`/api/admin/teachers/${teacherId}/assignments`);
    const data = await res.json();
    if (res.ok) setAssignments((prev) => ({ ...prev, [teacherId]: data.assignments }));
  };

  useEffect(() => {
    let ignore = false;

    (async () => {
      const res = await fetch("/api/admin/teachers");
      const data = await res.json();
      if (ignore || !res.ok) return;
      setTeachers(data.teachers);
      for (const teacher of data.teachers as Teacher[]) {
        const assignmentsRes = await fetch(`/api/admin/teachers/${teacher.id}/assignments`);
        const assignmentsData = await assignmentsRes.json();
        if (!ignore && assignmentsRes.ok) {
          setAssignments((prev) => ({ ...prev, [teacher.id]: assignmentsData.assignments }));
        }
      }
    })();

    return () => {
      ignore = true;
    };
  }, []);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviting(true);
    setError(null);
    setInviteMessage(null);

    const res = await fetch("/api/admin/teachers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, fullName }),
    });
    const data = await res.json();
    setInviting(false);

    if (!res.ok) {
      setError(data.error || "Failed to invite teacher");
      return;
    }

    setInviteMessage(
      data.invited
        ? `Invitation sent to ${email}.`
        : `${email} already had an account — it's now a teacher and a password-set link was sent.`
    );
    setEmail("");
    setFullName("");
    loadTeachers();
  };

  const toggleActive = async (teacher: Teacher) => {
    await fetch(`/api/admin/teachers/${teacher.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !teacher.is_active }),
    });
    loadTeachers();
  };

  const removeTeacher = async (teacher: Teacher) => {
    if (!confirm(`Remove ${teacher.full_name || teacher.email}? Their uploaded content stays, but un-owned.`)) return;
    await fetch(`/api/admin/teachers/${teacher.id}`, { method: "DELETE" });
    loadTeachers();
  };

  const addAssignment = async (teacherId: string) => {
    const subjectSlug = newSubject[teacherId];
    const allowedTags = (newTags[teacherId] || "")
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    if (!subjectSlug || allowedTags.length === 0) return;

    await fetch(`/api/admin/teachers/${teacherId}/assignments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subjectSlug, allowedTags }),
    });
    setNewSubject((prev) => ({ ...prev, [teacherId]: "" }));
    setNewTags((prev) => ({ ...prev, [teacherId]: "" }));
    loadAssignments(teacherId);
  };

  const removeAssignment = async (teacherId: string, subjectSlug: string) => {
    await fetch(`/api/admin/teachers/${teacherId}/assignments`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subjectSlug }),
    });
    loadAssignments(teacherId);
  };

  return (
    <section className="rounded-[26px] bg-white p-6 shadow-[0_18px_40px_rgba(71,60,51,0.14)]">
      <h2 className="font-heading text-lg font-extrabold text-deep">Teachers</h2>

      <form onSubmit={handleInvite} className="mt-4 space-y-3 rounded-[22px] bg-sage-tint p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input
            type="email"
            required
            placeholder="Teacher email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="min-h-11 rounded-full border-[1.5px] border-line bg-cream px-4 py-2 text-sm focus:border-forest focus:outline-none"
          />
          <input
            type="text"
            placeholder="Full name (optional)"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="min-h-11 rounded-full border-[1.5px] border-line bg-cream px-4 py-2 text-sm focus:border-forest focus:outline-none"
          />
        </div>
        <Button type="submit" size="md" disabled={inviting}>
          {inviting ? "Inviting..." : "Invite teacher"}
        </Button>
        {error && <p className="text-sm text-stamp">{error}</p>}
      </form>

      {inviteMessage && (
        <div className="mt-3 rounded-[18px] border border-butter bg-butter-tint p-3 text-sm text-cocoa">
          {inviteMessage}
        </div>
      )}

      <div className="mt-6 space-y-4">
        {teachers === null && <p className="text-sm text-cocoa-muted">Loading...</p>}
        {teachers?.length === 0 && <p className="text-sm text-cocoa-muted">No teachers yet.</p>}
        {teachers?.map((teacher) => {
          const teacherAssignments = assignments[teacher.id] ?? [];
          const assignedSlugs = new Set(teacherAssignments.map((a) => a.subject_slug));
          const availableSubjects = subjects.filter((s) => !assignedSlugs.has(s.slug));

          return (
            <div key={teacher.id} className="rounded-[22px] border border-line p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-cocoa">
                    {teacher.full_name || teacher.email}{" "}
                    {!teacher.is_active && <span className="text-stamp">(inactive)</span>}
                  </p>
                  <p className="text-xs text-cocoa-muted">{teacher.email}</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    onClick={() => toggleActive(teacher)}
                    className="rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-cocoa hover:bg-sage-tint"
                  >
                    {teacher.is_active ? "Deactivate" : "Activate"}
                  </button>
                  <button
                    onClick={() => removeTeacher(teacher)}
                    aria-label={`Remove ${teacher.full_name || teacher.email}`}
                    className="flex h-9 w-9 items-center justify-center rounded-full text-stamp hover:bg-peach-tint"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="mt-3 space-y-2">
                {teacherAssignments.map((a) => {
                  const label = subjects.find((s) => s.slug === a.subject_slug)?.label ?? a.subject_slug;
                  return (
                    <div key={a.subject_slug} className="flex items-center justify-between rounded-[16px] bg-sage-tint px-3 py-2">
                      <div>
                        <span className="text-sm font-semibold text-cocoa">{label}</span>
                        <span className="ml-2 text-xs text-cocoa-muted">{a.allowed_tags.join(", ")}</span>
                      </div>
                      <button
                        onClick={() => removeAssignment(teacher.id, a.subject_slug)}
                        aria-label={`Remove ${label} assignment`}
                      >
                        <X className="h-3.5 w-3.5 text-cocoa-muted" />
                      </button>
                    </div>
                  );
                })}

                {availableSubjects.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    <select
                      value={newSubject[teacher.id] || ""}
                      onChange={(e) => setNewSubject((prev) => ({ ...prev, [teacher.id]: e.target.value }))}
                      className="min-h-10 rounded-full border-[1.5px] border-line bg-cream px-3 py-1.5 text-sm focus:border-forest focus:outline-none"
                    >
                      <option value="">Add subject</option>
                      {availableSubjects.map((s) => (
                        <option key={s.slug} value={s.slug}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      placeholder="allowed tags, e.g. physics-o-level, physics-a-level"
                      value={newTags[teacher.id] || ""}
                      onChange={(e) => setNewTags((prev) => ({ ...prev, [teacher.id]: e.target.value }))}
                      className="min-h-10 flex-1 rounded-full border-[1.5px] border-line bg-cream px-3 py-1.5 text-sm focus:border-forest focus:outline-none"
                    />
                    <button
                      onClick={() => addAssignment(teacher.id)}
                      aria-label="Add assignment"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-forest text-cream"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
