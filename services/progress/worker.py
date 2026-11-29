"""Disposable Linux worker: parse untrusted XML only inside resource limits."""
import json, os, resource, sys, time
from pathlib import Path
from defusedxml.ElementTree import fromstring
from progress_studio.infrastructure.schedule_xml import NormalizedScheduleXmlReader
from progress_studio.services.xml_amount_service import preview_amounts
from engine import create
from snapshot import add_snapshot

# Closed Beta envelope; measured gate and host requirements documented in docs/PS1.md.
MAX_ACTIVITIES = 250
MAX_WBS = 250
MAX_DAYS = 1096
MAX_MAIN_CELLS = 110_000

def inspect(source):
    root = fromstring(source.read_bytes(), forbid_dtd=True, forbid_entities=True, forbid_external=True)
    if any((element.text or '').lstrip().startswith('=') for element in root.iter()):
        raise ValueError('XML contains formula-like text beginning with =. Use plain text names and values.')
    project, rows, fields = NormalizedScheduleXmlReader().read_with_amount_fields(source)
    activities = [r for r in rows if not r.is_summary]
    wbs = sum(r.is_summary for r in rows)
    dates = [d for r in rows for d in (r.plan_start, r.plan_finish) if d]
    if not activities or not dates: raise ValueError('No supported activities with planned dates.')
    span = (max(dates)-min(dates)).days
    # Full rectangular envelope includes WBS P/A, summary, footer and padding periods.
    estimated_cells = (2*(len(activities)+wbs)+30)*((span+6)//7+40)
    if len(activities)>MAX_ACTIVITIES or wbs>MAX_WBS or span>MAX_DAYS or estimated_cells>MAX_MAIN_CELLS:
        raise ValueError('Supported Closed Beta capacity exceeded: 250 activities (including milestones), 250 WBS, 1,096 days and 110,000 estimated Main cells. Reduce the schedule or use Desktop.')
    return project, rows, fields, {'activities':len(activities),'wbs':wbs,'days':span,'estimatedCells':estimated_cells}

def execute(spec):
    source=Path(spec['source']); project,rows,fields,capacity=inspect(source)
    options=spec.get('options',{})
    if spec['operation']=='preview':
        summaries=[]
        for field in fields:
            p=preview_amounts(rows,fields,field.identity)
            summaries.append({'id':field.identity,'label':field.label,'valid':p.valid,
                'positive':p.positive_count,'zero':p.zero_count,'milestones':p.milestone_count,
                'total':str(p.total),'errors':list(p.errors[:8])})
        return {**capacity,'fields':summaries}
    if spec['operation']!='create': raise ValueError('Unsupported operation.')
    if set(options)-{'basis','cutoff','distribution','field','initialization'}: raise ValueError('Unsupported option.')
    if options.get('basis','equal') not in ('equal','duration','amount'): raise ValueError('Invalid weighting.')
    if options.get('initialization','xml_field') not in ('xml_field','manual_placeholder'): raise ValueError('Invalid Amount source.')
    output=Path(spec['output'])
    create(source,output,Path(spec['scratch']),**options)
    from openpyxl import load_workbook
    wb=load_workbook(output,read_only=True)
    try:
        main=wb['main']
        if main.max_row*main.max_column>MAX_MAIN_CELLS: raise ValueError('Generated Main exceeds 110,000 cells. Use Desktop for this schedule.')
        capacity.update(mainRows=main.max_row,mainColumns=main.max_column)
    finally: wb.close()
    add_snapshot(output)
    return capacity

if __name__=='__main__':
    # Linux address-space limit is not portable to macOS.
    if sys.platform != 'darwin':
        resource.setrlimit(resource.RLIMIT_AS,(2*1024**3,2*1024**3))
    resource.setrlimit(resource.RLIMIT_FSIZE,(128*1024**2,128*1024**2))
    resource.setrlimit(resource.RLIMIT_CPU,(270,275))
    started=time.monotonic()
    try:
        result=execute(json.loads(Path(sys.argv[1]).read_text()))
        result.update(seconds=time.monotonic()-started,peakRssMiB=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss/1024)
    except ValueError as exc:
        # Input messages may contain project values; sent only to the requesting user, never logs.
        result={'error':str(exc)[:2000]}
    except Exception:
        result={'error':'Unsupported or invalid P6/MSP XML. Check dates, activity identities and selected Amount field in Desktop.'}
    Path(sys.argv[2]).write_text(json.dumps(result))
