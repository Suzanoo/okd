"""INT-0 experiment. No production routes; pinned PS on PYTHONPATH required."""
from pathlib import Path
import json, sys, time, resource


def create(source, output, scratch, *, basis='equal', cutoff='5', distribution='auto',
           field=None, initialization='xml_field'):
    from progress_studio.infrastructure.excel import ImportWorkbookWriter
    from progress_studio.infrastructure.schedule_xml import NormalizedScheduleXmlReader
    from progress_studio.services.import_service import ImportService
    from progress_studio.services.schedule_service import ScheduleService
    from progress_studio.services.schedule_workbook_service import ScheduleWorkbookService
    from progress_studio.services.timescale_service import TimescaleService
    from progress_studio.services.amount_service import AmountService
    from progress_studio.services.progress_service import ProgressService
    from progress_studio.services.distribution_service import DistributionService
    from progress_studio.services.okd_service import OkdService
    from progress_studio.services.monthly_main_service import MonthlyMainService
    if cutoff not in {str(i) for i in range(1,8)}:
        raise ValueError('Invalid cutoff')
    if distribution not in {'auto','flat','front','back','bell'}:
        raise ValueError('Invalid distribution')
    scratch.mkdir(parents=True, exist_ok=True)
    paths=[scratch/f'{i}.xlsx' for i in range(6)]
    ImportService(NormalizedScheduleXmlReader(), ScheduleService(), ImportWorkbookWriter()).import_xml(
        source, paths[0], weight_basis=basis, amount_field=field, amount_initialization=initialization)
    ScheduleWorkbookService().prepare(paths[0], paths[1])
    TimescaleService().build(paths[1],paths[2],cutoff)
    amount=AmountService()
    amount.build_mapping(paths[2],1.0)
    amount.apply_mapping(paths[2],paths[3])
    ProgressService().build(paths[3],paths[4])
    DistributionService().generate(paths[4],paths[5],method=distribution,debug=False)
    OkdService().build(paths[5],paths[5])
    MonthlyMainService().build(paths[5],output)


class ProofLimitError(ValueError):
    pass


def enforce_limits(source,operation):
    if operation=='create':
        from progress_studio.infrastructure.schedule_xml import NormalizedScheduleXmlReader
        _,rows=NormalizedScheduleXmlReader().read(source)
        if sum(not r.is_summary for r in rows)>100 or sum(r.is_summary for r in rows)>200:
            raise ProofLimitError('Proof limit: at most 100 activities including milestones and 200 WBS rows.')
        dates=[d for r in rows for d in (r.plan_start,r.plan_finish) if d is not None]
        if dates and (max(dates)-min(dates)).days>730:
            raise ProofLimitError('Proof limit: project schedule span must not exceed 730 days.')
    else:
        from openpyxl import load_workbook
        wb=load_workbook(source,read_only=True,data_only=False)
        try:
            if 'main' in wb.sheetnames:
                main=wb['main']
                if main.max_row>600 or main.max_column>200:
                    raise ProofLimitError('Proof limit: main must be within 600 rows and 200 columns.')
        finally: wb.close()


def run(spec):
    source,output,scratch=map(Path,(spec['source'],spec['output'],spec['scratch']))
    started=time.monotonic()
    operation=spec['operation']
    if spec.get('enforce_limits'): enforce_limits(source,operation)
    if operation=='create':
        create(source,output,scratch,**spec.get('options',{}))
    elif operation in {'snapshot','live'}:
        from progress_studio.services.rebuild_service import WorkbookRebuildEngine
        engine=WorkbookRebuildEngine()
        method=engine.rebuild_progress if operation=='snapshot' else engine.rebuild_live_progress
        method(source,output)
    else: raise ValueError('Unsupported operation')
    return {'operation':operation,'seconds':time.monotonic()-started,
            'peak_rss_mib':resource.getrusage(resource.RUSAGE_SELF).ru_maxrss/1024,
            'input_bytes':source.stat().st_size,'output_bytes':output.stat().st_size,
            'tkinter_loaded':any(k=='tkinter' or k.startswith('tkinter.') for k in sys.modules)}

if __name__=='__main__':
    # CPU work belongs to a disposable process. The parent enforces wall timeout.
    resource.setrlimit(resource.RLIMIT_AS,(1536*1024**2,1536*1024**2))
    spec=json.loads(Path(sys.argv[1]).read_text())
    try:
        result=run(spec)
    except ProofLimitError as exc:
        result={'error':'supported_limit','message':str(exc)}
    Path(sys.argv[2]).write_text(json.dumps(result,indent=2))
