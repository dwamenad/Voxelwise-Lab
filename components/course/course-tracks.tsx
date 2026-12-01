import { ArrowDown, ArrowRight } from "lucide-react";
import { CourseCard } from "@/components/course/course-card";
import { CurriculumCourse, CurriculumFilter } from "@/components/course/curriculum-filter";
import { courses } from "@/lib/content/catalog";

const tracks = [
  { title: "Core fMRI Pipeline", description: "Follow the recommended sequence from FSL basics to group analysis.", courses: ["FSL 101", "FSL 201", "FSL 301", "FSL 401"] },
  { title: "Specialized Analysis Electives", description: "Build on the core skills you need for your research question.", courses: ["FSL 350", "FSL 430"] },
  { title: "Scanner Operations & Certification", description: "Practice the decisions involved in operating a research MRI scanner.", courses: ["L3 MRI"] },
];

const topics = [
  ["FSL & FSLEyes", ["FSL 101", "FSL 201"]],
  ["Preprocessing", ["FSL 201", "FSL 301"]],
  ["Task-based fMRI", ["FSL 301", "FSL 401"]],
  ["The general linear model", ["FSL 301", "FSL 401"]],
  ["Contrasts", ["FSL 301", "FSL 401", "FSL 430"]],
  ["Higher-level analysis", ["FSL 401"]],
  ["ROI analysis", ["FSL 350", "FSL 430"]],
  ["PPI & ICA", ["FSL 430"]],
  ["Linux & reproducibility", ["FSL 101", "FSL 201"]],
] as const;

export function CourseTracks({ featured = false }: { featured?: boolean }) {
  return <CurriculumFilter topics={topics}>
    {tracks.map((track, trackIndex) => (
      <section className="course-track" key={track.title}>
        <header><h2>{track.title}</h2><p>{track.description}</p></header>
        {trackIndex === 0 && <ol className="course-sequence" aria-label="Recommended course sequence">
          {track.courses.map((code, i) => <li key={code}>{i > 0 && <ArrowRight size={15} aria-hidden="true" />}
            <a href={`#course-${code.replace(" ", "-")}`}>{code}</a></li>)}
        </ol>}
        <ol className="course-list">
          {track.courses.map((code, index) => {
            const course = courses.find((item) => item.catalogNumber === code);
            if (!course) return null;
            return <CurriculumCourse key={course.id} code={code}>
              {trackIndex === 0 && index > 0 && <ArrowDown className="course-track__arrow" size={17} aria-hidden="true" />}
              <CourseCard course={course} featured={featured} showPrerequisites={trackIndex === 1} />
            </CurriculumCourse>;
          })}
        </ol>
      </section>
    ))}
  </CurriculumFilter>;
}
