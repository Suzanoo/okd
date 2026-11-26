"""Parity against pinned DesktopRunner, not native Excel acceptance."""
from pathlib import Path
from unittest.mock import patch
import zipfile
import pytest
from openpyxl import load_workbook
from engine_probe import create
from tests.fixtures.amount_xml import amount_xml
from progress_studio.app.desktop import DesktopRunner, DesktopRunOptions
from progress_studio.infrastructure.schedule_xml import NormalizedScheduleXmlReader


def signature(path):
    wb=load_workbook(path)
    result={}
    for ws in wb:
        # Info contains absolute source path/time; compare operational provenance below.
        if ws.title=='Info':
            result[ws.title]=[(r[0].value,r[1].value) for r in ws if r[0].value and
                              any(s in str(r[0].value).lower() for s in ('weight','amount','basis'))]
            continue
        result[ws.title]={'state':ws.sheet_state,'cells':[(c.coordinate,c.value,c.number_format,c.protection.locked)
            for row in ws for c in row if c.value is not None],
            'merged':str(ws.merged_cells),'freeze':ws.freeze_panes,'protected':ws.protection.sheet}
    result['calculation']=str(wb.calculation)
    wb.close()
    with zipfile.ZipFile(path) as z:
        result['charts']={n:z.read(n) for n in z.namelist() if n.startswith('xl/charts/') and n.endswith('.xml')}
    return result

@pytest.mark.parametrize('dialect',['p6','msp'])
@pytest.mark.parametrize('basis,initialization', [('equal','xml_field'),('duration','xml_field'),
    ('amount','xml_field'),('amount','manual_placeholder')])
def test_create_parity(tmp_path,dialect,basis,initialization):
    source=amount_xml(tmp_path,dialect)
    field=None
    if basis=='amount' and initialization=='xml_field':
        _,_,fields=NormalizedScheduleXmlReader().read_with_amount_fields(source)
        field=next(f.identity for f in fields if '91' in f.identity)
    with patch('progress_studio.pipeline.import_step.desktop_path',return_value=tmp_path/'desktop'):
        ref=DesktopRunner().run(DesktopRunOptions(source,'5',weight_basis=basis,
            amount_field=field,amount_initialization=initialization)).output_workbook
    out=tmp_path/'proof'/ref.name
    create(source,out,tmp_path/'work',basis=basis,field=field,initialization=initialization)
    assert signature(out)==signature(ref)

@pytest.mark.parametrize('method,cutoff',[('flat','1'),('front','2'),('back','6'),('bell','7')])
def test_option_parity(tmp_path,method,cutoff):
    source=amount_xml(tmp_path,'p6')
    with patch('progress_studio.pipeline.import_step.desktop_path',return_value=tmp_path/'desktop'):
        ref=DesktopRunner().run(DesktopRunOptions(source,cutoff,distribution_method=method)).output_workbook
    out=tmp_path/'proof'/ref.name
    create(source,out,tmp_path/'work',distribution=method,cutoff=cutoff)
    assert signature(out)==signature(ref)
