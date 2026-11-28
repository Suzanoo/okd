"""Add a versioned, freshness-checked Create snapshot. Never invent Excel caches."""
from datetime import date, datetime
from openpyxl import load_workbook
from openpyxl.utils.datetime import to_excel
from progress_studio.infrastructure.excel import okd_workbook as okd

PROGRESS = '_OKD_Progress'
SOURCE = '_OKD_Source'

def add_snapshot(path):
    wb = load_workbook(path)
    try:
        main = wb['main']
        headers = okd.get_headers(main)
        weeks = okd.find_week_columns(main, wb.epoch)
        activities, _ = okd.read_schedule_items(main, headers, weeks, wb.epoch)
        # Create outputs must have real numeric leaf weights/plan values.
        # Do not invoke the legacy all-zero -> equal fallback for a zero-weight project.
        if not activities or sum(a['amount'] for a in activities) <= 0:
            raise ValueError('No positive Progress Weight; no graph can be produced.')
        for row in main.iter_rows(min_row=5):
            if row[0].value == 'Activity' and row[3].value == 'P':
                for col in [headers['amount'], *[c for c, _ in weeks]]:
                    if main.cell(row[0].row, col).data_type == 'f':
                        raise ValueError('Create snapshot requires numeric activity inputs.')
        plan, actual = okd.cumulative_project_series(activities, len(weeks))
        start, finish = okd.project_dates(main, headers, activities, wb.epoch)
        for name in (PROGRESS, SOURCE):
            if name in wb: del wb[name]
        curve = wb.create_sheet(PROGRESS)
        curve.append(['project_start', 'project_finish', 'week_start', 'plan', 'actual'])
        for i, (_, day) in enumerate(weeks):
            curve.append([start.isoformat(), finish.isoformat(), day.isoformat(), plan[i], actual[i]])
        guard = wb.create_sheet(SOURCE)
        guard.append(['OKD_CREATE_V1', main.max_row, main.max_column])
        # Copy values/formulas as typed records. Formula caches are deliberately ignored.
        # Compare all main inputs and the paired activity snapshot on the Viewer side.
        for name in ('main', 'progress_table'):
            for row in wb[name]:
                for cell in row:
                    if cell.value is None or cell.value == "": continue
                    value, kind = cell.value, cell.data_type
                    if isinstance(value, (date, datetime)):
                        value, kind = to_excel(value, wb.epoch), 'n'
                    elif kind == 'f': value = value[1:]
                    elif kind in ('s', 'inlineStr'): kind = 's'
                    guard.append([name, cell.coordinate, kind, value])
                    if kind in ('s', 'f'): guard.cell(guard.max_row, 4).data_type = 's'
        curve.sheet_state = guard.sheet_state = 'veryHidden'
        from progress_studio.infrastructure.excel.traditional_overlay_workbook import reassert_traditional_overlay_transparency
        reassert_traditional_overlay_transparency(wb)
        wb.save(path)
    finally: wb.close()
