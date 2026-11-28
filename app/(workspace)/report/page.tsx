"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import type { ProgressEntity, ProgressRow, ViewMode } from "@/types/report";

import { KPICards } from "./_components/KPICards";
import { ReportControls } from "./_components/ReportControls";
import { SCurveChart } from "./_components/SCurveChart";
import { ActivityTable } from "./_components/ProgressTable";

import {
  buildChartRows,
  getBaseRows,
  getCutoffOptions, defaultCutoff, transitionCutoff,
} from "@/lib/report/aggregateProgress";
import { calculateKpi } from "@/lib/report/calculateKpi";
import { monitor } from "@/lib/report/progressModel";
import { parseReportWorkbook } from "@/lib/report/parseReportWorkbook";

export default function ReportPage() {
  const [rows, setRows] = useState<ProgressRow[]>([]);
  const [activityRows, setActivityRows] = useState<ProgressEntity[]>([]);
  const [mode, setMode] = useState<ViewMode>("weekly");
  const [cutoffDate, setCutoffDate] = useState("");
  const [workbookName, setWorkbookName] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);
  const [amountLabel, setAmountLabel] = useState("Amount / weight (source units)");
  const request = useRef(0);

  function applyWorkbookData(
    progressRows: ProgressRow[],
    nextActivityRows: ProgressEntity[],
    name: string,
    nextWarnings: string[],
    nextAmountLabel: string,
  ) {
    setRows(progressRows);
    setActivityRows(nextActivityRows);
    setWorkbookName(name);
    setWarnings(nextWarnings);
    setAmountLabel(nextAmountLabel);
    setError("");
    setCutoffDate(transitionCutoff(progressRows, mode, defaultCutoff(progressRows)));
  }

  useEffect(() => {
    let active = true;
    const id = request.current;
    fetch("/data/example_progress.xlsx")
      .then((res) => { if (!res.ok) throw new Error("Could not load the demo workbook."); return res.arrayBuffer(); })
      .then((buffer) => {
        if (!active || request.current !== id) return;
        const result = parseReportWorkbook(buffer);
        applyWorkbookData(
          result.progressRows,
          result.entities,
          "Synthetic demo — example_progress.xlsx",
          result.warnings,
          result.amountLabel,
        );
      })
      .catch((error) => {
        if (active && request.current === id) setError(String(error));
      })
      .finally(() => {
        if (active && request.current === id) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const handleWorkbookUpload = async (file: File) => {
    const id = ++request.current;
    setLoading(true);
    setError("");
    try {
      if (file.size > 20 * 1024 * 1024) throw new Error("Progress workbook exceeds the 20 MiB upload limit.");
      const result = parseReportWorkbook(await file.arrayBuffer());
      if (id !== request.current) return;
      applyWorkbookData(result.progressRows, result.entities, file.name, result.warnings, result.amountLabel);
    } catch (e) {
      if (id === request.current) setError(`Could not load ${file.name}. ${e instanceof Error ? e.message : "Invalid workbook."} ${workbookName ? `Showing the previously loaded workbook: ${workbookName}.` : "No workbook is loaded."} Select a corrected workbook to retry.`);
    } finally {
      if (id === request.current) setLoading(false);
    }
  };

  const options = useMemo(() => getCutoffOptions(rows, mode), [rows, mode]);
  const baseRows = useMemo(() => getBaseRows(rows, mode), [rows, mode]);

  const cutoffRow = useMemo(
    () => baseRows.find((row) => row.week_start === cutoffDate) ?? null,
    [baseRows, cutoffDate],
  );

  const chartRows = useMemo(
    () => buildChartRows(rows, mode, cutoffDate),
    [rows, mode, cutoffDate],
  );

  const kpi = useMemo(() => calculateKpi(cutoffRow, rows), [cutoffRow, rows]);

  const activityTableRows = useMemo(
    () => monitor(activityRows, cutoffDate),
    [activityRows, cutoffDate],
  );

  const handleModeChange = (nextMode: ViewMode) => {
    setMode(nextMode);

    setCutoffDate(transitionCutoff(rows, nextMode, cutoffDate));
  };

  return (
    <main className="min-h-screen bg-background px-4 py-6 text-foreground md:px-6 md:py-6">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 flex flex-col gap-4 md:mb-4 md:flex-row md:flex-wrap md:items-end md:justify-between">
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-[0.28em] text-muted-foreground md:text-sm md:tracking-[0.35em]">
              OKD Dashboard
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight md:mt-3 md:text-3xl">
              Progress Viewer
            </h1>
          </div>

          <ReportControls
            mode={mode}
            setMode={handleModeChange}
            cutoffDate={cutoffDate}
            setCutoffDate={setCutoffDate}
            options={options}
            workbookName={workbookName || "No workbook loaded"}
            disabled={loading || rows.length === 0}
            onWorkbookUpload={handleWorkbookUpload}
          />
        </div>

        {error && <p role="alert" className="mb-4 rounded-xl border border-danger p-4 text-danger">{error}</p>}
        <p role="status" className="mb-4 break-words text-sm text-muted-foreground">
          {loading ? `Loading workbook… ${workbookName ? `Previous data remains visible: ${workbookName}.` : "No report data is available yet."}` : workbookName ? `Loaded: ${workbookName}. Cutoff: ${cutoffDate || "not selected"}.` : "No report data. Upload a supported workbook, or download the synthetic sample and select it with Upload Excel."}
        </p>
        <details className="mb-4 text-sm text-muted-foreground"><summary className="cursor-pointer py-2">Data Information</summary>
          <p className="my-2">Progress variance is Actual minus Plan. SV(t) interpolates the planned curve at achieved progress, relative to the selected cutoff using latest known Actual; it is not critical-path or completion delay. Uploads stay in this browser. Monthly values use the last reporting week in each month, Plan uses the cutoff; Actual uses the latest recorded data at or before it.</p>
          {warnings.filter(w=>!w.includes('withheld')&&!w.startsWith('Error')).map(w=><p className="my-2" key={w}>{w}</p>)}
        </details>
        {warnings.filter(w=>w.startsWith('Error')).map(w=><p role="alert" className="mb-3 text-sm text-danger" key={w}>{w}</p>)}
        {kpi?.actual === null && <p className="mb-3 text-sm text-muted-foreground">{rows.every(r=>r.actual===null)?'Plan-only workbook':'Actual unavailable at selected cutoff'} · No recorded Actual available.</p>}
        {rows.length > 0 && <>
        <KPICards kpi={kpi} />
        {kpi?.actualDate && <p className="mt-2 text-sm text-muted-foreground">Actual Data Date: {kpi.actualDate}{kpi.actualDate !== cutoffDate ? ` · Plan at ${cutoffDate}; Actual carried from its data date` : ""} · SV(t) assessment: {cutoffDate}</p>}
        <SCurveChart data={chartRows} />
        {warnings.filter(w=>w.includes('withheld')).map(w=><p role="alert" className="mt-4 text-sm text-danger" key={w}>{w}</p>)}
        <ActivityTable key={workbookName} data={activityTableRows} amountLabel={amountLabel} />
        </>}
      </div>
    </main>
  );
}
