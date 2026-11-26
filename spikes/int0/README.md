# INT-0 reproducible experiments

Experimental, Linux/Python 3.12 only. NOT a deployable Studio service. No production routes.

Reference source: Suzanoo/progress-studio at 7325fedf3706c5f32e4a8280badaf3118c21e494.
Acquire that exact source snapshot read-only. It supplies tests/fixtures, the golden workbook and the unchanged engine. Do not use floating main. The delivered wheel is an optional evidence artifact, not a release.

Install PS requirements plus requirements-proof.txt in an isolated venv. Set PYTHONPATH to the pinned PS repository root. From this directory run:

    python -m pytest test_engine.py test_runtime.py test_rebuild.py -q
    python benchmark.py output/benchmark

benchmark.py intentionally bypasses admission limits to measure larger inputs; each worker has a 180-second supervisor deadline. Runtime requests use narrower limits. Fresh-process peak RSS uses Linux ru_maxrss; it is not concurrent service RSS. Benchmark fixtures are synthetic and source generation reuses upstream amount_xml.

Run upstream checks FROM the PS root:

    python -m pytest tests/unit/xml tests/integration/create_progress tests/integration/rebuild tests/regression/workbook/test_msp_xml_regression.py tests/regression/dashboard/test_chart_ooxml_integrity.py -q

Wheel proof:

    python -m pip wheel --no-deps --no-build-isolation /path/to/pinned-ps -w output/wheels

Install the resulting wheel in a separate clean venv, then invoke engine_probe.py with a JSON request path and metrics path. Request fields: operation (create/snapshot/live), absolute source/output/scratch paths, optional options (basis/cutoff/distribution/field/initialization), enforce_limits boolean. Those paths are LOCAL experiment inputs, never exposed to HTTP users. runtime_probe constructs its own paths.

report_probe.cjs uses the exact OKD lib/report/parseReportWorkbook.ts from baseline 911647dc629b1ae659f5c4d1b5bec63f7ce3be4b, TypeScript 5.9.3 and SheetJS 0.20.3. Run node report_probe.cjs /absolute/parser.ts FILE.xlsx ... . No OKD source modification is needed.

Tests require no real credentials or private files. HTTP tests start/close a loopback server with a synthetic token. No global/public listener or deployment command is provided. runtime_probe is deliberately incomplete for production: no real account auth, distributed admission, robust gateway handling or production observability.

Read ../../docs/INT0_FINDINGS.md for historical failures, limitations and readiness. The proof does not execute Excel recalculation. Original failed logs remain in the handoff evidence for transparency.
