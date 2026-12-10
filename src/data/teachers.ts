import type { Level } from "@/lib/tagVideo";

export type Teacher = {
  slug: string;
  name: string;
  photo?: string;
  // Display labels for the faculty page; not constrained to the video-tagging Subject enum
  // since faculty may teach subjects outside the lecture library (e.g. Islamiyat).
  subjects: string[];
  levels: Level[];
  qualifications: string;
  yearsExperience: number;
  bio: string;
  bestResults?: string;
};

// Source profile info lives in /Teachers/*.md alongside each teacher's photo.
export const teachers: Teacher[] = [
  {
    slug: "ghazanfar",
    name: "Ghazanfar Sultan",
    photo: "/teachers/ghazanfar.jpeg",
    subjects: ["Chemistry", "Biology"],
    levels: ["O Level", "A Level"],
    qualifications: "Cambridge, Edexcel, AQA & AP Examiner-Aligned",
    yearsExperience: 25,
    bio: "Teaches Chemistry and Biology across Cambridge O/A Level, Edexcel O/A Level, AQA, and AP Chemistry, as well as all Sindh boards, Aga Khan Education Board, and the Federal Board.",
  },
  {
    slug: "sabir",
    name: "Muhammad Sabir",
    photo: "/teachers/sabir.jpg",
    subjects: ["Chemistry"],
    levels: ["O Level", "A Level"],
    qualifications: "Cambridge & Edexcel Examiner-Aligned",
    yearsExperience: 10,
    bio: "A dedicated Chemistry specialist known for breaking down tough concepts into simple, exam-ready steps. Has helped hundreds of students build confidence and score top grades across Cambridge and Edexcel syllabi.",
  },
  {
    slug: "shahid-ansari",
    name: "Shahid Ansari",
    photo: "/teachers/shahid-ansari.jpeg",
    subjects: ["Islamiyat"],
    levels: ["O Level", "A Level"],
    qualifications: "Cambridge & Edexcel Examiner-Aligned",
    yearsExperience: 12,
    bio: "Brings Islamiyat to life with clear explanations and real-world context, helping students connect with the subject beyond rote learning while staying fully aligned with exam requirements.",
  },
  {
    slug: "abdul-sami",
    name: "Muhammad Abdul Sami",
    photo: "/teachers/abdul-sami.jpeg",
    subjects: ["Economics"],
    levels: ["O Level", "IGCSE", "A Level"],
    qualifications: "Cambridge, Edexcel, Oxford AQA & IB Examiner-Aligned",
    yearsExperience: 17,
    bio: "A senior Economics educator and mentor teaching since 2009, holding a Master of Education and a Master of Economics. Teaches Economics across Cambridge O Level, IGCSE and A Level, Edexcel International GCSE & A Level, Oxford AQA International GCSE & A Level, and IB Economics at Standard and Higher Level.",
  },
  {
    slug: "taha",
    name: "Muhammad Taha",
    photo: "/teachers/taha.jpeg",
    subjects: ["Accounting", "Economics"],
    levels: ["O Level", "A Level"],
    qualifications: "Cambridge O/A Level Examiner-Aligned",
    yearsExperience: 10,
    bio: "Has taught O/A Level Accounting and Economics for the last 10 years, with past affiliations at the International School of Karachi, Pathways British School, and The City School's PECHS and Darakshan campuses. Currently affiliated with Foundation Public School.",
  },
  {
    slug: "hina-imran",
    name: "Hina Imran",
    photo: "/teachers/hina-imran.jpeg",
    subjects: ["Maths"],
    levels: ["O Level", "IGCSE"],
    qualifications: "Cambridge & Edexcel Examiner-Aligned",
    yearsExperience: 25,
    bio: "A Mathematics teacher with 25 years of experience across O Level, IGCSE and Edexcel, having taught at The City School.",
  },
];
