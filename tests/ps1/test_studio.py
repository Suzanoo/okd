"""Run: python -m pytest tests/ps1 -q (install services/progress dependencies first)."""
import sys, json, os, asyncio
from pathlib import Path
import pytest
from openpyxl import load_workbook
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'services/progress'))
from worker import execute, inspect
from snapshot import add_snapshot
from engine import create
from amount_xml import amount_xml
from fastapi.testclient import TestClient
import app as service

@pytest.mark.parametrize('dialect',['p6','msp'])
@pytest.mark.parametrize('basis,initialization,distribution,cutoff',[
    ('equal','xml_field','auto','5'),('duration','xml_field','flat','1'),
    ('amount','xml_field','front','2'),('amount','manual_placeholder','back','6'),
    ('equal','xml_field','bell','7')])
def test_create_snapshot(tmp_path,dialect,basis,initialization,distribution,cutoff):
    source=amount_xml(tmp_path,dialect)
    preview=execute({'source':str(source),'operation':'preview'})
    field=next(f['id'] for f in preview['fields'] if '91' in f['id'])
    out=tmp_path/'created.xlsx'
    execute({'operation':'create','source':str(source),'output':str(out),'scratch':str(tmp_path/'work'),
        'options':dict(basis=basis,initialization=initialization,field=field if basis=='amount' and initialization=='xml_field' else None,distribution=distribution,cutoff=cutoff)})
    wb=load_workbook(out)
    assert '_OKD_Progress' in wb and '_OKD_Source' in wb
    curve=list(wb['_OKD_Progress'].values)[1:]
    assert curve[-1][3]==pytest.approx(100,abs=1e-5)
    assert all(r[4] is None for r in curve) # blank Actual is unavailable, not zero
    assert all(c.data_type!='f' for row in wb['_OKD_Progress'] for c in row)
    assert wb['progress']['A2'].data_type=='f' # live Desktop formulas preserved
    assert not {'payment','payment_input','earned_value'} & set(wb.sheetnames)
    assert wb['_OKD_Source'].sheet_state=='veryHidden'
    wb.close()

@pytest.mark.parametrize('xml',[b'',b'<bad>',b'<x>=HYPERLINK()</x>',b'<!DOCTYPE x [<!ENTITY a "x">]><x>&a;</x>'])
def test_unsafe_xml(tmp_path,xml):
    path=tmp_path/'bad.xml';path.write_bytes(xml)
    with pytest.raises(Exception):inspect(path)

def test_capacity(tmp_path):
    source=amount_xml(tmp_path,'p6',tuple(['1']*501))
    with pytest.raises(ValueError,match='capacity exceeded'):inspect(source)

def test_invalid_amount_and_option(tmp_path):
    source=amount_xml(tmp_path,'msp',('bad','10','0'))
    p=execute({'source':str(source),'operation':'preview'})
    assert not next(f for f in p['fields'] if '91' in f['id'])['valid']
    with pytest.raises(ValueError,match='Invalid weighting'):
        execute({'source':str(source),'operation':'create','options':{'basis':'fake'}})

def test_http_boundaries(monkeypatch,tmp_path):
    monkeypatch.setenv('OKD_ENGINE_SECRET','t'*32)
    client=TestClient(service.app);headers={'Authorization':'Bearer '+'t'*32}
    assert client.post('/create',content=b'x').status_code==401
    assert client.post('/live',headers=headers,content=b'x').status_code==404
    assert client.post('/create',headers=headers,content=b'').status_code==400
    monkeypatch.setattr(service,'MAX_UPLOAD',3)
    assert client.post('/create',headers=headers,content=b'xxxx').status_code==413
    monkeypatch.setattr(service,'MAX_UPLOAD',4_000_000)
    monkeypatch.setenv('TMPDIR',str(tmp_path))
    import tempfile;monkeypatch.setattr(tempfile,'tempdir',str(tmp_path))
    invalid=client.post('/create',headers=headers,content=b'<!DOCTYPE x><x/>')
    assert invalid.status_code==422
    assert not list(tmp_path.glob('okd-studio-*'))
    source=amount_xml(tmp_path,'p6')
    p=client.post('/preview',headers=headers,content=source.read_bytes())
    assert p.status_code==200 and p.json()['activities']==4
    r=client.post('/create',headers=headers,content=source.read_bytes())
    assert r.status_code==200 and r.content[:2]==b'PK'
    assert r.headers['cache-control']=='no-store'
    assert not list(tmp_path.glob('okd-studio-*'))
    monkeypatch.setattr(service,'MAX_OUTPUT',1)
    assert client.post('/create',headers=headers,content=source.read_bytes()).status_code==413
    monkeypatch.setattr(service,'TIMEOUT',0.001)
    assert client.post('/create',headers=headers,content=source.read_bytes()).status_code==504
    assert not list(tmp_path.glob('okd-studio-*'))


def test_busy_and_disabled(monkeypatch):
    monkeypatch.setenv('OKD_ENGINE_SECRET','short')
    client=TestClient(service.app)
    assert client.post('/create').status_code==503
    monkeypatch.setenv('OKD_ENGINE_SECRET','t'*32)
    class Busy:
        def locked(self):return True
    monkeypatch.setattr(service,'busy',Busy())
    assert client.post('/create',headers={'Authorization':'Bearer '+'t'*32}).status_code==503


def test_snapshot_preserves_original_workbook(tmp_path):
    source=amount_xml(tmp_path,'p6');out=tmp_path/'created.xlsx'
    create(source,out,tmp_path/'work')
    def signature():
        w=load_workbook(out)
        result={s.title:[(c.coordinate,c.value,c.number_format,c.protection.locked) for row in s for c in row if c.value is not None] for s in w if not s.title.startswith('_OKD_')}
        w.close();return result
    before=signature();add_snapshot(out);assert signature()==before
