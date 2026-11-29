import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { L3InteractiveVideo, L3Refresher } from "@/components/lesson/l3-mri-activities";
import { L3EquipmentPractice, L3HandoffSimulation } from "@/components/lesson/l3-mri-practice";
import { getL3Activities } from "@/lib/content/l3-mri-activities";
import { l3MriCourse } from "@/lib/content/l3-mri";
import { refresherKey } from "@/lib/progress/l3-refresher";

const lesson = l3MriCourse.modules[0].lessons[0];
const activities = getL3Activities(lesson);

describe("L3 lesson activities", () => {
  beforeEach(() => window.localStorage.clear());
  it("pauses at the checkpoint on a forward seek and resumes after feedback", () => {
    const { container } = render(<L3InteractiveVideo video={activities.video} checkpoint={activities.checkpoint} />);
    const media = container.querySelector("video")!;
    const pause = vi.spyOn(media, "pause").mockImplementation(() => {});
    const play = vi.spyOn(media, "play").mockResolvedValue(undefined);
    Object.defineProperty(media, "readyState", { value: HTMLMediaElement.HAVE_METADATA });
    media.currentTime = activities.video.checkpointSeconds + 3;
    fireEvent.seeked(media);

    expect(pause).toHaveBeenCalledOnce();
    expect(media.currentTime).toBe(activities.video.checkpointSeconds);
    expect(screen.getByRole("heading", { name: "Video paused for a decision" })).toBeVisible();

    fireEvent.click(screen.getAllByRole("radio")[0]);
    fireEvent.click(screen.getByRole("button", { name: "Check answer" }));
    expect(screen.getByText("Best answer")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Continue video" }));

    expect(play).toHaveBeenCalledOnce();
    media.currentTime += 2;
    fireEvent.timeUpdate(media);
    expect(screen.queryByRole("heading", { name: "Video paused for a decision" })).not.toBeInTheDocument();
  });

  it("scores all twenty questions, reviews misses, and supports a fresh attempt", () => {
    const { unmount } = render(<L3Refresher lessonId={lesson.id} questions={activities.questions} />);
    let originalOrder: string[] = [];
    fireEvent.click(screen.getByRole("button", { name: "Start refresher" }));
    for (const [index, question] of activities.questions.entries()) {
      expect(screen.getByText(`Question ${index + 1} of 20`)).toBeVisible();
      if (index === 0) originalOrder = screen.getAllByRole("radio").map((radio) => radio.closest("label")!.textContent!);
      const selected = question.options.find(({ id }) => index === 0 ? id !== question.answerId : id === question.answerId)!;
      fireEvent.click(screen.getByRole("radio", { name: selected.text }));
      fireEvent.click(screen.getByRole("button", { name: "Check answer" }));
      fireEvent.click(screen.getByRole("button", { name: index === 19 ? "See results" : "Next question" }));
    }
    expect(screen.getByText("19 of 20 correct")).toBeVisible();
    expect(screen.getByText(activities.questions[0].prompt)).toBeVisible();
    expect(screen.queryByText(activities.questions[1].prompt)).not.toBeInTheDocument();
    unmount();
    const separate = render(<L3Refresher lessonId="different-section" questions={activities.questions} />);
    expect(screen.getByRole("button", { name: "Start refresher" })).toBeVisible();
    separate.unmount();
    render(<L3Refresher lessonId={lesson.id} questions={activities.questions} />);
    expect(screen.getByText("19 of 20 correct")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Retry missed questions" }));
    expect(screen.getByText("Question 1 of 1")).toBeVisible();
    expect(screen.getAllByRole("radio").map((radio) => radio.closest("label")!.textContent!)).not.toEqual(originalOrder);
    const correctAnswer = activities.questions[0].options.find(({ id }) => id === activities.questions[0].answerId)!;
    fireEvent.click(screen.getByRole("radio", { name: correctAnswer.text }));
    fireEvent.click(screen.getByRole("button", { name: "Check answer" }));
    fireEvent.click(screen.getByRole("button", { name: "See results" }));
    expect(screen.getByText("1 of 1 correct")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Retry missed questions" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retry full refresher" }));
    expect(screen.getByText("Question 1 of 20")).toBeVisible();
  });

  it("preserves a different question missed in another tab while a retry is open", () => {
    const key = refresherKey(lesson.id);
    const [first, second] = activities.questions;
    localStorage.setItem(key, JSON.stringify({ attempts: 1, fullScore: 19, missedIds: [first.id], lastScore: 19, lastTotal: 20 }));
    render(<L3Refresher lessonId={lesson.id} questions={activities.questions} />);
    fireEvent.click(screen.getByRole("button", { name: "Retry missed questions" }));
    localStorage.setItem(key, JSON.stringify({ attempts: 2, fullScore: 18, missedIds: [first.id, second.id], lastScore: 18, lastTotal: 20 }));

    const correctAnswer = first.options.find(({ id }) => id === first.answerId)!;
    fireEvent.click(screen.getByRole("radio", { name: correctAnswer.text }));
    fireEvent.click(screen.getByRole("button", { name: "Check answer" }));
    fireEvent.click(screen.getByRole("button", { name: "See results" }));

    expect(screen.getByText("Last full refresher: 18 of 20 correct.")).toBeVisible();
    expect(screen.getByText(second.prompt)).toBeVisible();
    expect(screen.queryByText(first.prompt)).not.toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(key) ?? "")).toMatchObject({ attempts: 3, missedIds: [second.id] });
  });

  it("identifies devices across both unlabeled room diagrams", () => {
    render(<L3EquipmentPractice />);
    const hotspot = (name: RegExp) => within(screen.getByRole("group", { name: /room illustration/ })).getByRole("button", { name });
    fireEvent.click(hotspot(/Arch resting/));
    expect(screen.getByText("Try another piece of equipment")).toBeVisible();
    for (const clue of [/Teardrop-shaped/, /Arch resting/, /Upright microphone/, /pulse-shaped/, /circular ports/]) {
      fireEvent.click(hotspot(clue));
      fireEvent.click(screen.getByRole("button", { name: /Next equipment check|Finish equipment check/ }));
    }
    expect(screen.getByRole("heading", { name: "Equipment check complete" })).toBeVisible();
  });

  it("shows different console and task evidence after early and aligned starts", () => {
    const finish = vi.fn();
    render(<L3HandoffSimulation onFinish={finish} finishLabel="Continue video" />);
    const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
    click("Start simulated acquisition");
    expect(screen.getByText("Acquiring images")).toBeVisible();
    expect(screen.getByText("Waiting for trigger")).toBeVisible();
    click("Inspect acquisition log");
    click("Inspect task log");
    expect(screen.getByText(/Task onset not recorded/)).toBeVisible();
    click("Images were acquired, but task onset is unverified");
    click("Retry the handoff");
    click("Wait for the L2 ready cue");
    click("Start simulated acquisition");
    expect(screen.getByText("Task running")).toBeVisible();
    click("Inspect acquisition log");
    click("Inspect task log");
    expect(screen.getByText(/Task onset recorded/)).toBeVisible();
    click("Continue video");
    expect(finish).toHaveBeenCalledOnce();
  });
});
