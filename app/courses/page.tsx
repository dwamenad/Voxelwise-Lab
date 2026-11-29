import type { Metadata } from "next";
import { CourseCard } from "@/components/course/course-card";
import { courses } from "@/lib/content/catalog";

export const metadata: Metadata = { title: "Courses", description: "Browse self-paced fMRI analysis courses and MRI scanner operator practice." };

export default function CoursesPage() {
  const available = courses.filter((course) => course.status === "available").length;
  return <main className="page-shell courses-page">
    <header className="page-intro"><span className="eyebrow">Course catalog</span><h1>Build your analysis practice in a deliberate order.</h1><p>Work through FSL analysis from preprocessing to group inference, or practice a research MRI session in the L3 certification prep tutorial.</p></header>
    <div className="catalog-filter" aria-label="Course overview"><span>{courses.length} courses</span><span>{available} available now</span><span>{courses.length - available} curriculum previews</span></div>
    <div className="course-list">{courses.map((course) => <CourseCard course={course} key={course.id} />)}</div>
  </main>;
}
