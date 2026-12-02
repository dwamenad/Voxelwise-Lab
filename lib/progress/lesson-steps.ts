export const lessonSteps = [
  { anchor: "lesson-content", label: "Learn the concept" },
  { anchor: "watch", label: "Watch the analysis" },
  { anchor: "practice", label: "Reproduce it" },
  { anchor: "compare", label: "Compare your output" },
  { anchor: "continue", label: "Continue" },
];

export function lessonResumeFragment(step = 1): string {
  const anchor = lessonSteps[step - 1]?.anchor;
  return step > 1 && anchor ? `#${anchor}` : "";
}
