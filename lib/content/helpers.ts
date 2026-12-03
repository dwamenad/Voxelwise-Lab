import type {
  Lesson,
  LessonBlock,
  VideoType,
  QuizOption,
  ErrorSpottingOption,
} from "@/lib/types";
import {
  createVideoVoiceVariants,
  DEFAULT_VOICE_ID,
  getPublishedMedia,
  getVideoRevision,
} from "@/lib/narration";

interface LearningLessonInput {
  id: string;
  slug: string;
  number: string;
  title: string;
  description: string;
  duration?: number;
  objectives: string[];
  conceptTitle: string;
  concept: string;
  explanation: string;
  task: string[];
  beforeRun?: { body: string; launchHref: string };
  command?: string;
  sampleOutput?: string;
  expected?: { output: string; explanation: string };
  selfCheck?: { question: string; answer: string };
  quiz?: {
    id: string;
    question: string;
    options: QuizOption[];
    hint?: string;
    explanation?: string;
  };
  commandBuilder?: {
    id: string;
    title: string;
    prompt: string;
    targetTokens: string[];
    scrambledTokens: string[];
    hint?: string;
    explanation: string;
  };
  errorSpotting?: {
    id: string;
    title: string;
    scenario: string;
    codeOrReport?: string;
    options: ErrorSpottingOption[];
    summary: string;
  };
  summary: string[];
  sourceLab: string;
  sourceSection: string;
  videoType?: VideoType;
  videoTitle?: string;
  image?: { src: string; alt: string; caption: string };
  troubleshooting?: { title: string; body: string; command?: string };
  callout?: { variant: "note" | "warning" | "quality-control" | "desktop"; title: string; body: string };
}

export function learningLesson(input: LearningLessonInput): Lesson {
  const publishedMedia = getPublishedMedia(input.slug);
  const revision = getVideoRevision(input.slug);
  const videoStatus = publishedMedia ? "published" : "planned";
  const blocks: LessonBlock[] = [
    revision ? { type: "callout", variant: "note", title: "Video being revised", body: revision } : {
      type: "video",
      videoType: input.videoType ?? "concept",
      title: input.videoTitle ?? input.title,
      provider: publishedMedia?.provider ?? "local",
      videoId: null,
      url: publishedMedia?.url,
      durationMinutes: publishedMedia?.durationMinutes ?? Math.max(5, Math.round((input.duration ?? 20) * 0.35)),
      status: videoStatus,
      captionsPath: publishedMedia?.captionsPath ?? `/production/captions/${input.slug}.vtt`,
      defaultVoiceId: DEFAULT_VOICE_ID,
      voiceVariants: createVideoVoiceVariants(input.slug),
      transcriptUrl: publishedMedia?.transcriptUrl,
      transcript: publishedMedia
        ? "The reviewed production transcript is available below. The complete written lesson covers the same learning objectives."
        : "A reviewed transcript will appear here when this video is published. The complete written lesson below covers the same learning objectives.",
    },
    { type: "concept", title: input.conceptTitle, body: input.concept },
    { type: "text", body: input.explanation },
  ];

  if (input.image) blocks.push({ type: "image", ...input.image });
  if (input.callout) blocks.push({ type: "callout", ...input.callout });
  blocks.push({
    type: "neurodesk-task",
    title: "Try this in Neurodesk",
    steps: input.task,
    command: input.beforeRun ? undefined : input.command,
    beforeRun: input.beforeRun,
  });
  if (input.command) {
    blocks.push({
      type: "command",
      command: input.command,
      sampleOutput: input.sampleOutput,
      language: "bash",
      explanation: input.beforeRun
        ? "The image inspection runs only after the terminal locates fslinfo."
        : "Run this command in the FSL-enabled terminal. Paths are case-sensitive; adapt the example path to your working directory.",
    });
  }
  if (input.expected) blocks.push({ type: "expected-output", title: "What you should see", ...input.expected });
  if (input.troubleshooting) blocks.push({ type: "troubleshooting", ...input.troubleshooting });

  // Interactive Assessment blocks
  if (input.quiz) {
    blocks.push({
      type: "quiz",
      id: input.quiz.id,
      question: input.quiz.question,
      options: input.quiz.options,
      hint: input.quiz.hint,
      explanation: input.quiz.explanation,
    });
  }
  if (input.commandBuilder) {
    blocks.push({
      type: "command-builder",
      id: input.commandBuilder.id,
      title: input.commandBuilder.title,
      prompt: input.commandBuilder.prompt,
      targetTokens: input.commandBuilder.targetTokens,
      scrambledTokens: input.commandBuilder.scrambledTokens,
      hint: input.commandBuilder.hint,
      explanation: input.commandBuilder.explanation,
    });
  }
  if (input.errorSpotting) {
    blocks.push({
      type: "error-spotting",
      id: input.errorSpotting.id,
      title: input.errorSpotting.title,
      scenario: input.errorSpotting.scenario,
      codeOrReport: input.errorSpotting.codeOrReport,
      options: input.errorSpotting.options,
      summary: input.errorSpotting.summary,
    });
  }

  if (input.selfCheck) blocks.push({ type: "self-check", ...input.selfCheck });
  blocks.push({ type: "summary", points: input.summary });

  return {
    id: input.id,
    slug: input.slug,
    number: input.number,
    title: input.title,
    description: input.description,
    durationMinutes: input.duration ?? 20,
    objectives: input.objectives,
    blocks,
    production: {
      sourceLab: input.sourceLab,
      sourceSection: input.sourceSection,
      scientificReviewStatus: "pending",
      videoStatus,
      narrationScriptPath: `production/narration/${input.slug}.md`,
      videoStoryboardPath: `production/storyboards/${input.slug}.md`,
    },
  };
}

export function outlineLesson(
  id: string,
  slug: string,
  number: string,
  title: string,
  description: string,
  sourceLab: string,
): Lesson {
  return learningLesson({
    id,
    slug,
    number,
    title,
    description,
    duration: 15,
    objectives: [`Explain ${title.toLowerCase()} in an fMRI workflow`, "Identify the next practical quality-control step"],
    conceptTitle: title,
    concept: description,
    explanation:
      "This lesson outline is included in the course model so the curriculum can grow without changing routes or the lesson player. A scientifically reviewed walkthrough is in production.",
    task: ["Open Neurodesk beside this lesson.", "Locate the relevant FSL tool or output.", "Record one observation before continuing."],
    selfCheck: {
      question: `What is the main purpose of ${title.toLowerCase()}?`,
      answer: description,
    },
    summary: [description, "Inspect intermediate outputs before drawing conclusions."],
    sourceLab,
    sourceSection: title,
  });
}
