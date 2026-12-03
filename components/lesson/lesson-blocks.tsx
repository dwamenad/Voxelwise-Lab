"use client";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  Download,
  Info,
  Laptop2,
  Lightbulb,
  ListChecks,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { lessonVideoId } from "@/lib/progress/video-position";
import type { LessonBlock } from "@/lib/types";
import { NarratedVideoPlayer } from "@/components/lesson/narrated-video-player";
import { QuizBlock } from "@/components/lesson/quiz-block";
import { CommandBuilderBlock } from "@/components/lesson/command-builder-block";
import { ErrorSpottingBlock } from "@/components/lesson/error-spotting-block";

import { FSLCommandBlock } from "@/components/lesson/fsl-command-block";
import { glossaryText } from "@/components/lesson/glossary-text";

function CalloutIcon({ variant }: { variant: Extract<LessonBlock, { type: "callout" }>["variant"] }) {
  if (variant === "quality-control") return <ShieldCheck />;
  if (variant === "warning") return <AlertTriangle />;
  if (variant === "desktop") return <Laptop2 />;
  return <Info />;
}

export function LessonBlocks({ blocks, lessonId, directory = "", visualQC }: { blocks: LessonBlock[]; lessonId: string; directory?: string; visualQC?: ReactNode }) {
  const seen = new Set<string>();
  const renderProse = (value: string) => glossaryText(value, seen);
  const firstVideo = blocks.findIndex((block) => block.type === "video");
  const firstQC = blocks.findIndex((block) => block.type === "expected-output" || (block.type === "callout" && block.variant === "quality-control"));
  const firstPractice = blocks.findIndex((block) => block.type === "neurodesk-task");
  const firstSummary = blocks.findIndex((block) => block.type === "summary");
  return (
    <div className="lesson-blocks">
      {blocks.map((block, index) => {
        const key = `${block.type}-${index}`;
        switch (block.type) {
          case "text":
            return <p className="lesson-prose" key={key}>{renderProse(block.body)}</p>;
          case "heading":
            return block.level === 2 ? <h2 key={key}>{block.text}</h2> : <h3 key={key}>{block.text}</h3>;
          case "video":
            return <div key={key} id={index === firstVideo ? "watch" : undefined} tabIndex={index === firstVideo ? -1 : undefined}><NarratedVideoPlayer block={block} positionId={lessonVideoId(lessonId, index)} /></div>;
          case "image":
            return (
              <figure className="lesson-image" key={key}>
                <div><Image src={block.src} alt={block.alt} width={1600} height={1000} sizes="(max-width: 900px) 100vw, 760px" /></div>
                {block.caption && <figcaption>{block.caption}</figcaption>}
              </figure>
            );
          case "concept":
            return (
              <section className="concept-block" key={key}>
                <div className="block-kicker"><Lightbulb size={17} />Key concept</div>
                <h2>{block.title}</h2>
                <p>{renderProse(block.body)}</p>
                {block.terms && (
                  <div className="term-links">
                    {block.terms.map((term) => (
                      <Link key={term} href={`/glossary?q=${encodeURIComponent(term)}`}>{term}</Link>
                    ))}
                  </div>
                )}
              </section>
            );
          case "command":
            return <FSLCommandBlock key={key} id={`command-${index}`} command={block.command} directory={directory}
              filename={block.filename} explanation={block.explanation} breakdown={block.breakdown} sampleOutput={block.sampleOutput} />;
          case "callout":
            return (
              <aside className={`callout callout--${block.variant}`} key={key} id={!visualQC && index === firstQC ? "compare" : undefined}
                tabIndex={!visualQC && index === firstQC ? -1 : undefined}>
                <CalloutIcon variant={block.variant} />
                <div><h3>{block.title}</h3><p>{renderProse(block.body)}</p></div>
              </aside>
            );
          case "neurodesk-task":
            return (
              <section className="task-block" id={index === firstPractice ? "practice" : undefined} tabIndex={index === firstPractice ? -1 : undefined} key={key}>
                <div className="block-kicker"><Laptop2 size={17} />Practice</div>
                <h2>{block.title}</h2>
                {block.beforeRun && (
                  <div className="practice-setup">
                    <h3>Before you run</h3>
                    <p>{renderProse(block.beforeRun.body)}</p>
                    <a className="button button--acid" href={block.beforeRun.launchHref} target="_blank" rel="noreferrer">Open Neurodesk Play ↗</a>
                  </div>
                )}
                <ol>
                  {block.steps.map((step, stepIndex) => (
                    <li key={step}><span>{stepIndex + 1}</span><p>{renderProse(step)}</p></li>
                  ))}
                </ol>
                {block.command && (
                  <FSLCommandBlock id={`command-${index}`} command={block.command} directory={directory} />
                )}
              </section>
            );
          case "expected-output":
            return (
              <section className="expected-block" key={key} id={!visualQC && index === firstQC ? "compare" : undefined}
                tabIndex={!visualQC && index === firstQC ? -1 : undefined}>
                <div className="block-kicker"><CheckCircle2 size={17} />Check your work</div>
                <h2>{block.title}</h2>
                <pre><code>{block.output}</code></pre>
                <p>{renderProse(block.explanation)}</p>
              </section>
            );
          case "troubleshooting":
            return (
              <aside className="troubleshooting-block" key={key}>
                <Wrench />
                <div>
                  <div className="block-kicker">Troubleshooting</div>
                  <h3>{block.title}</h3>
                  <p>{renderProse(block.body)}</p>
                  {block.command && (
                    <FSLCommandBlock id={`command-${index}`} command={block.command} directory={directory} />
                  )}
                </div>
              </aside>
            );
          case "download":
            return (
              <div className="download-block" key={key}>
                <Download />
                <div><h3>{block.title}</h3><p>{block.format}{block.size ? ` · ${block.size}` : ""}</p></div>
                {block.available ? <div className="download-block__actions">
                  {block.launchHref && <a className="button button--acid" href={block.launchHref} target="_blank" rel="noreferrer">Open Neurodesk Play</a>}
                  <a href={block.href} download={block.href.startsWith("/labs/") || undefined} className="button button--outline">Download</a>
                </div> : <span>Coming soon</span>}
              </div>
            );
          case "self-check":
            return (
              <details className="self-check" key={key}>
                <summary><span><CircleHelp size={19} />Self-check</span><ChevronDown /></summary>
                <div><h3>{block.question}</h3><details className="self-check-answer">
                  <summary>Reveal answer</summary><p>{block.answer}</p>
                </details></div>
              </details>
            );
          case "quiz":
            return (
              <QuizBlock
                key={key}
                id={block.id}
                question={block.question}
                options={block.options}
                hint={block.hint}
                explanation={block.explanation}
              />
            );
          case "command-builder":
            return (
              <CommandBuilderBlock
                key={key}
                id={block.id}
                title={block.title}
                prompt={block.prompt}
                targetTokens={block.targetTokens}
                scrambledTokens={block.scrambledTokens}
                hint={block.hint}
                explanation={block.explanation}
              />
            );
          case "error-spotting":
            return (
              <ErrorSpottingBlock
                key={key}
                id={block.id}
                title={block.title}
                scenario={block.scenario}
                codeOrReport={block.codeOrReport}
                options={block.options}
                summary={block.summary}
              />
            );
          case "summary":
            return (
              <div key={key}>
                {index === firstSummary && visualQC}
                <section className="summary-block" id={index === firstSummary ? "summary" : undefined}>
                  <div className="block-kicker"><ListChecks size={17} />Lesson summary</div>
                  <h2>What to carry forward</h2>
                  <ul>
                    {block.points.map((point) => (
                      <li key={point}><Check size={17} />{point}</li>
                    ))}
                  </ul>
                </section>
              </div>
            );
        }
      })}
      {firstSummary < 0 && visualQC}
    </div>
  );
}
