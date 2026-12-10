"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Teacher } from "@/data/teachers";
import { Button } from "@/components/ui/Button";
import { getWhatsAppLink } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";

const ACCENT: Record<string, { accent: string; ink: string }> = {
  Physics: { accent: "var(--color-sage)", ink: "var(--color-deep)" },
  Maths: { accent: "var(--color-butter)", ink: "var(--color-cocoa)" },
  Chemistry: { accent: "var(--color-peach)", ink: "var(--color-cocoa)" },
  Biology: { accent: "var(--color-deep)", ink: "#fff" },
  "Computer Science": { accent: "var(--color-forest)", ink: "#fff" },
  Commerce: { accent: "var(--color-sand)", ink: "var(--color-cocoa)" },
};
const DEFAULT_ACCENT = { accent: "var(--color-sand)", ink: "var(--color-cocoa)" };

function initials(name: string) {
  return (
    name
      .split(" ")
      .map((word) => word[0] ?? "")
      .join("")
      .slice(0, 2)
      .toUpperCase() || "TC"
  );
}

export function FacultyAccordion({
  teachers,
  headingLevel = "h1",
  ctaHref,
  ctaLabel = "All faculty",
}: {
  teachers: Teacher[];
  /** Use "h2" when this section is embedded on a page that already has its own h1 (e.g. the home page). */
  headingLevel?: "h1" | "h2";
  /** When set, shows a link (e.g. to the full /teachers page) next to the hint text. */
  ctaHref?: string;
  ctaLabel?: string;
}) {
  const Heading = headingLevel;
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [failedPhotos, setFailedPhotos] = useState<Set<string>>(new Set());
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const galleryRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLElement | null>>([]);

  const updateScrollState = useCallback(() => {
    const el = galleryRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    const el = galleryRef.current;
    if (!el) return;
    updateScrollState();
    el.addEventListener("scroll", updateScrollState, { passive: true });
    const resizeObserver = new ResizeObserver(updateScrollState);
    resizeObserver.observe(el);
    window.addEventListener("resize", updateScrollState);
    return () => {
      el.removeEventListener("scroll", updateScrollState);
      resizeObserver.disconnect();
      window.removeEventListener("resize", updateScrollState);
    };
  }, [updateScrollState, teachers.length]);

  const toggleTeacher = (index: number) => {
    setOpenIndex((current) => (current === index ? null : index));
    // Wait for the card's 0.8s width transition (see .fac-card in globals.css) to finish
    // so scrollIntoView measures its final size instead of a mid-animation frame.
    window.setTimeout(() => {
      cardRefs.current[index]?.scrollIntoView({ behavior: "smooth", inline: "nearest", block: "nearest" });
      updateScrollState();
    }, 850);
  };

  const scrollByPage = (direction: 1 | -1) => {
    const el = galleryRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * el.clientWidth * 0.8, behavior: "smooth" });
  };

  return (
    <section className="fac-sec">
      <span
        className="fac-blob"
        style={{ width: 420, height: 420, left: -160, top: -140, background: "var(--color-sage)", opacity: 0.28 }}
        aria-hidden="true"
      />
      <span
        className="fac-blob"
        style={{ width: 300, height: 300, right: -110, bottom: -90, background: "var(--color-butter)", opacity: 0.45 }}
        aria-hidden="true"
      />
      <div className="fac-wrap">
        <header className="fac-head">
          <div>
            <p className="fac-eyebrow">the people behind the grades</p>
            <Heading className="fac-title">
              Meet our <span className="fac-title-highlight">faculty</span>
            </Heading>
          </div>
          {teachers.length > 0 && (
            <div>
              <p className="fac-sub">A separate specialist for every subject, not generalists.</p>
              <div className="fac-hint">
                <i className="fac-hint-dot" aria-hidden="true" />
                Tap a teacher to meet them
              </div>
              {ctaHref && (
                <Link href={ctaHref} className="fac-cta">
                  {ctaLabel} →
                </Link>
              )}
            </div>
          )}
        </header>

        {teachers.length > 0 ? (
          <div className="fac-gallery-shell">
            {canScrollLeft && (
              <button
                type="button"
                className="fac-nav fac-nav-prev"
                onClick={() => scrollByPage(-1)}
                aria-label="Show previous teachers"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
            )}
            <div className="fac-gallery" ref={galleryRef}>
              {teachers.map((teacher, index) => {
                const isOpen = index === openIndex;
                const subjectLabel = teacher.subjects.join(" & ");
                const { accent, ink } = ACCENT[teacher.subjects[0]] ?? DEFAULT_ACCENT;
                const showPhoto = Boolean(teacher.photo) && !failedPhotos.has(teacher.slug);

                return (
                  <article
                    key={teacher.slug}
                    ref={(el) => {
                      cardRefs.current[index] = el;
                    }}
                    className={cn("fac-card", isOpen && "fac-card-open")}
                    style={{ "--accent": accent, "--ink": ink } as React.CSSProperties}
                  >
                    <div className="fac-media">
                      {showPhoto ? (
                        <Image
                          src={teacher.photo!}
                          alt={`${teacher.name}, ${subjectLabel} teacher`}
                          fill
                          sizes="(max-width: 820px) 100vw, 700px"
                          className="fac-img"
                          onError={() =>
                            setFailedPhotos((prev) => {
                              const next = new Set(prev);
                              next.add(teacher.slug);
                              return next;
                            })
                          }
                        />
                      ) : (
                        <div className="fac-fallback" aria-hidden="true">
                          {initials(teacher.name)}
                        </div>
                      )}
                    </div>
                    <div className="fac-shade" />
                    <span className="fac-num" aria-hidden="true">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="fac-plus" aria-hidden="true">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--color-cocoa)" strokeWidth="2.8" strokeLinecap="round">
                        <path d="M12 5v14M5 12h14" />
                      </svg>
                    </span>
                    <div className="fac-label" aria-hidden="true">
                      <p className="fac-name">{teacher.name}</p>
                      <span className="fac-chip">{subjectLabel}</span>
                    </div>
                    <button
                      type="button"
                      className="fac-toggle"
                      aria-expanded={isOpen}
                      onClick={() => toggleTeacher(index)}
                    >
                      <span className="sr-only">
                        {teacher.name}, {subjectLabel}. Show profile
                      </span>
                    </button>
                    <div className="fac-body">
                      <div className="fac-kicker">{subjectLabel.toLowerCase()} faculty</div>
                      <h3 className="fac-bigname">{teacher.name}</h3>
                      <div className="fac-tags">
                        <span className="fac-chip">{subjectLabel}</span>
                        <span>{teacher.levels.join(" · ")}</span>
                        <span>{teacher.yearsExperience}+ yrs teaching</span>
                      </div>
                      <p className="fac-bio">{teacher.bio}</p>
                    </div>
                  </article>
                );
              })}
            </div>
            {canScrollRight && (
              <button
                type="button"
                className="fac-nav fac-nav-next"
                onClick={() => scrollByPage(1)}
                aria-label="Show more teachers"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            )}
          </div>
        ) : (
          <div className="fac-empty">
            <p className="text-base text-cocoa">Faculty profiles are coming soon.</p>
            <p className="mt-2 text-sm text-cocoa-muted">
              Want to know who&apos;ll be teaching before that? Message us and we&apos;ll introduce you.
            </p>
            <Button href={getWhatsAppLink("Hi! Could you tell me more about your faculty?")} className="mt-4">
              Ask on WhatsApp
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
