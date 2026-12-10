"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { GraduationCap, Plus } from "lucide-react";
import type { Teacher } from "@/data/teachers";
import { subjects } from "@/data/subjects";

const ACCENT_COLORS: Record<string, string> = {
  Physics: "bg-forest",
  Maths: "bg-butter",
  Chemistry: "bg-peach",
  Biology: "bg-deep",
  "Computer Science": "bg-sage",
  Commerce: "bg-sand",
};

const BADGE_LABELS: Record<string, string> = {
  Physics: "Phy",
  Maths: "Math",
  Chemistry: "Chem",
  Biology: "Bio",
  "Computer Science": "CS",
  Commerce: "Comm",
};

export function TeacherCard({ teacher }: { teacher: Teacher }) {
  const [expanded, setExpanded] = useState(false);
  const primarySubject = teacher.subjects[0];
  const subjectSlug = subjects.find((s) => s.videoSubject === primarySubject)?.slug ?? "";
  const accent = ACCENT_COLORS[primarySubject] ?? "bg-sand";
  const badgeLabel = BADGE_LABELS[primarySubject] ?? "TC";

  return (
    <div className="relative mx-auto w-[210px]">
      <div className={`absolute inset-0 translate-x-2 translate-y-2 rounded-[20px] ${accent}`} aria-hidden="true" />
      <div className="relative overflow-hidden rounded-[20px] border border-line bg-white">
        <div className="relative h-[220px] w-full">
          {teacher.photo ? (
            <Image src={teacher.photo} alt={teacher.name} width={210} height={220} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-cream">
              <GraduationCap className="h-9 w-9 text-forest" />
            </div>
          )}
          <div className="absolute -bottom-3 -right-3 flex h-11 w-11 items-center justify-center rounded-full bg-cocoa text-[11px] font-extrabold uppercase tracking-wide text-cream shadow-md">
            {badgeLabel}
          </div>
        </div>

        <div className="px-4 pb-4 pt-5 text-center">
          <h3 className="font-heading text-lg font-extrabold text-deep">{teacher.name}</h3>
          <p className="mt-1 text-sm text-cocoa-muted">{teacher.subjects.join(" & ")}</p>

          <div
            className={`grid transition-all duration-300 ease-in-out ${
              expanded ? "mt-3 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
            }`}
          >
            <div className="overflow-hidden text-left">
              <p className="text-xs text-cocoa-muted">{teacher.yearsExperience}+ years experience</p>
              <span className="mt-2 inline-block rounded-full border border-line bg-cream px-3 py-1 text-xs font-semibold text-cocoa">
                {teacher.qualifications}
              </span>
              <p className="mt-3 text-sm text-cocoa/80">{teacher.bio}</p>
              <Link
                href={subjectSlug ? `/lectures?subject=${subjectSlug}` : "/lectures"}
                className="mt-3 inline-block text-sm font-semibold text-forest hover:underline"
              >
                View lectures →
              </Link>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            className="mx-auto mt-3 inline-flex items-center gap-1 rounded-full bg-sand/40 px-3 py-1 text-xs font-bold text-cocoa"
          >
            {expanded ? "Show less" : "Read more"}
            <Plus className={`h-3 w-3 transition-transform duration-300 ${expanded ? "rotate-45" : ""}`} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
