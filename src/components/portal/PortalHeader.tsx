import { ShieldCheck, GraduationCap, BookOpen } from "lucide-react";
import { LogoutButton } from "@/components/auth/LogoutButton";

type Variant = "admin" | "teacher" | "student";

type PortalHeaderProps = {
  variant: Variant;
  title: string;
  subtitle?: string;
};

const VARIANT = {
  admin: {
    containerClass: "bg-deep text-cream",
    labelClass: "flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-peach",
    titleClass: "mt-1 font-heading text-2xl font-extrabold text-cream",
    subtitleClass: "mt-1 text-sm text-cream/70",
    label: "Admin Panel",
    Icon: ShieldCheck,
  },
  teacher: {
    containerClass: "bg-sage-tint text-cocoa",
    labelClass: "flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-forest",
    titleClass: "mt-1 font-heading text-2xl font-extrabold text-deep",
    subtitleClass: "mt-1 text-sm text-cocoa-muted",
    label: "Teacher Portal",
    Icon: BookOpen,
  },
  student: {
    containerClass: "bg-sage-tint text-cocoa",
    labelClass: "flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-forest",
    titleClass: "mt-1 font-heading text-2xl font-extrabold text-deep",
    subtitleClass: "mt-1 text-sm text-cocoa-muted",
    label: "Student Portal",
    Icon: GraduationCap,
  },
} as const;

export function PortalHeader({ variant, title, subtitle }: PortalHeaderProps) {
  const v = VARIANT[variant];
  const Icon = v.Icon;

  return (
    <div className={v.containerClass}>
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-4 py-8 md:px-6">
        <div>
          <p className={v.labelClass}>
            <Icon className="h-3.5 w-3.5" />
            {v.label}
          </p>
          <h1 className={v.titleClass}>{title}</h1>
          {subtitle && <p className={v.subtitleClass}>{subtitle}</p>}
        </div>
        <LogoutButton dark={variant === "admin"} />
      </div>
    </div>
  );
}
