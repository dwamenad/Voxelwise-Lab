import { existsSync } from "node:fs";
import { getL3Activities } from "@/lib/content/l3-mri-activities";
import { l3MriCourse } from "@/lib/content/l3-mri";
import { describe, expect, it } from "vitest";
import { courses, getAllLessons, getCourse, getLesson } from "@/lib/content/catalog";

describe("course catalog", () => {
  it("loads the available courses and tutorials", () => {
    expect(courses).toHaveLength(7);
    expect(courses.filter((course) => course.status === "available").map((course) => course.slug)).toEqual([
      "fsl-neuroimaging-foundations",
      "fmri-preprocessing-fsl",
      "first-level-fmri-analysis-feat",
      "higher-level-fmri-analysis",
      "roi-analysis-fsl",
      "ppi-and-ica",
      "l3-mri-certification-prep",
    ]);
  });

  it("resolves course and lesson routes from slugs", () => {
    expect(getCourse("fsl-neuroimaging-foundations")?.title).toBe("FSL & Neuroimaging Foundations");
    const route = getLesson("first-level-fmri-analysis-feat", "understanding-contrasts");
    expect(route?.lesson.title).toBe("Understanding contrasts");
    expect(route?.module.number).toBe(7);
    const mockScan = getLesson("l3-mri-certification-prep", "mock-scan-walkthrough");
    expect(mockScan?.course.neurodeskRequired).toBe(false);
    expect(mockScan?.lesson.blocks.filter((block) => block.type === "quiz")).toHaveLength(4);
  });

  it("includes playable L3 videos and twenty unique refresher questions per lesson", () => {
    const lessons = getAllLessons(l3MriCourse);
    expect(lessons).toHaveLength(7);
    const prompts = new Set<string>();
    for (const lesson of lessons) {
      const { video, questions } = getL3Activities(lesson);
      expect(video.checkpointSeconds).toBeGreaterThan(0);
      expect(video.transcript).toHaveLength(4);
      for (const asset of [video.src, video.poster, video.captions]) {
        expect(existsSync(`public${asset}`), asset).toBe(true);
      }
      expect(questions).toHaveLength(20);
      for (const question of questions) {
        expect(question.options.filter(({ id }) => id === question.answerId)).toHaveLength(1);
        prompts.add(question.prompt);
      }
    }
    expect(prompts.size).toBe(140);
  });

  it("keeps lesson slugs and ids unique", () => {
    const lessons = courses.flatMap(getAllLessons);
    expect(new Set(lessons.map((lesson) => lesson.id)).size).toBe(lessons.length);
    for (const course of courses) {
      const courseLessons = getAllLessons(course);
      expect(new Set(courseLessons.map((lesson) => lesson.slug)).size).toBe(courseLessons.length);
    }
  });

  it("provides accessible video metadata", () => {
    const videos = courses.flatMap(getAllLessons).flatMap((lesson) => lesson.blocks.filter((block) => block.type === "video"));
    expect(videos.length).toBeGreaterThan(20);
    for (const video of videos) {
      if (video.type !== "video") continue;
      expect(video.transcript.length).toBeGreaterThan(20);
      expect(video.durationMinutes).toBeGreaterThan(0);
      expect(video.provider).toBeTruthy();
      expect(video.defaultVoiceId).toBe("daniel");
      expect(video.voiceVariants?.map((variant) => variant.voiceId)).toEqual([
        "daniel",
        "samantha",
        "tessa",
        "karen",
        "rishi",
      ]);
    }
  });

  it("publishes the 29 active R2 masters with release durations", () => {
    const videos = courses.flatMap(getAllLessons).flatMap((lesson) => lesson.blocks.filter((block) => block.type === "video"));
    const publishedVideos = videos.filter((video) => video.type === "video" && video.status === "published");

    expect(publishedVideos).toHaveLength(29);
    const statistics = getLesson("fsl-neuroimaging-foundations", "fslinfo-and-fslstats")?.lesson;
    expect(statistics?.blocks.some((block) => block.type === "video")).toBe(false);
    expect(statistics?.blocks).toContainEqual(expect.objectContaining({ type: "callout", title: "Video being revised" }));
    const brainExtraction = getLesson("fmri-preprocessing-fsl", "brain-extraction")?.lesson.blocks.find((block) => block.type === "video");
    expect(brainExtraction).toMatchObject({ status: "published", durationMinutes: 2 });
    for (const video of publishedVideos) {
      if (video.type !== "video") continue;
      expect(video.provider).toBe("external");
      expect(video.url).toMatch(/^https:\/\/pub-[a-f0-9]+\.r2\.dev\/media\/.+\.mp4$/);
      expect(video.captionsPath).toMatch(/\.vtt$/);
      expect(video.transcriptUrl).toMatch(/-transcript\.md$/);
    }
  });
});
