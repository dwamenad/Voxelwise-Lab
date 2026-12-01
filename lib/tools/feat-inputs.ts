function numeric(value: string): boolean {
  return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(value) && Number.isFinite(Number(value));
}

export function formatBidsEvents(tsv: string, offsetSeconds = 0): Map<string, string> {
  if (!Number.isFinite(offsetSeconds) || offsetSeconds < 0) {
    throw new Error("The timing shift must be a finite, non-negative number of seconds.");
  }
  const lines = tsv.replace(/^\uFEFF/, "").trim().split(/\r?\n/);
  const headers = lines[0].split("\t").map((header) => header.trim());
  const onsetColumn = headers.indexOf("onset");
  const durationColumn = headers.indexOf("duration");
  const typeColumn = headers.indexOf("trial_type");
  if (onsetColumn === -1 || durationColumn === -1) {
    throw new Error("The TSV needs onset and duration columns.");
  }

  const events = new Map<string, string[]>();
  for (const [index, line] of lines.entries()) {
    if (index === 0 || !line.trim()) continue;
    const cells = line.split("\t").map((cell) => cell.trim());
    const onset = cells[onsetColumn];
    const duration = cells[durationColumn];
    const type = typeColumn < 0 ? "events" : cells[typeColumn];
    if (!type || type === "n/a" || !numeric(onset ?? "") || !numeric(duration ?? "") || Number(duration) < 0) {
      throw new Error(`Check row ${index + 1} for a numeric onset, a non-negative duration, and a trial type.`);
    }
    const records = events.get(type) ?? [];
    const shifted = offsetSeconds === 0 ? onset : String(Number((Number(onset) - offsetSeconds).toFixed(9)));
    records.push(`${shifted}\t${duration}\t1`);
    events.set(type, records);
  }
  if (!events.size) throw new Error("Add at least one event row.");
  return new Map([...events].map(([type, records]) => [type, records.join("\n") + "\n"]));
}

export function parseFeatMatrix(contents: string): number[][] {
  const body = contents.trim().split(/\r?\n/);
  const matrixStart = body.findIndex((line) => line.trim() === "/Matrix");
  const lines = body.slice(matrixStart + 1).filter((line) => line.trim());
  if (!lines.length || lines.length > 4000) throw new Error("Enter a design with 1–4,000 rows.");
  const rows = lines.map((line) => line.trim().split(/\s+/));
  const columnCount = rows[0].length;
  if (columnCount > 128 || rows.some((row) => row.length !== columnCount || row.some((value) => !numeric(value)))) {
    throw new Error("Each row must have the same set of 1–128 numeric columns.");
  }
  if (matrixStart >= 0) {
    const fields = new Map(body.slice(0, matrixStart).map((line) => {
      const [field, value] = line.trim().split(/\s+/);
      return [field, value];
    }));
    if ((fields.has("/NumWaves") && Number(fields.get("/NumWaves")) !== columnCount)
      || (fields.has("/NumPoints") && Number(fields.get("/NumPoints")) !== rows.length)) {
      throw new Error("The matrix dimensions do not match the FEAT file header.");
    }
  }
  return rows[0].map((_, column) => rows.map((row) => Number(row[column])));
}

export function parseContrastVector(contents: string, columns: number): number[] {
  const values = contents.trim().replace(/^\[|\]$/g, "").trim().split(/[\s,]+/);
  if (values.length !== columns || !values.every(numeric) || values.every((value) => Number(value) === 0)) {
    throw new Error(`Enter ${columns} numeric weights, including at least one nonzero weight.`);
  }
  return values.map(Number);
}
