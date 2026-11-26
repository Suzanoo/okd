"""Synthetic fresh-process timings; use an otherwise idle host for capacity work."""
from pathlib import Path
import os, sys, json, subprocess, time, xml.etree.ElementTree as ET
from datetime import datetime,timedelta
from tests.fixtures.amount_xml import amount_xml
from openpyxl import load_workbook
from progress_studio.infrastructure.excel.main_dataset_workbook_adapter import main_dataset_from_workbook

ROOT=Path(sys.argv[1]).resolve(); ROOT.mkdir(parents=True,exist_ok=True)
records=[]

def execute(name,source,operation='create',options=None):
    folder=ROOT/name;folder.mkdir(exist_ok=True)
    out=folder/'progress.xlsx'
    spec={'operation':operation,'source':str(source),'output':str(out),
          'scratch':str(folder/'scratch'),'options':options or {}}
    (folder/'request.json').write_text(json.dumps(spec))
    started=time.monotonic()
    with (folder/'worker.log').open('w') as log:
        try:
            p=subprocess.run([sys.executable,str(Path(__file__).with_name('engine_probe.py')),
                str(folder/'request.json'),str(folder/'metrics.json')],stdout=log,stderr=log,timeout=180,
                env={**os.environ,'DISPLAY':'','MPLBACKEND':'Agg'})
            result=json.loads((folder/'metrics.json').read_text()) if p.returncode==0 else {'error':'worker_failed','exit':p.returncode}
        except subprocess.TimeoutExpired: result={'error':'timeout'}
    result.update(name=name,wall_seconds=time.monotonic()-started)
    records.append(result)
    (ROOT/'benchmark.json').write_text(json.dumps(records,indent=2))
    print(json.dumps(result),flush=True)
    return out if out.exists() and 'error' not in result else None

for count,weeks in [(10,52),(100,104),(250,156)]:
    folder=ROOT/f'fixture-{count}-{weeks}'; folder.mkdir(exist_ok=True)
    source=amount_xml(folder,'p6',tuple(['100']*count+['0']))
    tree=ET.parse(source)
    end=(datetime(2026,1,1)+timedelta(weeks=weeks)).isoformat()
    for a in tree.getroot().iter():
        if a.tag.endswith('PlannedFinishDate'): a.text=end
    tree.write(source,encoding='utf-8',xml_declaration=True)
    created=execute(f'create-{count}-{weeks}',source)
    if created:
        wb=load_workbook(created)
        ds=main_dataset_from_workbook(wb)
        for activity in ds.activities:
            if not activity.is_milestone if hasattr(activity,'is_milestone') else True:
                for index,period in enumerate(ds.periods[:3]):
                    wb['main'].cell(activity.row_number+1,period.column,[None,0,0.25][index])
        wb.create_sheet('User Notes')['A1']='INT-0 preserve'
        edited=folder/'edited.xlsx';wb.save(edited);wb.close()
        execute(f'snapshot-{count}-{weeks}',edited,'snapshot')
        execute(f'live-{count}-{weeks}',edited,'live')
