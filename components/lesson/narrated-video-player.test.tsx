import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { NarratedVideoPlayer } from "@/components/lesson/narrated-video-player";
import { createPlannedVoiceVariants, MEDIA_PREFERENCES_KEY } from "@/lib/narration";
import type { LessonBlock } from "@/lib/types";

const block: Extract<LessonBlock, { type: "video" }> = {
  type: "video",
  videoType: "concept",
  title: "Understanding a NIfTI image",
  provider: "local",
  videoId: null,
  durationMinutes: 6,
  status: "published",
  defaultVoiceId: "daniel",
  voiceVariants: createPlannedVoiceVariants("understanding-a-nifti-image").map((voice) =>
    voice.voiceId === "daniel" ? { ...voice, status: "published", url: "/lesson.mp4" } : voice),
  transcript: "The written transcript remains available while this video is in production.",
};

describe("NarratedVideoPlayer", () => {
  beforeEach(() => window.localStorage.clear());

  it("enables CORS for published remote captions", () => {
    render(<NarratedVideoPlayer block={{ ...block, status: "published", voiceVariants: [{
      voiceId: "daniel", status: "published", provider: "external",
      url: "https://media.example.org/lesson.mp4", captionsPath: "https://media.example.org/lesson.vtt",
    }] }} />);
    expect(document.querySelector("video")).toHaveAttribute("crossorigin", "anonymous");
    expect(document.querySelector("track")).toHaveAttribute("src", "https://media.example.org/lesson.vtt");
  });

  it("shows the loaded video runtime separately from the lesson estimate", () => {
    render(<NarratedVideoPlayer block={block} />);
    expect(screen.queryByText("6 min")).not.toBeInTheDocument();
    const video = screen.getByLabelText(/narrated by Daniel/);
    Object.defineProperty(video, "duration", { value: 96.49 });
    fireEvent.durationChange(video);
    expect(screen.getByText("1:36")).toBeVisible();
  });

  it("offers five narrators and remembers a learner's selection", async () => {
    render(<NarratedVideoPlayer block={block} />);
    screen.getByText("Playback settings").closest("details")!.open = true;
    const narrator = screen.getAllByRole("combobox")[0];
    expect(narrator).toHaveValue("daniel");
    expect(screen.getAllByRole("option")).toHaveLength(11);
    await waitFor(() => expect(narrator).toBeEnabled());

    fireEvent.change(narrator, { target: { value: "tessa" } });
    expect(narrator).toHaveValue("tessa");
    expect(screen.getAllByText(/South African English/).length).toBeGreaterThan(0);
    await waitFor(() => {
      expect(JSON.parse(window.localStorage.getItem(MEDIA_PREFERENCES_KEY) ?? "{}").voiceId).toBe("tessa");
    });
  });

  it("restores saved speed, captions, and narrator preferences", async () => {
    window.localStorage.setItem(
      MEDIA_PREFERENCES_KEY,
      JSON.stringify({ version: 1, voiceId: "karen", playbackRate: 1.5, captionsEnabled: false }),
    );
    render(<NarratedVideoPlayer block={block} />);
    screen.getByText("Playback settings").closest("details")!.open = true;
    await waitFor(() => expect(screen.getAllByRole("combobox")[0]).toHaveValue("karen"));
    expect(screen.getAllByRole("combobox")[1]).toHaveValue("1.5");
    expect(screen.getByRole("button", { name: /Captions off/ })).toHaveAttribute("aria-pressed", "false");
  });
});
