import { expect, test, type BrowserContext } from "@playwright/test";

const foundations = "/courses/fsl-neuroimaging-foundations";
const capstone = "/courses/first-level-fmri-analysis-feat/lessons/complete-guided-analysis";

test("starting a course is direct and Next lesson leaves completion unchanged", async ({ page }) => {
  await page.goto(foundations);
  await page.getByRole("link", { name: "Start course" }).click();
  await expect(page).toHaveURL(/what-is-fsl$/);
  await page.getByRole("navigation", { name: "Lesson navigation" }).getByRole("link", { name: /Next lesson/ }).click();
  await expect(page).toHaveURL(/how-this-course-works$/);
  await page.goto("/my-progress");
  await expect(page.getByText("0% complete", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Reset local progress" }).click();
  await expect(page.getByRole("heading", { name: "Reset progress in this browser?" })).toBeVisible();
  await page.getByRole("button", { name: "Keep progress" }).click();
  await expect(page.getByText("0% complete", { exact: true })).toBeVisible();
});

test("lesson sections support keyboard navigation and resume at the output check", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  const lesson = foundations + "/lessons/what-is-fsl";
  await page.goto(lesson);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  const sections = page.getByRole("navigation", { name: "Lesson sections" });
  const practice = sections.getByRole("link", { name: "Practice", exact: true });
  const check = sections.getByRole("link", { name: "Check", exact: true });
  await expect(sections.getByRole("link", { name: "Learn" })).toHaveAttribute("aria-current", "location");

  await practice.press("Enter");
  await expect(page.locator("#practice")).toBeFocused();
  await expect(practice).toHaveAttribute("aria-current", "location");
  await expect(page.locator(".mobile-lesson-nav").getByRole("link", { name: "Check your output" })).toBeVisible();

  await check.press("Enter");
  await expect(page.locator("#compare")).toBeFocused();
  await expect(check).toHaveAttribute("aria-current", "location");

  await page.goto("/my-progress");
  const resume = page.getByRole("link", { name: "Continue", exact: true });
  await expect(resume).toHaveAttribute("href", lesson + "#compare");
  await resume.click();
  await expect(page).toHaveURL(/what-is-fsl#compare$/);
  await expect(check).toHaveAttribute("aria-current", "location");
  await expect(page.getByRole("heading", { name: "What you should see" })).toBeInViewport();

  await page.goto(foundations + "/lessons/how-this-course-works");
  await expect(sections.getByRole("link", { name: "Check", exact: true })).toHaveCount(0);

  await page.goto("/courses/l3-mri-certification-prep/lessons/prepare-the-participant");
  await expect(practice).toHaveAttribute("href", "#watch");
  await check.click();
  await expect(page.locator("#compare").getByRole("heading", { name: "Section refresher" })).toBeInViewport();
});

for (const width of [390, 1280]) {
  test(`the first lesson offers a working sample at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    await page.goto("/");
    await page.getByRole("link", { name: "Start Foundations", exact: true }).click();
    const watch = page.getByRole("link", { name: "Watch video", exact: true });
    await watch.press("Enter");
    await expect(page.locator("#watch")).toBeFocused();
    await expect(page.locator("#watch video")).toBeInViewport();

    const panel = page.getByRole("complementary", { name: "Research Workbench" });
    await expect(panel).toBeHidden();
    const toggle = page.getByRole("button", { name: "Workbench", exact: true });
    if (width === 1280) {
      await toggle.click();
      await expect(panel).toBeVisible();
      await panel.getByRole("button", { name: /command -v fslinfo/ }).click();
      const output = panel.getByRole("log");
      await expect(output).toContainText(/dim4\s+1/);
      await expect(output).not.toContainText("Unsupported command");
      await panel.getByLabel("FSL practice command").fill("fslstats draft.nii.gz -M");
      await panel.getByRole("button", { name: "Collapse workbench" }).click();
      await expect(panel).toBeHidden();
      await expect(toggle).toBeFocused();
      await toggle.click();
      await expect(output).toContainText(/dim4\s+1/);
      await expect(panel.getByLabel("FSL practice command")).toHaveValue("fslstats draft.nii.gz -M");
      await toggle.click();
    }

    await page.getByRole("link", { name: "Practice", exact: true }).click();
    await page.getByText("Try with sample output", { exact: true }).click();
    await expect(page.getByLabel("Simulated command output")).toContainText(/dim1\s+91/);
    await page.getByRole("link", { name: "Compare with the expected result" }).click();
    await expect(page.locator("#compare")).toBeFocused();
    await expect(page.locator("#compare")).toContainText(/dim1\s+91/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}

test("blocked progress storage provides a recovery action", async ({ page }) => {
  await page.addInitScript(() => {
    const setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === "fsl-academy-local-progress-v2") throw new DOMException("Storage blocked", "QuotaExceededError");
      setItem.call(this, key, value);
    };
  });
  await page.goto(foundations + "/lessons/what-is-fsl");
  await expect(page.getByRole("alert").filter({ hasText: "Browser storage is unavailable" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Export a backup" })).toHaveAttribute("href", "/my-progress#progress-backup-heading");
});

test("the 640px capstone offers the version 2 bundle and gates completion on saved evidence", async ({ page, request }) => {
  await page.setViewportSize({ width: 640, height: 850 });
  await page.goto(capstone);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to lesson content" })).toBeFocused();

  await expect(page.getByRole("heading", { name: "Version 2 teaching preview" })).toBeVisible();
  await expect(page.getByText(/Independent neuroimaging review and a first-time learner pilot are pending/)).toBeVisible();
  const bundle = page.getByRole("link", { name: "Download", exact: true });
  await expect(bundle).toHaveAttribute("href", "/labs/feat-capstone-v2.zip");
  const oldBundle = await request.get("/labs/feat-capstone.zip", { maxRedirects: 0 });
  expect(oldBundle.status()).toBe(307);
  expect(oldBundle.headers().location).toBe(capstone);
  await expect(page.getByRole("link", { name: "Open Neurodesk Play" })).toHaveAttribute("href", "https://play.neurodesk.org/");
  await expect(page.locator("#watch video")).toHaveCount(1);
  await expect(page.locator("pre").filter({ hasText: "python3 prepare.py" })).toHaveCount(1);

  const response = await request.get("/labs/feat-capstone-v2.zip");
  expect(response.ok()).toBe(true);
  expect((await response.body()).subarray(0, 4).toString("hex")).toBe("504b0304");

  await page.getByRole("switch", { name: "Lab Mode" }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(640);
  const artifact = page.getByRole("button", { name: "Artifact", exact: true });
  await artifact.focus();
  await page.keyboard.press("Enter");
  await expect(artifact).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("img", { name: /sagittal, coronal, and axial T1 slices/ })).toHaveAttribute("alt", /orange overlay is displaced/);
  await expect(page.getByText("Which visual cue suggests a translation?", { exact: false })).toBeVisible();
  await page.getByRole("radio", { name: /orange boundary consistently leaves anatomy/ }).check();
  await expect(page.getByRole("status").filter({ hasText: "Correct." })).toBeVisible();

  const complete = page.getByRole("button", { name: "Mark complete & continue", exact: true });
  await expect(complete).toBeDisabled();
  await page.getByRole("checkbox", { name: /compared the functional and structural/ }).check();
  await page.getByRole("checkbox", { name: /checked the cortical boundary/ }).check();
  await expect(complete).toBeDisabled();
  await expect(page.getByLabel("QC decision")).toHaveValue("");
  await page.getByLabel("QC decision").selectOption("Fail");
  await page.getByLabel("Inputs and motion", { exact: true }).fill("MCFLIRT motion trace shows no abrupt displacement.");
  await page.getByLabel("Design", { exact: true }).fill("design.con assigns zero weight to derivatives.");
  await page.getByLabel("Registration", { exact: true }).fill("reg/example_func2highres.png, axial view, concern at the frontal boundary.");
  await page.getByLabel("Results", { exact: true }).fill("Cope estimates the task contrast. Zstat standardizes evidence.");
  await page.getByRole("button", { name: "Save QC note" }).click();
  await expect(page.getByText("Saved in your lesson notes.")).toBeVisible();
  await expect(complete).toBeEnabled();

  await page.reload();
  await expect(complete).toBeEnabled();
  await page.getByText("View saved QC record").click();
  await expect(page.getByText(/QC decision · Fail/)).toBeVisible();
  const [exported] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "Export QC note" }).click(),
  ]);
  expect(exported.suggestedFilename()).toBe("feat-capstone-qc.md");
});

test("desktop capstone simulator does not offer the Neurodesk-only preparation step", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(capstone);
  await page.getByRole("button", { name: "Workbench", exact: true }).click();
  await expect(page.getByLabel("FSL practice command")).toBeVisible();
  await expect(page.getByRole("button", { name: "python3 prepare.py", exact: true })).toHaveCount(0);
});

test("timing and matrix results surface modeling assumptions", async ({ page }) => {
  await page.goto("/lab-tools");
  await page.getByRole("textbox", { name: "FEAT design matrix" }).fill("1 0\n0 1");
  await page.getByRole("textbox", { name: "Contrast vector" }).fill("[1 -1]");
  await page.getByRole("button", { name: "Check contrast" }).click();
  await expect(page.getByText(/This is a saturated design/)).toBeVisible();

  await page.getByRole("textbox", { name: "Or paste tab-separated events" }).fill("onset\tduration\n4\t1");
  await page.getByLabel("Extra volumes discarded in FEAT").fill("2");
  await page.getByLabel("TR in seconds").fill("1.6");
  await page.getByRole("button", { name: "Format timing files" }).click();
  await expect(page.getByText(/Onsets shifted earlier by 3.2 s/)).toBeVisible();
  await expect(page.getByLabel("Adjusted timing")).toHaveText("0.8 1 1");
  await expect(page.getByRole("link", { name: "Download events timing" })).toBeVisible();
});

test("a backup restores study activity in a second browser context", async ({ browser, page, baseURL }) => {
  const lessonUrl = foundations + "/lessons/what-is-fsl";
  const refresherUrl = "/courses/l3-mri-certification-prep/lessons/prepare-the-suite";
  const routeVideo = async (context: BrowserContext) => {
    await context.route("**/media/what-is-fsl.mp4", async (route) => {
      const range = route.request().headers().range;
      const response = await context.request.get(new URL("/l3-mri/prepare-the-suite.mp4", baseURL).href, {
        headers: range ? { range } : {},
      });
      await route.fulfill({ response, headers: { ...response.headers(), "Access-Control-Allow-Origin": "*" } });
    });
  };
  await routeVideo(page.context());
  await page.goto(lessonUrl);
  await page.getByRole("button", { name: "Bookmark", exact: true }).click();
  await page.getByRole("button", { name: "Notes", exact: true }).click();
  await page.getByRole("textbox", { name: "New study note" }).fill("Compare the four template dimensions.");
  await page.getByRole("button", { name: "Save Note", exact: true }).click();
  await expect(page.getByText("Compare the four template dimensions.", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Close", exact: true }).click();
  const video = page.locator("#watch video");
  await expect.poll(() => video.evaluate((el: HTMLVideoElement) => el.readyState)).toBeGreaterThan(0);
  await video.evaluate((el: HTMLVideoElement) => { el.currentTime = 20; });
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem(
    "voxelwise:video-position:v1:foundations-what-is-fsl:0",
  ) ?? "null")?.seconds)).toBe(20);

  await page.goto(refresherUrl);
  const refresher = page.getByRole("region", { name: "Section refresher" });
  await refresher.getByRole("button", { name: "Start refresher" }).click();
  await refresher.getByRole("radio").last().check();
  await refresher.getByRole("button", { name: "Check answer" }).click();
  await refresher.getByRole("button", { name: "Next question" }).click();
  await expect(refresher.getByText("Question 2 of 20")).toBeVisible();
  await page.goto("/my-progress");
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: /Export progress/ }).click(),
  ]);

  const other = await browser.newContext();
  try {
    await routeVideo(other);
    const restored = await other.newPage();
    await restored.goto(new URL("/my-progress", page.url()).href);
    await restored.getByLabel("Choose a progress backup (.json)").setInputFiles((await download.path())!);
    await expect(restored.getByText(/Notes: 1 · Bookmarks: 1 · Video positions: 1 · L3 lessons: 1/)).toBeVisible();
    await restored.getByRole("button", { name: "Merge progress" }).click();
    await expect(restored.getByText("Progress imported and saved in this browser.")).toBeVisible();

    await restored.goto(new URL(lessonUrl, page.url()).href);
    await expect(restored.getByRole("button", { name: "Bookmarked", exact: true })).toBeVisible();
    await restored.getByRole("button", { name: "Notes", exact: true }).click();
    await expect(restored.getByText("Compare the four template dimensions.", { exact: true })).toBeVisible();
    await expect.poll(() => restored.locator("#watch video").evaluate((el: HTMLVideoElement) => el.currentTime)).toBe(20);

    await restored.goto(new URL(refresherUrl, page.url()).href);
    const restoredRefresher = restored.getByRole("region", { name: "Section refresher" });
    await restoredRefresher.getByRole("button", { name: "Resume refresher" }).click();
    await expect(restoredRefresher.getByText("Question 2 of 20")).toBeVisible();
    await expect(restoredRefresher.getByRole("progressbar")).toHaveAttribute("value", "1");
  } finally {
    await other.close();
  }
});
