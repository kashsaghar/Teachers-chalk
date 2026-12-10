"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, FileText, GraduationCap, LayoutDashboard, Megaphone, PlayCircle, Settings, ShieldCheck, Users, Video } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = {
  admin: [
    { label: "Students", href: "/admin", icon: Users },
    { label: "Teachers", href: "/admin/teachers", icon: GraduationCap },
    { label: "Videos", href: "/admin/videos", icon: Video },
    { label: "Notes", href: "/admin/notes", icon: FileText },
    { label: "Homepage", href: "/admin/cms/homepage", icon: LayoutDashboard },
    { label: "Subjects", href: "/admin/cms/subjects", icon: BookOpen },
    { label: "Faculty Profiles", href: "/admin/cms/teachers", icon: GraduationCap },
    { label: "Announcements", href: "/admin/announcements", icon: Megaphone },
    { label: "Site Settings", href: "/admin/cms/settings", icon: Settings },
    { label: "Security", href: "/admin/settings/security", icon: ShieldCheck },
  ],
  teacher: [
    { label: "Dashboard", href: "/teacher", icon: LayoutDashboard },
    { label: "Videos", href: "/teacher/videos", icon: Video },
    { label: "Notes", href: "/teacher/notes", icon: FileText },
    { label: "Students", href: "/teacher/students", icon: Users },
  ],
  student: [
    { label: "My Courses", href: "/my-courses", icon: PlayCircle },
    { label: "Notes", href: "/my-courses/notes", icon: FileText },
    { label: "Free Lectures", href: "/lectures", icon: Video },
  ],
} as const;

export function PortalSidebar({ variant }: { variant: "admin" | "teacher" | "student" }) {
  const pathname = usePathname();
  const items = NAV_ITEMS[variant];

  return (
    <nav className="flex gap-2 overflow-x-auto rounded-full bg-white p-1.5 shadow-[0_10px_30px_rgba(71,60,51,0.08)] md:w-56 md:shrink-0 md:flex-col md:gap-1 md:overflow-visible md:rounded-[26px]">
      {items.map((item) => {
        const active = pathname === item.href;
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition-colors",
              active ? "bg-forest text-cream" : "text-cocoa hover:bg-sage-tint"
            )}
          >
            <Icon className="h-4 w-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
