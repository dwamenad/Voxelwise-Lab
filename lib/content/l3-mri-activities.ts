import questionBank from "@/lib/content/l3-mri-questions.json";
import videos from "@/production/video/content/l3-mri.json";
import timing from "@/production/video/generated/l3-mri.json";
import type { Lesson, LessonBlock } from "@/lib/types";

export interface L3Question {
  id: string;
  prompt: string;
  options: { id: string; text: string; explanation?: string }[];
  answerId: string;
  explanation: string;
}

interface L3Video {
  title: string;
  src: string;
  poster: string;
  captions: string;
  checkpointSeconds: number;
  transcript: { title: string; narration: string }[];
}

export interface L3Activities {
  video: L3Video;
  checkpoint: L3Question;
  questions: L3Question[];
  practice?: "equipment" | "handoff";
}

type SectionSlug = keyof typeof questionBank;
type Checkpoint = Extract<LessonBlock, { type: "quiz" }>;

const checkpointIds: Record<SectionSlug, string> = {
  "prepare-the-suite": "l3-trigger-preflight",
  "prepare-the-participant": "l3-screening-hold",
  "plan-the-scan": "l3-three-plane-check",
  "run-a-task-with-the-l2": "l3-ready-cue",
  "handle-interruptions": "l3-medical-escalation",
  "close-out-the-session": "l3-archive-verification",
  "mock-scan-walkthrough": "l3-mock-trigger",
};

export function getL3Activities(lesson: Lesson): L3Activities {
  const slug = lesson.slug as SectionSlug;
  const video = videos.find((item) => item.slug === slug);
  const checkpoint = lesson.blocks.find(
    (block): block is Checkpoint => block.type === "quiz" && block.id === checkpointIds[slug],
  );
  const answer = checkpoint?.options.find((option) => option.isCorrect);
  if (!video || !checkpoint || !answer || !timing[slug] || questionBank[slug]?.length !== 20) {
    throw new Error(`Incomplete L3 video or refresher for ${slug}`);
  }

  return {
    practice: slug === "prepare-the-suite" ? "equipment" : slug === "run-a-task-with-the-l2" ? "handoff" : undefined,
    video: {
      title: video.title,
      src: `/l3-mri/${slug}.mp4`,
      poster: `/l3-mri/${slug}.jpg`,
      captions: `/l3-mri/${slug}.vtt`,
      checkpointSeconds: timing[slug].checkpointSeconds,
      transcript: video.scenes.map(({ title, narration }) => ({ title, narration })),
    },
    checkpoint: {
      id: checkpoint.id,
      prompt: checkpoint.question,
      options: checkpoint.options.map(({ id, text, explanation }) => ({ id, text, explanation })),
      answerId: answer.id,
      explanation: answer.explanation,
    },
    questions: questionBank[slug].map(([prompt, correct, firstDistractor, secondDistractor, explanation], index) => {
      const id = `${slug}-question-${index + 1}`;
      const answers = [correct, firstDistractor, secondDistractor];
      const offset = (index + prompt.length) % answers.length;
      return {
        id,
        prompt,
        options: answers.map((_, position) => {
          const answerIndex = (position + offset) % answers.length;
          return { id: String(answerIndex), text: answers[answerIndex] };
        }),
        answerId: "0",
        explanation,
      };
    }),
  };
}
