import type { Metadata } from "next";
import { DesignMatrixVisualizer } from "@/components/tools/design-matrix-visualizer";
import { EventTimingFormatter } from "@/components/tools/event-timing-formatter";
import { FeatMatrixChecker } from "@/components/tools/feat-matrix-checker";
import { MaskBuilder } from "@/components/tools/mask-builder";
import { FSLCommandReference } from "@/components/tools/fsl-command-reference";
import { FSLCommandGenerator } from "@/components/tools/fsl-command-generator";

export const metadata: Metadata = {
  title: "Interactive Neuroimaging Lab Tools | Voxelwise Lab",
  alternates: { canonical: "/lab-tools" },
  description: "Simulate GLM design matrices, validate contrast vectors, and format BIDS events, and build FSL mask commands.",
};

export default function ToolsPage() {
  return (
    <main className="page-shell max-w-5xl mx-auto px-4 py-8 space-y-12">
      <header className="page-intro space-y-2">
        <span className="eyebrow">Interactive Workbench</span>
        <h1 className="text-3xl font-extrabold text-[var(--ink)]">Neuroimaging Lab Tools</h1>
        <p className="text-base text-[var(--ink-secondary)] max-w-2xl">
          Visual simulators and command generators to bridge conceptual understanding with terminal and FEAT execution.
        </p>
        <div className="flex flex-wrap gap-3 pt-4">
          <a className="button button--acid" href="https://play.neurodesk.org/" target="_blank" rel="noreferrer">Launch Neurodesk Play ↗</a>
          <a className="button button--outline" href="#feat-matrix-checker">Check my FEAT design</a>
          <a className="button button--outline" href="#timing-formatter">Event timing formatter</a>
          <a className="button button--outline" href="#mask-builder">Mask builder</a>
          <a className="button button--outline" href="#simulated-design">Practice with a simulated design</a>
          <a className="button button--outline" href="#fsl-commands">Look up a command</a>
        </div>
      </header>

      <FeatMatrixChecker />
      <EventTimingFormatter />
      <MaskBuilder />

      <section className="space-y-6" id="simulated-design" aria-label="Simulated design">
        <DesignMatrixVisualizer />
      </section>

      <section className="space-y-6">
        <FSLCommandGenerator />
      </section>
      <FSLCommandReference />
    </main>
  );
}
