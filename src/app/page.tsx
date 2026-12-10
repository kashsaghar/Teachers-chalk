import { Hero } from "@/components/home/Hero";
import { Stats } from "@/components/home/Stats";
import { Programs } from "@/components/home/Programs";
import { CourseFinder } from "@/components/home/CourseFinder";
import { Subjects } from "@/components/home/Subjects";
import { LatestLectures } from "@/components/home/LatestLectures";
import { WhyUs } from "@/components/home/WhyUs";
import { HowItWorks } from "@/components/home/HowItWorks";
import { Teachers } from "@/components/home/Teachers";
import { Testimonials } from "@/components/home/Testimonials";
import { CTABand } from "@/components/home/CTABand";
import { FAQSection } from "@/components/home/FAQSection";
import { getAllVideos } from "@/lib/youtube";
import { getHomepageSections } from "@/lib/cms/homepageSections";
import { getResolvedSubjects } from "@/lib/cms/subjects";
import { getResolvedTeachers } from "@/lib/cms/teacherProfiles";
import { getSiteSettings } from "@/lib/cms/siteSettings";

export const revalidate = 86400;

export default async function Home() {
  const [videos, sections, subjects, teachers, settings] = await Promise.all([
    getAllVideos(),
    getHomepageSections(),
    getResolvedSubjects(),
    getResolvedTeachers(),
    getSiteSettings(),
  ]);

  return (
    <>
      <Hero />
      {sections.stats.isVisible && <Stats stats={sections.stats.content.items} />}
      <Programs />
      <CourseFinder />
      <Subjects videos={videos} subjects={subjects} />
      <LatestLectures videos={videos} />
      <WhyUs />
      <HowItWorks />
      <Teachers teachers={teachers} />
      {sections.testimonials.isVisible && <Testimonials testimonials={sections.testimonials.content.items} />}
      {sections.cta_band.isVisible && (
        <CTABand content={sections.cta_band.content} phone={{ phone: settings.phone, phoneHref: settings.phoneHref }} />
      )}
      {sections.faq.isVisible && <FAQSection faq={sections.faq.content.items} />}
    </>
  );
}
