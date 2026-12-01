import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { BrandMark } from "@/components/ui/brand-mark";
import { ThemeToggle } from "@/components/theme-toggle";
import { CommandPalette } from "@/components/search/command-palette";
import { SiteProgressLink } from "@/components/course/site-progress-link";
import { courses, getAllLessons } from "@/lib/content/catalog";

const lessonIds = courses.flatMap(getAllLessons).map((lesson) => lesson.id);

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="site-header__inner">
        <Link href="/" className="brand-link" aria-label="FSL Academy home">
          <BrandMark className="h-8 w-8 text-[var(--ink)]" />
          <span>FSL Academy</span>
        </Link>
        <nav className="primary-nav" aria-label="Primary navigation">
          <Link href="/courses">Courses</Link>
          <Link href="/lab-tools">Lab Tools</Link>
          <details className="reference-menu">
            <summary>Reference <ChevronDown size={14} aria-hidden="true" /></summary>
            <div className="reference-menu__links">
              <Link href="/glossary">Glossary</Link>
              <Link href="/resources">Resources</Link>
              <Link href="/troubleshooting">Troubleshooting</Link>
            </div>
          </details>
          <SiteProgressLink lessonIds={lessonIds} />
        </nav>
        <div className="header-actions"><CommandPalette /><ThemeToggle /></div>
      </div>
    </header>
  );
}
