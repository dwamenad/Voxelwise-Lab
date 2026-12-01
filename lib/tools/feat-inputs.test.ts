import { describe, expect, it } from "vitest";
import { analyzeDesign, isContrastEstimable } from "@/lib/tools/design-matrix";
import { formatBidsEvents, parseContrastVector, parseFeatMatrix } from "@/lib/tools/feat-inputs";
import { commandInDirectory } from "@/lib/tools/shell-arguments";

describe("Lab Tools inputs", () => {
  it("groups one BIDS run into a timing file per trial type", () => {
    const result = formatBidsEvents("\uFEFFtrial_type\tduration\tonset\r\nleft\t0\t-1.5\r\nright\t2\t3\r\nleft\t1\t8\r\n");
    expect([...result]).toEqual([["left", "-1.5\t0\t1\n8\t1\t1\n"], ["right", "3\t2\t1\n"]]);
    expect(() => formatBidsEvents("onset\tduration\ttrial_type\n0\t-1\tleft")).toThrow("Check row 2");
    expect(() => formatBidsEvents("onset\tduration\ttrial_type\n\t2\tleft")).toThrow("Check row 2");
  });

  it("allows a single condition and shifts only the explicitly discarded FEAT time", () => {
    const input = "onset\tduration\n4\t1\n1.5\t0";
    expect(formatBidsEvents(input).get("events")).toBe("4\t1\t1\n1.5\t0\t1\n");
    expect(formatBidsEvents(input, 3.2).get("events")).toBe("0.8\t1\t1\n-1.7\t0\t1\n");
    expect(() => formatBidsEvents(input, -1)).toThrow("non-negative");
  });

  it("checks contrast estimability against the supplied FEAT rows", () => {
    const columns = parseFeatMatrix("/NumWaves 3\n/NumPoints 4\n/Matrix\n0 0 1\n1 1 1\n0 0 1\n1 1 1");
    const design = analyzeDesign(columns);
    expect(design.rank).toBe(2);
    expect(isContrastEstimable(parseContrastVector("[1 -1 0]", 3), design)).toBe(false);
    expect(isContrastEstimable(parseContrastVector("0.5, 0.5, 0", 3), design)).toBe(true);
    expect(() => parseFeatMatrix("/NumWaves 3\n/Matrix\n0 1")).toThrow("matrix dimensions");
  });

  it("quotes a work directory while keeping the command body intact", () => {
    const command = "fslmaths in -bin out\nfslstats out -V";
    expect(commandInDirectory(command, "")).toBe(command);
    expect(commandInDirectory(command, "~/lab's files")).toBe(
      "cd -- \"$HOME\"/'lab'\"'\"'s files' && {\nfslmaths in -bin out\nfslstats out -V\n}",
    );
  });
});
