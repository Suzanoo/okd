from pathlib import Path
import hashlib
import pytest
from openpyxl import load_workbook
from progress_studio.services.rebuild_service import WorkbookRebuildEngine
from tests.integration.rebuild.test_progress_rebuild_engine import _full_rebuild_fixture


def content(wb,name):
    return [(c.coordinate,c.value,c.number_format) for row in wb[name] for c in row if c.value is not None]

@pytest.mark.parametrize('mode',['snapshot','live'])
def test_edited_desktop_grammar_preservation_repeat(tmp_path,mode):
    source=_full_rebuild_fixture(tmp_path/'edited.xlsx')
    wb=load_workbook(source)
    # Unknown input chart as an explicit preservation probe.
    from openpyxl.chart import BarChart,Reference
    note=wb['User Notes'];note.append([1,2]);note.append([2,3])
    chart=BarChart();chart.add_data(Reference(note,min_col=2,min_row=2,max_row=3));note.add_chart(chart,'D2')
    wb['main']['L12']=0;wb['main']['M12']=.25
    saved={n:content(wb,n) for n in ['main','Payment Input','Payment','User Notes']}
    wb.save(source);wb.close()
    before=hashlib.sha256(source.read_bytes()).hexdigest()
    engine=WorkbookRebuildEngine()
    method=engine.rebuild_progress if mode=='snapshot' else engine.rebuild_live_progress
    out=tmp_path/'rebuilt.xlsx';method(source,out)
    again=tmp_path/'again.xlsx';method(out,again)
    assert hashlib.sha256(source.read_bytes()).hexdigest()==before
    for p in [out,again]:
        wb=load_workbook(p)
        for n,values in saved.items():
            actual={a:(v,f) for a,v,f in content(wb,n)}
            assert all(actual.get(a)==(v,f) for a,v,f in values)
            extras=set(actual)-{a for a,_,_ in values}
            assert extras <= ({'B13','C13'} if n=='main' else set())
        assert len(wb['User Notes']._charts)==1
        assert 'Weekly Compact' in wb.sheetnames
        assert wb['main']['L12'].value==0 and wb['main']['M12'].value==.25
        if mode=='snapshot':
            assert not any(c.data_type=='f' for row in wb['progress_table'] for c in row)
        wb.close()

@pytest.mark.parametrize('mode',['snapshot','live'])
def test_repository_golden_workbook(tmp_path,mode):
    import tests
    source=Path(tests.__file__).parent.parent/'example/golden/progress.xlsx'
    before=hashlib.sha256(source.read_bytes()).hexdigest()
    wb=load_workbook(source); original=content(wb,'main');wb.close()
    engine=WorkbookRebuildEngine()
    method=engine.rebuild_progress if mode=='snapshot' else engine.rebuild_live_progress
    out=tmp_path/'golden-rebuilt.xlsx';method(source,out)
    assert hashlib.sha256(source.read_bytes()).hexdigest()==before
    wb=load_workbook(out)
    actual={a:(v,f) for a,v,f in content(wb,'main')}
    assert all(actual.get(a)==(v,f) for a,v,f in original)
    assert set(actual)-{a for a,_,_ in original} <= {'B520','C520'}
    wb.close()
