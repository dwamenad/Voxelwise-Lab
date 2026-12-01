import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, BookOpenText, Download, ExternalLink, TerminalSquare, Wrench } from "lucide-react";

import { capstoneBundle, capstonePreviewTitle } from "@/lib/content/first-level";

export const metadata: Metadata = { title: "Resources" };
export default function ResourcesPage() {
  const resources = [
    { icon: BookOpenText, title: "FSL & fMRI glossary", body: "Definitions for the image formats, tools, model outputs, and statistical language used in lessons.", href: "/glossary", label: "Open glossary" },
    { icon: Wrench, title: "Troubleshooting center", body: "Contextual checks adapted from the source guide for Neurodesk, Linux, DataLad, FEAT, FSLEyes, and fMRIPrep.", href: "/troubleshooting", label: "Find a fix" },
    { icon: TerminalSquare, title: "Original TUBRIC labs", body: "Review the public MIT-licensed curriculum repository that grounds this learning platform.", href: "https://github.com/tubric/2026s-fmri-class", label: "View source" },
  ];
  return <main className="page-shell resources-page"><header className="page-intro"><span className="eyebrow">Reference library</span><h1>Keep the method close at hand.</h1><p>Keep the lab files, glossary, and troubleshooting guide close while you work in Neurodesk.</p></header><div className="resource-index">{resources.map((resource, index) => { const Icon = resource.icon; return <article key={resource.title}><span>0{index + 1}</span><Icon /><div><h2>{resource.title}</h2><p>{resource.body}</p><Link href={resource.href} target={resource.href.startsWith("http") ? "_blank" : undefined}>{resource.label}{resource.href.startsWith("http") ? <ExternalLink /> : <ArrowUpRight />}</Link></div></article>; })}</div><section className="downloads-section"><div><span className="eyebrow">Course files</span><h2>Lab downloads</h2><p>Open the FEAT capstone for the setup instructions and reference outputs.</p></div><div><Download /><span><strong>{capstonePreviewTitle}</strong>Version 2 ZIP · self-guided practice</span><a href={capstoneBundle} download>Download</a></div></section></main>;
}

