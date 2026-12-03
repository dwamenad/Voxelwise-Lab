"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, ChevronLeft, ChevronRight, Circle, Menu, PanelLeftClose, PanelLeftOpen, Play, Terminal, X } from "lucide-react";
import type { Course, CourseModule, Lesson } from "@/lib/types";
import { BrandMark } from "@/components/ui/brand-mark";
import { L3InteractiveVideo, L3Refresher } from "@/components/lesson/l3-mri-activities";
import type { L3Activities } from "@/lib/content/l3-mri-activities";
import { LessonBlocks } from "@/components/lesson/lesson-blocks";
import { ProgressBar } from "@/components/progress-bar";
import { useProgress } from "@/components/progress-provider";
import { calculateCourseProgress } from "@/lib/progress/store";
import { LessonNotesDrawer } from "@/components/lesson/lesson-notes-drawer";
import { WorkbenchPanel } from "@/components/lesson/workbench-panel";
import { lessonVideoId } from "@/lib/progress/video-position";
import { lessonSteps } from "@/lib/progress/lesson-steps";
import { getLabPreference, getServerLabPreference, setLabPreference, subscribeLabPreferences } from "@/lib/progress/lab-preferences";
import { visualQC } from "@/lib/content/visual-qc";
import { getSavedFeatQC, subscribeNotebook } from "@/lib/notes/store";
import { QCComparator } from "@/components/lesson/qc-comparator";
import { CommandPalette } from "@/components/search/command-palette";
import { ThemeToggle } from "@/components/theme-toggle";

interface LessonPlayerProps {
  course: Course;
  module: CourseModule;
  lesson: Lesson;
  previous?: Lesson;
  next?: Lesson;
  l3Activities?: L3Activities;
}

const labModeKey = "voxelwise-lab-mode";
const getLabMode = () => getLabPreference(labModeKey);

export function LessonPlayer({ course, module, lesson, previous, next, l3Activities }: LessonPlayerProps) {
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileOutlineOpen, setMobileOutlineOpen] = useState(false);
  const [verifiedLesson, setVerifiedLesson] = useState<string>();
  const [readingStep, setReadingStep] = useState(1);
  const [workbenchOpen, setWorkbenchOpen] = useState(false);
  const workbenchToggle = useRef<HTMLButtonElement>(null);
  const labMode = useSyncExternalStore(subscribeLabPreferences, getLabMode, getServerLabPreference) === "on";
  const directoryKey = `voxelwise-lesson-directory:${lesson.id}`;
  const directory = useSyncExternalStore(subscribeLabPreferences, () => getLabPreference(directoryKey), getServerLabPreference);
  const lessonMain = useRef<HTMLElement>(null);
  const { state, markComplete, recordView, enroll, storageUnavailable } = useProgress();
  const complete = state.completedLessonIds.includes(lesson.id);
  const qc = visualQC[lesson.slug];
  const hasSavedQC = useSyncExternalStore(
    subscribeNotebook,
    () => Boolean(qc?.evidencePrompts && getSavedFeatQC(lesson.id)),
    () => false,
  );
  const canComplete = !qc || (qc.evidencePrompts ? hasSavedQC : verifiedLesson === lesson.id);
  const activeStep = state.lastViewed?.lessonSlug === lesson.slug ? state.lastViewed.step ?? 1 : 1;
  const progress = calculateCourseProgress(course, state.completedLessonIds);
  const completedCount = useMemo(
    () => course.modules.flatMap((item) => item.lessons).filter((item) => state.completedLessonIds.includes(item.id)).length,
    [course, state.completedLessonIds],
  );
  const blocks = l3Activities
    ? lesson.blocks.filter((block) => block.type !== "quiz" || block.id !== l3Activities.checkpoint.id)
    : lesson.blocks;
  const hasStarterPractice = blocks.some((block) => block.type === "neurodesk-task" && block.beforeRun);
  const hasOutputCheck = Boolean(qc) || blocks.some((block) => block.type === "expected-output" || (block.type === "callout" && block.variant === "quality-control"));
  const lessonCount = course.modules.reduce((sum, item) => sum + item.lessons.length, 0);
  const visibleSteps = lessonSteps.filter(({ anchor }) => {
    if (anchor === "watch") return Boolean(l3Activities) || blocks.some((block) => block.type === "video");
    if (anchor === "practice") return blocks.some((block) => block.type === "neurodesk-task");
    if (anchor === "compare") return hasOutputCheck || Boolean(l3Activities);
    return true;
  });

  const sectionLinks = [
    { anchor: "lesson-content", label: "Learn" },
    { anchor: l3Activities ? "watch" : "practice", label: "Practice" },
    { anchor: "compare", label: "Check" },
  ].filter((section) => visibleSteps.some(({ anchor }) => anchor === section.anchor));
  const currentSection = sectionLinks.findLast((section) =>
    lessonSteps.findIndex(({ anchor }) => anchor === section.anchor) < readingStep
  );

  useEffect(() => {
    enroll(course.slug);
    recordView(course.slug, lesson.slug);
  }, [course.slug, lesson.slug, enroll, recordView]);

  useEffect(() => {
    if (!window.matchMedia("(min-width: 901px)").matches) return;
    const activeLesson = document.querySelector<HTMLElement>("aside.lesson-sidebar a[aria-current='page']");
    window.requestAnimationFrame(() => activeLesson?.scrollIntoView({ block: "center" }));
  }, [lesson.id]);

  useEffect(() => {
    let lastStep = 0;
    const updateReadingStep = (event?: Event) => {
      const main = lessonMain.current;
      if (!main || (event && event.target !== document && event.target !== main)) return;
      const readingLine = Math.max(main.getBoundingClientRect().top, 0) + 220;
      const anchors = lessonSteps.map(({ anchor }, index) => ({ index, element: document.getElementById(anchor) }))
        .filter(({ element }) => element && main.contains(element) && element.getBoundingClientRect().top <= readingLine)
        .sort((a, b) => b.element!.getBoundingClientRect().top - a.element!.getBoundingClientRect().top);
      const step = anchors.length ? anchors[0].index + 1 : 1;
      if (lastStep === step) return;
      lastStep = step;
      setReadingStep(step);
      if (event || step > 1) recordView(course.slug, lesson.slug, step);
    };
    const initialPosition = window.requestAnimationFrame(() => updateReadingStep());
    document.addEventListener("scroll", updateReadingStep, true);
    return () => {
      window.cancelAnimationFrame(initialPosition);
      document.removeEventListener("scroll", updateReadingStep, true);
    };
  }, [course.slug, lesson.slug, recordView]);

  function toggleCompletion() {
    if (complete || !qc) {
      markComplete(lesson.id, !complete);
      return;
    }
    if (!canComplete) return;
    markComplete(lesson.id, true);
    router.push(next ? `/courses/${course.slug}/lessons/${next.slug}` : `/courses/${course.slug}`);
  }

  const completionLabel = complete ? "Mark incomplete" : qc ? "Mark complete & continue" : "Mark complete";

  const practiceShortcut = hasStarterPractice && !complete && readingStep < 4
    ? readingStep < 3
      ? { href: "#practice", label: "Jump to practice" }
      : { href: "#compare", label: "Check your output" }
    : undefined;

  const sidebar = (
    <aside className="lesson-sidebar" aria-label="Course outline">
      <div className="lesson-sidebar__head"><span>Course outline</span><button type="button" onClick={() => setMobileOutlineOpen(false)} aria-label="Close course outline"><X size={18} /></button></div>
      <div className="lesson-sidebar__scroll">
        {course.modules.map((courseModule) => (
          <section key={courseModule.id} className="sidebar-module">
            <div><span>Module {courseModule.number}</span><h2>{courseModule.title}</h2></div>
            <ol>
              {courseModule.lessons.map((item) => {
                const itemComplete = state.completedLessonIds.includes(item.id);
                const current = item.id === lesson.id;
                return <li key={item.id}><Link aria-current={current ? "page" : undefined} className={current ? "is-current" : undefined} href={`/courses/${course.slug}/lessons/${item.slug}`} onClick={() => setMobileOutlineOpen(false)}>{itemComplete ? <CheckCircle2 size={17} /> : current ? <span className="current-dot" /> : <Circle size={16} />}<span><small>{item.number}</small>{item.title}</span></Link></li>;
              })}
            </ol>
          </section>
        ))}
      </div>
    </aside>
  );

  return (
    <div className={`lesson-shell ${sidebarOpen ? "" : "lesson-shell--collapsed"} ${labMode ? "lesson-shell--lab" : ""}`}>
      <a href="#lesson-content" className="lesson-skip-link">Skip to lesson content</a>
      <header className="lesson-topbar">
        <div className="lesson-topbar__brand">
          <Link href="/" aria-label="FSL Academy home"><BrandMark className="h-8 w-8 text-[var(--ink)]" /></Link>
          <span />
          <Link href={`/courses/${course.slug}`}>{course.shortTitle}</Link>
          {labMode && <span className="lab-lesson-name">{lesson.title}</span>}
        </div>
        <div className="lesson-topbar__progress"><span>{completedCount} of {lessonCount} lessons</span><ProgressBar value={progress} /><strong>{progress}%</strong></div>
        <div className="lesson-topbar__actions">
          <CommandPalette />
          {course.neurodeskRequired && !labMode && <button type="button" className="lesson-workbench-toggle"
            ref={workbenchToggle} aria-expanded={workbenchOpen} aria-controls="lesson-workbench"
            onClick={() => setWorkbenchOpen((open) => !open)}><Terminal size={16} />Workbench</button>}
          <button className="lab-toggle" type="button" role="switch" aria-checked={labMode}
            onClick={() => setLabPreference(labModeKey, labMode ? "off" : "on")}>Lab Mode</button>
          <ThemeToggle />
          <LessonNotesDrawer
            lessonId={lesson.id}
            courseSlug={course.slug}
            lessonSlug={lesson.slug}
            lessonTitle={lesson.title}
            courseTitle={course.title}
          />
          <button className="mobile-outline-button" type="button" onClick={() => setMobileOutlineOpen(true)}><Menu size={18} />Outline</button>
        </div>
        {labMode && <div className="lab-toolbar">
          <span>Step {String(activeStep).padStart(2, "0")} · {lessonSteps[activeStep - 1]?.label}</span>
          {course.neurodeskRequired && <a href="https://play.neurodesk.org/" target="_blank" rel="noreferrer">Launch Neurodesk Play ↗</a>}
          <details className="lab-steps">
            <summary>Step checklist</summary>
            <ol>{visibleSteps.map((step) => {
              const number = lessonSteps.indexOf(step) + 1;
              return <li key={step.anchor}><a href={`#${step.anchor}`} aria-current={activeStep === number ? "step" : undefined}
                onClick={(event) => {
                  recordView(course.slug, lesson.slug, number);
                  event.currentTarget.closest("details")?.removeAttribute("open");
                }}>{String(number).padStart(2, "0")} · {step.label}</a></li>;
            })}</ol>
          </details>
        </div>}
      </header>
      <div className={workbenchOpen && course.neurodeskRequired ? "lesson-workspace lesson-workspace--with-workbench" : "lesson-workspace"}>
        <div className="desktop-sidebar-wrap">{sidebar}</div>
        <button className="sidebar-toggle" type="button" onClick={() => setSidebarOpen((value) => !value)} aria-label={sidebarOpen ? "Collapse course outline" : "Expand course outline"}>{sidebarOpen ? <PanelLeftClose /> : <PanelLeftOpen />}</button>
        {mobileOutlineOpen && <div className="mobile-outline"><button type="button" className="mobile-outline__scrim" aria-label="Close course outline" onClick={() => setMobileOutlineOpen(false)} />{sidebar}</div>}
        <main className="lesson-main" ref={lessonMain}>
          <div className="lesson-main__inner">
            <div className="flex items-center justify-between mb-2">
              <nav className="lesson-breadcrumb" aria-label="Lesson breadcrumb"><Link href={`/courses/${course.slug}`}>Course</Link><ChevronRight size={14} /><span>Module {module.number}</span></nav>
              {blocks.find((block) => block.type === "video")?.status === "published" && (
                <a className="lesson-watch-link" href="#watch"><Play size={14} />Watch video</a>
              )}
            </div>
            {storageUnavailable && <p role="alert" className="progress-storage-notice">
              Browser storage is unavailable. <Link href="/my-progress#progress-backup-heading">Export a backup</Link> before closing or refreshing this tab.
            </p>}
            <header className="lesson-heading" id="lesson-content" tabIndex={-1}>
              <div className="eyebrow-row"><span>{lesson.number}</span><span>{lesson.durationMinutes} min lesson</span></div>
              <h1>{lesson.title}</h1>
              <p>{lesson.description}</p>
              <div className="lesson-objectives"><span>By the end, you can</span><ul>{lesson.objectives.map((objective) => <li key={objective}><Check size={16} />{objective}</li>)}</ul></div>
            </header>
            {sectionLinks.length > 1 && (
              <nav className="lesson-section-nav" aria-label="Lesson sections">
                {sectionLinks.map((section) => (
                  <a key={section.anchor} href={`#${section.anchor}`}
                    aria-current={section === currentSection ? "location" : undefined}>{section.label}</a>
                ))}
              </nav>
            )}
            {course.neurodeskRequired && !hasStarterPractice && <details className="lesson-directory">
              <summary>Working directory for lesson commands</summary>
              <label className="sr-only" htmlFor="lesson-workdir">Working directory for lesson commands</label>
              <input id="lesson-workdir" type="text" value={directory} placeholder="~/neurodesk/ds000102/sub-01"
                onChange={(event) => setLabPreference(directoryKey, event.target.value)} />
              <p>Commands start in this directory. Check that the lesson’s relative paths match your files.</p>
            </details>}
            {l3Activities && <div id="watch" tabIndex={-1}><L3InteractiveVideo key={`${lesson.id}-video`} video={l3Activities.video} checkpoint={l3Activities.checkpoint} practice={l3Activities.practice} positionId={lessonVideoId(lesson.id, "walkthrough")} /></div>}
            <LessonBlocks blocks={blocks} lessonId={lesson.id} directory={hasStarterPractice ? "" : directory}
              visualQC={qc && <QCComparator key={lesson.id} example={qc}
                note={{ lessonId: lesson.id, courseSlug: course.slug, lessonSlug: lesson.slug, lessonTitle: lesson.title }} onVerified={(verified) => setVerifiedLesson(verified ? lesson.id : undefined)} />} />
            {l3Activities && (
              <div id={hasOutputCheck ? undefined : "compare"} tabIndex={hasOutputCheck ? undefined : -1}>
                <L3Refresher key={`${lesson.id}-refresher`} lessonId={lesson.id} questions={l3Activities.questions} />
              </div>
            )}
            <section className="lesson-complete-panel" id="continue">
              <div>{complete ? <CheckCircle2 /> : <Circle />}<div><h2>{complete ? "Lesson complete" : "Ready to continue?"}</h2><p>{course.neurodeskRequired ? "Completion is manual so progress reflects your practical work—not video playback." : "Mark this lesson complete after working through its practice decisions."}</p></div></div>
              <button className={complete ? "button button--outline" : "button button--acid"} type="button" disabled={!complete && !canComplete} onClick={toggleCompletion}>{completionLabel}</button>
              {!complete && !canComplete && <a className="qc-required-link" href="#compare">{qc?.evidencePrompts ? "Save your four-part QC record to mark this lesson complete." : "Finish the Step 04 checks to mark this lesson complete."}</a>}
            </section>
            <nav className="lesson-pagination" aria-label="Lesson navigation">
              {previous ? <Link href={`/courses/${course.slug}/lessons/${previous.slug}`}><ChevronLeft /><span><small>Previous</small>{previous.title}</span></Link> : <Link href={`/courses/${course.slug}`}><ChevronLeft /><span><small>Back to</small>Course overview</span></Link>}
              {next ? <Link href={`/courses/${course.slug}/lessons/${next.slug}`}><span><small>Next lesson</small>{next.title}</span><ChevronRight /></Link> : <Link href={`/courses/${course.slug}`}><span><small>Course</small>Return to overview</span><ChevronRight /></Link>}
            </nav>
          </div>
        </main>
        {course.neurodeskRequired && (
          <div className="workbench-pane-wrapper" id="lesson-workbench" hidden={!workbenchOpen}>
            <WorkbenchPanel lesson={lesson} onClose={() => {
              setWorkbenchOpen(false);
              workbenchToggle.current?.focus({ preventScroll: true });
            }} />
          </div>
        )}
      </div>
      <div className="mobile-lesson-nav">
        {previous ? <Link href={`/courses/${course.slug}/lessons/${previous.slug}`} aria-label="Previous lesson"><ArrowLeft /></Link> : <span />}
        {practiceShortcut
          ? <a className="mobile-lesson-nav__action" href={practiceShortcut.href}>{practiceShortcut.label}</a>
          : <button type="button" disabled={!complete && !canComplete} onClick={toggleCompletion}>{complete ? <CheckCircle2 /> : <Circle />}{complete ? "Completed" : completionLabel}</button>}
        {next ? <Link href={`/courses/${course.slug}/lessons/${next.slug}`} aria-label="Next lesson"><ArrowRight /></Link> : <span />}
      </div>
    </div>
  );
}
