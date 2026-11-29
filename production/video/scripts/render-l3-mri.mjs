import { execFile } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import { loadVoiceRegistry, prepareNarrationClip } from "./audio-pipeline.mjs";
import { formatTimestamp, parseDuration, splitCaptionCues, wordCount } from "./narration-utils.mjs";

const run = promisify(execFile);
const root = process.cwd();
const publicDir = path.join(root, "public");
const outputDir = path.join(publicDir, "l3-mri");
const browserExecutable = process.env.L3_CHROME_PATH;
const fps = 20;
const cards = JSON.parse(await readFile(path.join(root, "production/video/content/l3-mri.json"), "utf8"));
const { voices, defaultVoiceId, audioTargets } = await loadVoiceRegistry();
const voice = voices.find(({ id }) => id === defaultVoiceId);
const requested = process.argv.slice(2);
const selected = requested.length ? cards.filter(({ slug }) => requested.includes(slug)) : cards;
if (!selected.length || requested.some((slug) => !selected.some((card) => card.slug === slug))) {
  throw new Error("Choose valid lesson slugs from production/video/content/l3-mri.json.");
}

await mkdir(outputDir, { recursive: true });
const tempAudioParent = path.join(publicDir, "video-production/l3/audio");
await mkdir(tempAudioParent, { recursive: true });
const audioDir = await mkdtemp(path.join(tempAudioParent, "render-"));
const manifestPath = path.join(root, "production/video/generated/l3-mri.json");
let previous = {};
try {
  previous = JSON.parse(await readFile(manifestPath, "utf8"));
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}

try {
  const inputs = new Map();
  for (const card of selected) {
    const captions = ["WEBVTT", ""];
    let frame = 0;
    let checkpointSeconds = 0;
    const scenes = [];
    for (const [index, scene] of card.scenes.entries()) {
      const clip = await prepareNarrationClip({
        text: scene.narration, voice, basename: `${card.slug}-${index + 1}`,
        workingDirectory: audioDir, targets: audioTargets,
      });
      const { stdout } = await run("afinfo", [clip.cleanWavPath]);
      const duration = parseDuration(stdout);
      const frames = Math.ceil((duration + .95) * fps);
      const chunks = splitCaptionCues(scene.narration);
      const totalWords = chunks.reduce((sum, cue) => sum + wordCount(cue), 0);
      let cueStart = frame / fps;
      chunks.forEach((cue) => {
        const cueEnd = cueStart + duration * wordCount(cue) / totalWords;
        captions.push(`${formatTimestamp(cueStart).replace(",", ".")} --> ${formatTimestamp(cueEnd).replace(",", ".")}`, cue, "");
        cueStart = cueEnd;
      });
      scenes.push({ ...scene, frames, audio: path.relative(publicDir, clip.cleanWavPath) });
      frame += frames;
      if (index + 1 === (card.checkpointAfterScene ?? 2)) checkpointSeconds = (frame - 5) / fps;
    }
    inputs.set(card.slug, {
      inputProps: { title: card.title, scenes },
      timing: { durationSeconds: frame / fps, checkpointSeconds },
      captions: captions.join("\n"),
    });
  }

  const serveUrl = await bundle({ entryPoint: path.join(root, "production/video/src/l3-mri.tsx"), publicDir });
  try {
    for (const card of selected) {
      const { inputProps, timing, captions } = inputs.get(card.slug);
      const composition = await selectComposition({ serveUrl, id: "L3MriWalkthrough", inputProps, browserExecutable });
      console.log(`Rendering ${card.slug} (${timing.durationSeconds}s)`);
      await renderMedia({
        composition, serveUrl, inputProps, browserExecutable, codec: "h264", crf: 25,
        outputLocation: path.join(outputDir, `${card.slug}.mp4`), concurrency: 5, audioBitrate: "96k",
      });
      await renderStill({
        composition, serveUrl, inputProps, browserExecutable, imageFormat: "jpeg",
        frame: 30, output: path.join(outputDir, `${card.slug}.jpg`),
      });
      await writeFile(path.join(outputDir, `${card.slug}.vtt`), captions);
      previous[card.slug] = timing;
      await writeFile(manifestPath, JSON.stringify(Object.fromEntries(cards.filter(({ slug }) => previous[slug]).map(({ slug }) => [slug, previous[slug]])), null, 2) + "\n");
    }
  } finally {
    await rm(serveUrl, { recursive: true, force: true });
  }
} finally {
  await rm(audioDir, { recursive: true, force: true });
}
