import * as XLSX from "xlsx";

// This is a freshness check, not a signature or proof that an untrusted workbook is genuine.
export function applyCreateSnapshot(w: XLSX.WorkBook): boolean {
  // A normal Excel-saved progress sheet remains the graph authority.
  // The engine snapshot only bridges missing formula caches on a fresh Create.
  const live = w.Sheets.progress;
  if (live?.["!ref"] && !Object.entries(live).some(([address, cell]) =>
    !address.startsWith("!") && cell.f && (cell.t === "z" || cell.v === undefined))) return false;
  const guard = w.Sheets._OKD_Source, curve = w.Sheets._OKD_Progress;
  if (!guard || !curve) return false;
  const range = XLSX.utils.decode_range(guard["!ref"] ?? "A1");
  if (range.e.r > 450_000 || range.e.c !== 3) throw new Error("Create snapshot exceeds its supported dimensions.");
  const records = XLSX.utils.sheet_to_json<unknown[]>(guard, { header: 1, raw: true, defval: null });
  if (records[0]?.[0] !== "OKD_CREATE_V1") throw new Error("Unsupported Create snapshot version. Use the Desktop export workflow.");
  const expected = new Map<string, unknown[]>();
  for (const row of records.slice(1)) {
    const [sheet, address, kind] = row;
    if (!["main","progress_table"].includes(String(sheet)) || !/^[A-Z]+[1-9]\d*$/.test(String(address)) || !["s","n","b","f","e"].includes(String(kind))) throw new Error("Invalid Create snapshot source record.");
    const key = `${sheet}!${address}`;
    if (expected.has(key)) throw new Error("Duplicate Create snapshot source record.");
    expected.set(key,row);
  }
  for (const name of ["main","progress_table"]) {
    const sheet = w.Sheets[name]; if (!sheet) return false;
    for (const [address,cell] of Object.entries(sheet)) {
      if (address.startsWith("!") || (!cell.f && (cell.v == null || cell.v === "" || cell.t === "z"))) continue;
      const key = `${name}!${address}`, row = expected.get(key);
      const kind = cell.f ? "f" : cell.t;
      if (!row || row[2] !== kind || row[3] !== (cell.f ?? cell.v)) return false;
      expected.delete(key);
    }
  }
  if (expected.size) return false;
  w.Sheets.progress = curve;
  return true;
}
